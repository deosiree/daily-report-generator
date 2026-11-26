/**
 * 加班申请表填写模块
 * 在月报加班申请单中登记当日工时
 * 使用 ExcelJS 以保留原有样式（合并单元格、加粗、居中等）
 */

const path = require('path');
const fs = require('fs-extra');
const ExcelJS = require('exceljs');
const JSZip = require('jszip');
const dayjs = require('dayjs');
const { isWeekendOrHoliday, applyFuzzyTimePlus1, dateToExcelSerial, getTimeConfiguration, calculateWorkHours } = require('./utils/dateUtils');
const {
  OVERTIME_FORM_TABLE_DEFAULTS,
  OVERTIME_FORM_FILE_SUFFIX,
  DIR_REPORTS,
  DIR_OVERTIME_TEMPLATE
} = require('./constants');

/**
 * 时间字符串转 Excel 小数（0-1 表示一天中的比例）
 */
function timeToExcelFraction(timeStr) {
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  const s = parseInt(parts[2], 10) || 0;
  return (h * 3600 + m * 60 + s) / 86400;
}

/**
 * 从 ExcelJS 单元格获取日期
 */
function getDateFromCell(cell) {
  if (!cell || cell.value == null) return null;
  const v = cell.value;
  if (typeof v === 'number') {
    const excelEpoch = new Date(1899, 11, 30);
    const d = new Date(excelEpoch.getTime() + v * 86400000);
    return dayjs(d);
  }
  if (v instanceof Date) return dayjs(v);
  if (typeof v === 'string') {
    const parsed = dayjs(v, ['YYYY/M/D', 'YYYY-MM-DD', 'M/D/YYYY']);
    return parsed.isValid() ? parsed : null;
  }
  return null;
}

/**
 * 获取本月加班申请单路径，不存在则从模板创建
 * - templateDir: 模板所在目录
 * - targetDir:   本月文件输出目录
 * - .xlsx 模板：直接 fs.copy 以完整保留样式
 * - .xls 模板：需转换，会丢失样式（建议改用 .xlsx 模板）
 */
async function ensureMonthOvertimeFile(templateDir, targetDir, templateFileName, currentMonth) {
  const templatePath = path.join(templateDir, templateFileName);
  const targetFileName = `${currentMonth}${OVERTIME_FORM_FILE_SUFFIX}`;
  const targetPath = path.join(targetDir, targetFileName);

  if (!(await fs.pathExists(targetPath))) {
    if (!(await fs.pathExists(templatePath))) {
      throw new Error(`模板文件不存在: ${templatePath}`);
    }
    const ext = path.extname(templateFileName).toLowerCase();
    if (ext === '.xlsx') {
      await fs.copy(templatePath, targetPath);
      console.log(`已从模板复制（保留样式）: ${targetFileName}`);
    } else {
      const xlsxPath = templatePath.replace(/\.xls$/i, '.xlsx');
      if (await fs.pathExists(xlsxPath)) {
        await fs.copy(xlsxPath, targetPath);
        console.log(`已从 .xlsx 模板复制（保留样式）: ${targetFileName}`);
      } else {
        const XLSX = require('xlsx');
        const wb = XLSX.readFile(templatePath, { cellDates: false, cellNF: false });
        XLSX.writeFile(wb, targetPath, { bookType: 'xlsx' });
        console.warn(`已从 .xls 模板转换: ${targetFileName}（建议将模板另存为 .xlsx 以保留样式）`);
      }
    }
  }

  return targetPath;
}

/**
 * 找到应填写目标行
 * - 若当日已存在记录：直接返回该行（覆盖原记录）
 * - 存在本月记录且连续：本月最后一天下一行
 * - 不存在本月记录，或本月数据在其他月份之后（如误写入）：从第8行开始，需先清除旧数据
 * @param {Excel.Worksheet} worksheet
 * @param {number} currentMonth 当前月份（1-12）
 * @param {Object} table 表结构配置
 * @param {dayjs.Dayjs} today 今日（用于匹配"当日记录"）
 * @returns {{ targetRow: number, lastRowWithDate: number, lastRowOfCurrentMonth: number, isNewMonth: boolean, usedTodayRow: boolean }}
 */
function findTargetRow(worksheet, currentMonth, table, today) {
  const { dateCol, dataStartRow } = table;
  const rowCount = worksheet.rowCount || worksheet.dimensions?.bottom || 100;
  let lastRowOfCurrentMonth = -1;
  let firstRowOfCurrentMonth = -1;
  let lastRowWithDate = -1;
  let todayRow = -1;
  let todayDate = today.date();
  let todayYear = today.year();
  let todayMonth = today.month() + 1;
  console.log(`today:${todayYear}-${todayMonth}-${todayDate}`);

  for (let r = dataStartRow; r < rowCount; r++) {
    const cell = worksheet.getCell(r + 1, dateCol + 1);
    const dateVal = getDateFromCell(cell);

    if (!dateVal || !dateVal.isValid()) continue;

    lastRowWithDate = r;
    const cellDate = dateVal.date();
    const cellMonth = dateVal.month() + 1;
    const cellYear = dateVal.year();

    if (cellMonth === currentMonth) {
      if (firstRowOfCurrentMonth < 0) firstRowOfCurrentMonth = r;
      lastRowOfCurrentMonth = r;

      // 若该行日期与 today 完全相同，则优先覆盖这一行
      console.log(`cellDay:${cellYear}-${cellMonth}-${cellDate}`);
      // console.log("与今日比较：today:", today, "\n",
      //   "cellYear:", cellYear, "\n",
      //   "dateVal.date() === today.date()", dateVal.date() === today.date(), "\n", "today.date()", today.date(), "\n", "dateVal.date()", dateVal.date(), "\n",
      //   "cellYear === today.year()", cellYear === today.year(), "\n");
      if (today && dateVal.date() === today.date() && cellYear === today.year()) {
        todayRow = r;
      }
    }
  }

  // 优先：如果今天已经有记录，则返回该行用于覆盖
  if (todayRow >= 0) {
    return { targetRow: todayRow, lastRowWithDate, lastRowOfCurrentMonth, isNewMonth: false, usedTodayRow: true };
  }

  const hasCurrentMonth = lastRowOfCurrentMonth >= 0;
  const currentMonthStartsAtTop = hasCurrentMonth && firstRowOfCurrentMonth === dataStartRow;

  if (currentMonthStartsAtTop) {
    return { targetRow: lastRowOfCurrentMonth + 1, lastRowWithDate, lastRowOfCurrentMonth, isNewMonth: false, usedTodayRow: false };
  }
  return {
    targetRow: dataStartRow,
    lastRowWithDate,
    lastRowOfCurrentMonth,
    isNewMonth: lastRowWithDate >= dataStartRow,
    usedTodayRow: false
  };
}

/**
 * 本月最后一天：整行删除目标行之后的其他月份行，从下往上删
 */
/**
 * 补齐目标行中缺失的编号、人员及说明字段。
 * @param {ExcelJS.Worksheet} worksheet - 加班申请单工作表
 * @param {number} targetRow - 目标行的零基索引
 * @param {Object} table - 加班申请单列配置
 * @returns {void} 字段补齐完成
 */
function fillMissingStaticOvertimeFields(worksheet, targetRow, table) {
  const { dateCol, dataStartRow, numberCol, staticColumns } = table;
  const numberCell = worksheet.getCell(targetRow + 1, numberCol + 1);

  if (numberCell.value == null || numberCell.value === '') {
    let previousNumber = 0;
    for (let row = dataStartRow; row < targetRow; row++) {
      const rowDate = getDateFromCell(worksheet.getCell(row + 1, dateCol + 1));
      const value = Number(worksheet.getCell(row + 1, numberCol + 1).value);
      if (rowDate?.isValid() && Number.isFinite(value)) {
        previousNumber = Math.max(previousNumber, value);
      }
    }
    numberCell.value = previousNumber + 1;
  }

  const rowCount = Math.max(worksheet.rowCount || 0, targetRow + 1);
  for (const column of staticColumns) {
    const targetCell = worksheet.getCell(targetRow + 1, column + 1);
    if (targetCell.value != null && targetCell.value !== '') continue;

    let sourceValue;
    for (let row = targetRow - 1; row >= dataStartRow; row--) {
      const value = worksheet.getCell(row + 1, column + 1).value;
      if (value != null && value !== '') {
        sourceValue = value;
        break;
      }
    }

    if (sourceValue == null || sourceValue === '') {
      for (let row = dataStartRow; row < rowCount; row++) {
        if (row === targetRow) continue;
        const value = worksheet.getCell(row + 1, column + 1).value;
        if (value != null && value !== '') {
          sourceValue = value;
          break;
        }
      }
    }

    if (sourceValue == null || sourceValue === '') {
      throw new Error(`无法补齐加班申请单第${targetRow + 1}行第${column + 1}列的静态字段`);
    }
    targetCell.value = sourceValue;
  }
}

function deleteOldMonthRowsBelow(worksheet, targetRow, currentMonth, table) {
  const { dateCol } = table;
  const rowCount = worksheet.rowCount || worksheet.dimensions?.bottom || 200;
  const rowsToDelete = [];

  for (let r = targetRow + 1; r < rowCount; r++) {
    const cellA = worksheet.getCell(r + 1, 1);
    const aVal = String(cellA.value || '');
    if (aVal.includes('申请人') || aVal.includes('部门经理') || aVal.includes('分管副总')) continue;

    const cell = worksheet.getCell(r + 1, dateCol + 1);
    const dateVal = getDateFromCell(cell);
    if (dateVal && dateVal.isValid()) {
      const cellMonth = dateVal.month() + 1;
      if (cellMonth !== currentMonth) rowsToDelete.push(r);
    }
  }

  for (const r of rowsToDelete.sort((a, b) => b - a)) {
    worksheet.spliceRows(r + 1, 1);
  }
}

/**
 * 保存加班申请表并启用工作簿级循环计算，兼容表内有意保留值的自引用公式。
 * @param {ExcelJS.Workbook} workbook - 待保存的工作簿
 * @param {string} filePath - 目标工作簿路径
 * @returns {Promise<void>} 保存完成
 */
async function writeOvertimeWorkbook(workbook, filePath) {
  const tempFilePath = `${filePath}.tmp`;

  try {
    await workbook.xlsx.writeFile(tempFilePath);
    const archive = await JSZip.loadAsync(await fs.readFile(tempFilePath));
    const workbookFile = archive.file('xl/workbook.xml');
    if (!workbookFile) throw new Error('工作簿缺少 xl/workbook.xml');

    const workbookXml = await workbookFile.async('string');
    const calcPrMatch = workbookXml.match(/<calcPr\b[^>]*\/?>/);
    if (!calcPrMatch) throw new Error('工作簿缺少 calcPr 计算设置');

    const calcPr = calcPrMatch[0];
    const updatedCalcPr = /\biterate\s*=/.test(calcPr)
      ? calcPr.replace(/\biterate\s*=\s*["'][^"']*["']/, 'iterate="1"')
      : calcPr.replace(/\/?>$/, ending => ` iterate="1"${ending}`);

    archive.file('xl/workbook.xml', workbookXml.replace(calcPr, updatedCalcPr));
    const output = await archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    await fs.writeFile(tempFilePath, output);
    await fs.move(tempFilePath, filePath, { overwrite: true });
  } catch (error) {
    await fs.remove(tempFilePath);
    throw error;
  }
}

/**
 * 读取加班工作簿；遇到带 SpreadsheetML 前缀的 XML 时，在内存副本中转换后重试。
 * @param {string} filePath - 加班工作簿路径
 * @returns {Promise<ExcelJS.Workbook>} 已读取的工作簿
 */
async function readOvertimeWorkbook(filePath) {
  const buffer = await fs.readFile(filePath);
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
    return workbook;
  } catch (error) {
    const archive = await JSZip.loadAsync(buffer);
    let normalized = false;
    const spreadsheetNamespace = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

    for (const entry of Object.values(archive.files)) {
      if (entry.dir || !entry.name.endsWith('.xml')) continue;

      const xml = await entry.async('string');
      const namespaceMatch = xml.match(
        /xmlns:([A-Za-z_][\w.-]*)=["']http:\/\/schemas\.openxmlformats\.org\/spreadsheetml\/2006\/main["']/
      );
      if (!namespaceMatch) continue;

      const prefix = namespaceMatch[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const normalizedXml = xml
        .replace(new RegExp(`(<\\/?)${prefix}:`, 'g'), '$1')
        .replace(namespaceMatch[0], `xmlns="${spreadsheetNamespace}"`);

      if (normalizedXml !== xml) {
        archive.file(entry.name, normalizedXml);
        normalized = true;
      }
    }

    if (!normalized) throw error;

    const compatibleWorkbook = new ExcelJS.Workbook();
    await compatibleWorkbook.xlsx.load(await archive.generateAsync({ type: 'nodebuffer' }));
    return compatibleWorkbook;
  }
}

/**
 * 根据当日加班时长更新加班申请表。
 * @param {Object} config - 日报与加班申请单配置
 * @param {string} workEndTime - 当日下班时间
 * @param {Date|string|null} targetDate - 目标日期，默认当前日期
 * @returns {Promise<string|null>} 已更新的文件路径；无加班时返回 null
 */
async function fillOvertimeForm(config, workEndTime, targetDate = null) {
  const baseDate = targetDate || new Date();
  const today = dayjs(baseDate);
  console.log(`today传参:${today.year()}-${today.month() + 1}-${today.date()}`);
  const currentMonth = today.month() + 1;
  const isLastDayOfMonth = today.date() === today.daysInMonth();
  const { overtimeHours } = calculateWorkHours(workEndTime, { date: baseDate, config });
  if (overtimeHours <= 0) {
    console.log(`当日加班时长为 ${overtimeHours} 小时，跳过加班申请表更新`);
    return null;
  }

  const overtimeFormConfig = config.overtimeForm || {};
  // 报表根目录：优先使用全局 reportOutputDir，兼容旧配置中的 monthReportDir，默认 ./reports
  const reportRoot = config.reportOutputDir
    ? path.resolve(process.cwd(), config.reportOutputDir)
    : overtimeFormConfig.monthReportDir
      ? path.resolve(process.cwd(), overtimeFormConfig.monthReportDir)
      : path.resolve(process.cwd(), DIR_REPORTS);

  // 模板文件名：可通过 config.overtimeForm.templateFileName 覆盖，默认使用 1 + 通用后缀（1月加班申请单.xlsx）
  const templateFileName =
    overtimeFormConfig.templateFileName || `1${OVERTIME_FORM_FILE_SUFFIX}`;
  const sheetName = overtimeFormConfig.sheetName || '加班申请单';
  const table = { ...OVERTIME_FORM_TABLE_DEFAULTS, ...overtimeFormConfig };

  // 月度目录：reports/[YYYY]年/[M]月
  const { getMonthFolder, getOvertimeFormPath } = require('./utils/reportPath');
  const monthDir = getMonthFolder({ reportOutputDir: reportRoot }, today.year(), currentMonth);
  await fs.ensureDir(monthDir);

  // 模板目录：
  // - 优先使用 config.overtimeForm.templateDir
  // - 兼容旧配置中的 monthReportDir
  // - 默认使用 reports/初始申请表备份（由常量管理）
  const templateDirConfig = overtimeFormConfig.templateDir || overtimeFormConfig.monthReportDir;
  const templateDir = templateDirConfig
    ? path.resolve(process.cwd(), templateDirConfig)
    : path.resolve(process.cwd(), DIR_REPORTS, DIR_OVERTIME_TEMPLATE);

  const filePath = await ensureMonthOvertimeFile(templateDir, monthDir, templateFileName, currentMonth);

  const workbook = await readOvertimeWorkbook(filePath);

  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) {
    throw new Error(`工作表 "${sheetName}" 不存在，可用: ${workbook.worksheets.map(ws => ws.name).join(', ')}`);
  }

  const { targetRow, lastRowWithDate, lastRowOfCurrentMonth, usedTodayRow } = findTargetRow(worksheet, currentMonth, table, today);

  const fuzzyTime = config.fuzzyTime ?? 5;
  
  // 使用新函数获取时间配置（统一逻辑）
  const timeConfig = getTimeConfiguration(baseDate, { config: config });
  const startTimeStr = timeConfig.overtimeStartTime;  // 加班开始时间
  const endTimeStr = applyFuzzyTimePlus1(workEndTime, fuzzyTime);

  const dateSerial = dateToExcelSerial(today);
  const startFraction = timeToExcelFraction(startTimeStr);
  const endFraction = timeToExcelFraction(endTimeStr);

  const setCell = (row, col, value, defaultNumFmt) => {
    const cell = worksheet.getCell(row + 1, col + 1);
    const fmt = cell.numFmt || defaultNumFmt;
    cell.value = value;
    if (fmt) cell.numFmt = fmt;
  };

  fillMissingStaticOvertimeFields(worksheet, targetRow, table);
  setCell(targetRow, table.dateCol, dateSerial, 'yyyy/m/d');
  setCell(targetRow, table.startColPredict, startFraction, 'h:mm:ss');
  setCell(targetRow, table.endColPredict, endFraction, 'h:mm:ss');
  setCell(targetRow, table.startColActual, startFraction, 'h:mm:ss');
  setCell(targetRow, table.endColActual, endFraction, 'h:mm:ss');

  if (isLastDayOfMonth) {
    deleteOldMonthRowsBelow(worksheet, targetRow, currentMonth, table);
  }

  await writeOvertimeWorkbook(workbook, filePath);

  // 记录调试信息：本月的最后一个记录日期 & 本次是否覆盖当日行
  // 无论是覆盖模式还是追加模式，都显示本月的最后一个记录日期
  let lastDateStr = '无';
  
  if (usedTodayRow) {
    // 覆盖模式：本月的最后一个记录日期就是今天（因为今天已经有记录了）
    // 直接使用今天的日期，因为我们已经写入了
    lastDateStr = today.format('YYYY/MM/DD');
  } else {
    // 追加模式：使用本月的最后一个记录行（今天之前的最后一条记录）
    const rowToCheck = lastRowOfCurrentMonth >= 0 ? lastRowOfCurrentMonth : lastRowWithDate;
    if (rowToCheck >= 0) {
      const lastDateCell = worksheet.getCell(rowToCheck + 1, table.dateCol + 1);
      const lastDateVal = getDateFromCell(lastDateCell);
      if (lastDateVal && lastDateVal.isValid()) {
        lastDateStr = lastDateVal.format('YYYY/MM/DD');
      }
    }
  }
  const modeDesc = usedTodayRow ? '覆盖本日记录' : '追加到下一行';

  console.log(
    `加班申请表已更新: ${filePath} (${sheetName} 第${targetRow + 1}行)，` +
    `上次记录日期: ${lastDateStr}，本次模式: ${modeDesc}`
  );
  return filePath;
}

/**
 * 清理指定月份报表中属于「上上个月」的行，并保留工作簿的循环计算兼容性。
 * @param {Object} config - 报表路径与加班表配置
 * @returns {Promise<void>} 清理完成或文件不存在时结束
 */
async function clearLastMonthReportOfOlderRecords(config) {
  const overtimeFormConfig = config.overtimeForm || {};
  const sheetName = overtimeFormConfig.sheetName || '加班申请单';
  const table = { ...OVERTIME_FORM_TABLE_DEFAULTS, ...overtimeFormConfig };

  const now = dayjs();
  const lastMonth = now.subtract(1, 'month');
  const monthBeforeLast = lastMonth.subtract(1, 'month');
  const lastMonthNum = lastMonth.month() + 1;
  const monthBeforeLastNum = monthBeforeLast.month() + 1;
  const lastMonthYear = lastMonth.year();

  // 上月加班申请单路径：reports/[YYYY]年/[M]月/[M]月加班申请单.xlsx
  const { getMonthFolder } = require('./utils/reportPath');
  const reportRoot = config.reportOutputDir
    ? path.resolve(process.cwd(), config.reportOutputDir)
    : overtimeFormConfig.monthReportDir
      ? path.resolve(process.cwd(), overtimeFormConfig.monthReportDir)
      : path.resolve(process.cwd(), DIR_REPORTS);
  const lastMonthDir = getMonthFolder({ reportOutputDir: reportRoot }, lastMonthYear, lastMonthNum);
  const filePath = path.join(lastMonthDir, `${lastMonthNum}${OVERTIME_FORM_FILE_SUFFIX}`);
  if (!(await fs.pathExists(filePath))) {
    console.log(`上月报表不存在，跳过: ${filePath}`);
    return;
  }

  const workbook = await readOvertimeWorkbook(filePath);
  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) return;

  const rowCount = worksheet.rowCount || 200;
  const rowsToDelete = [];

  for (let r = table.dataStartRow; r < rowCount; r++) {
    const cellA = worksheet.getCell(r + 1, 1);
    const aVal = String(cellA.value || '');
    if (aVal.includes('申请人') || aVal.includes('部门经理') || aVal.includes('分管副总')) continue;

    const dateCell = worksheet.getCell(r + 1, table.dateCol + 1);
    const dateVal = getDateFromCell(dateCell);
    if (dateVal && dateVal.isValid()) {
      const cellMonth = dateVal.month() + 1;
      if (cellMonth === monthBeforeLastNum) rowsToDelete.push(r);
    }
  }

  for (const r of rowsToDelete.sort((a, b) => b - a)) {
    worksheet.spliceRows(r + 1, 1);
  }

  if (rowsToDelete.length > 0) {
    await writeOvertimeWorkbook(workbook, filePath);
    console.log(`上月报表已清理上上月记录: ${filePath} (删除${rowsToDelete.length}行)`);
  }
}

module.exports = {
  fillOvertimeForm,
  clearLastMonthReportOfOlderRecords,
  timeToExcelFraction,
  applyFuzzyTimePlus1
};
