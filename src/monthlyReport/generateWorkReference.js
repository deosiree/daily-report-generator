/**
 * 工作内容参考 Excel 生成模块
 * 生成工作内容参考.xlsx，包含"每日执行"和"内容参考"两个 sheet
 */

const path = require('path');
const fs = require('fs-extra');
const ExcelJS = require('exceljs');
const dayjs = require('dayjs');
const { dateToExcelSerial } = require('../utils/dateUtils');

/**
 * 查找所有"工作任务x(任务)"列
 * @param {ExcelJS.Worksheet} worksheet Excel 工作表
 * @returns {Array} 列索引数组，按任务编号排序
 */
function findTaskColumns(worksheet) {
  const taskColumns = [];
  const headerRow = worksheet.getRow(1);
  
  headerRow.eachCell((cell, colNumber) => {
    const value = cell.value;
    if (value && typeof value === 'string') {
      // 支持中文括号（任务）和英文括号(任务)
      const match = value.match(/工作任务(\d+)[(（]任务[)）]/);
      if (match) {
        const taskNumber = parseInt(match[1], 10);
        taskColumns.push({
          taskNumber,
          taskCol: colNumber, // 任务列
          hoursCol: colNumber + 1 // 工时列（紧跟在任务列后面）
        });
      }
    }
  });
  
  // 按任务编号排序
  taskColumns.sort((a, b) => a.taskNumber - b.taskNumber);
  
  return taskColumns;
}

/**
 * 删除多余的列（从指定列开始到末尾的所有列）
 * @param {ExcelJS.Worksheet} worksheet Excel 工作表
 * @param {number} startCol 开始删除的列号（1-based）
 * @param {string} sheetName sheet名称（用于日志）
 */
function deleteColumnsFrom(worksheet, startCol, sheetName = '') {
  // ExcelJS 没有直接的 spliceColumns 方法，需要清空列的内容
  // 获取工作表的维度来确定最大列数
  const dimensions = worksheet.dimensions;
  if (!dimensions) {
    console.log(`[删除列] ${sheetName}: 无法获取工作表维度，跳过删除`);
    return;
  }
  
  const maxCol = dimensions.right || 0; // 最大列号（1-based）
  if (startCol > maxCol) {
    console.log(`[删除列] ${sheetName}: 开始列 ${startCol} 大于最大列 ${maxCol}，无需删除`);
    return;
  }
  
  const deletedColCount = maxCol - startCol + 1;
  console.log(`[删除列] ${sheetName}: 从第 ${startCol} 列开始删除 ${deletedColCount} 列（到第 ${maxCol} 列）`);
  
  // 清空从 startCol 开始到 maxCol 的所有列的内容
  const maxRow = dimensions.bottom || 0;
  let clearedCells = 0;
  for (let col = startCol; col <= maxCol; col++) {
    for (let row = 1; row <= maxRow; row++) {
      const cell = worksheet.getCell(row, col);
      // 清空所有单元格，无论是否有值
      const hadValue = cell.value !== null && cell.value !== undefined && cell.value !== '';
      cell.value = null;
      cell.style = {};
      if (hadValue) {
        clearedCells++;
      }
    }
  }
  console.log(`[删除列] ${sheetName}: 已清空 ${clearedCells} 个有值的单元格，共处理 ${(maxCol - startCol + 1) * maxRow} 个单元格`);
}

/**
 * 确保有足够的工作任务列，并删除多余的列
 * @param {ExcelJS.Worksheet} worksheet Excel 工作表
 * @param {number} requiredCount 需要的工作任务数量
 * @param {string} sheetName sheet名称（用于日志）
 * @returns {Array} 所有任务列的配置
 */
function ensureTaskColumns(worksheet, requiredCount, sheetName = '') {
  const existingColumns = findTaskColumns(worksheet);
  const headerRow = worksheet.getRow(1);
  
  console.log(`[任务列检查] ${sheetName}: 现有列数=${existingColumns.length}, 需要列数=${requiredCount}`);
  
  // 如果现有列数过多，需要删除多余的列
  if (existingColumns.length > requiredCount) {
    // 找到需要保留的最后一列的位置
    const lastKeptColumn = requiredCount > 0 
      ? existingColumns[requiredCount - 1].hoursCol
      : 4; // 如果没有需要保留的列，则保留到D列（总工时）
    
    console.log(`[任务列删除] ${sheetName}: 保留到第 ${lastKeptColumn} 列，删除从第 ${lastKeptColumn + 1} 列开始的所有列`);
    
    // 删除从最后一列之后的所有列
    const startDeleteCol = lastKeptColumn + 1;
    deleteColumnsFrom(worksheet, startDeleteCol, sheetName);
    
    // 只返回需要的列
    return existingColumns.slice(0, requiredCount);
  }
  
  // 如果现有列数不足，需要添加
  if (existingColumns.length < requiredCount) {
    let nextTaskNumber = existingColumns.length > 0 
      ? existingColumns[existingColumns.length - 1].taskNumber + 1
      : 1;
    
    // 找到最后一个列的位置
    let lastCol = 4; // D列是总工时，从E列开始是工作任务
    if (existingColumns.length > 0) {
      lastCol = existingColumns[existingColumns.length - 1].hoursCol;
    }
    
    // 添加新的列
    while (existingColumns.length < requiredCount) {
      const taskCol = lastCol + 1;
      const hoursCol = lastCol + 2;
      
      // 设置列名
      headerRow.getCell(taskCol).value = `工作任务${nextTaskNumber}(任务)`;
      headerRow.getCell(hoursCol).value = `工作任务${nextTaskNumber}(工时)`;
      
      existingColumns.push({
        taskNumber: nextTaskNumber,
        taskCol,
        hoursCol
      });
      
      nextTaskNumber++;
      lastCol = hoursCol;
    }
  }
  
  return existingColumns;
}

/**
 * 生成工作内容参考 Excel
 * @param {Object} aggregatedData 聚合后的项目数据
 * @param {Array} dailyReports 解析后的日报数据数组
 * @param {number} year 年份
 * @param {number} month 月份
 * @param {string} outputDir 输出目录
 * @param {string} templatePath 模板文件路径（可选）
 * @returns {Promise<string>} 生成的 Excel 文件路径
 */
async function generateWorkReference(aggregatedData, dailyReports, year, month, outputDir, templatePath = null) {
  const { projects } = aggregatedData;
  
  // 步骤1：日期去重（保留第一个）
  console.log(`[日期去重] 开始处理，原始日报数=${dailyReports.length}`);
  const uniqueDailyReports = [];
  const seenDates = new Set();
  const duplicateDates = [];
  
  dailyReports.forEach(report => {
    if (!seenDates.has(report.date)) {
      seenDates.add(report.date);
      uniqueDailyReports.push(report);
    } else {
      duplicateDates.push(report.date);
      console.log(`[日期去重] 跳过重复日期: ${report.date}`);
    }
  });
  
  if (duplicateDates.length > 0) {
    console.log(`[日期去重] 发现 ${duplicateDates.length} 个重复日期: ${duplicateDates.join(', ')}`);
  }
  console.log(`[日期去重] 去重完成，去重后日报数=${uniqueDailyReports.length}`);
  console.log(`[日期去重] 日期列表: ${uniqueDailyReports.map(r => r.date).join(', ')}`);
  
  // 创建工作簿
  const workbook = new ExcelJS.Workbook();
  
  // 如果模板存在，读取模板
  if (templatePath && await fs.pathExists(templatePath)) {
    console.log(`[模板读取] 读取模板文件: ${templatePath}`);
    await workbook.xlsx.readFile(templatePath);
  }
  
  // 获取或创建"每日执行"sheet
  let dailySheet = workbook.getWorksheet('每日执行');
  if (!dailySheet) {
    dailySheet = workbook.addWorksheet('每日执行');
    console.log(`[工作表] 创建新的"每日执行"sheet`);
  } else {
    console.log(`[工作表] 使用现有的"每日执行"sheet`);
  }
  
  // 设置表头（如果不存在）
  const headerRow = dailySheet.getRow(1);
  if (!headerRow.getCell(1).value) {
    headerRow.getCell(1).value = '日期';
    headerRow.getCell(2).value = '起（上班时间）';
    headerRow.getCell(3).value = '止（下班时间）';
    headerRow.getCell(4).value = '总工时';
  }
  
  // 步骤2：强制清空所有数据行
  const dimensions = dailySheet.dimensions;
  if (dimensions && dimensions.bottom > 1) {
    console.log(`[清空数据] 每日执行: 开始清空第2行到第${dimensions.bottom}行的所有数据`);
    let clearedCells = 0;
    for (let row = 2; row <= dimensions.bottom; row++) {
      const rowObj = dailySheet.getRow(row);
      rowObj.eachCell((cell) => {
        if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
          cell.value = null;
          clearedCells++;
        }
      });
    }
    console.log(`[清空数据] 每日执行: 已清空 ${clearedCells} 个有值的单元格`);
  } else {
    console.log(`[清空数据] 每日执行: 无需清空（维度=${dimensions ? dimensions.bottom : 'null'}）`);
  }
  
  // 步骤3：从下往上删除所有数据行（确保删除彻底）
  const dimensionsAfterClear = dailySheet.dimensions;
  if (dimensionsAfterClear && dimensionsAfterClear.bottom > 1) {
    const rowsToDelete = [];
    // 收集所有需要删除的行号（从第2行开始，从下往上）
    for (let r = dimensionsAfterClear.bottom; r >= 2; r--) {
      rowsToDelete.push(r);
    }
    console.log(`[删除行] 每日执行: 准备从下往上删除 ${rowsToDelete.length} 行（从第${rowsToDelete[rowsToDelete.length - 1]}行到第${rowsToDelete[0]}行）`);
    
    // 从下往上删除
    for (const r of rowsToDelete) {
      dailySheet.spliceRows(r, 1);
    }
    console.log(`[删除行] 每日执行: 从下往上删除完成`);
  } else {
    console.log(`[删除行] 每日执行: 无需删除（维度=${dimensionsAfterClear ? dimensionsAfterClear.bottom : 'null'}）`);
  }
  
  // 步骤4：验证删除结果
  const finalLastRow = dailySheet.lastRow;
  const finalDimensions = dailySheet.dimensions;
  if (finalLastRow && finalLastRow.number > 1) {
    console.warn(`[验证] 每日执行: 警告！删除后仍有数据行，最后一行=${finalLastRow.number}, 维度=${finalDimensions ? finalDimensions.bottom : 'null'}`);
  } else {
    console.log(`[验证] 每日执行: 删除成功，当前只有表头行（最后一行=${finalLastRow?.number || 1}）`);
  }
  
  // 确保有足够的工作任务列
  const taskColumns = ensureTaskColumns(dailySheet, projects.length, '每日执行');
  
  // 创建项目名称到列索引的映射
  const projectToColumnMap = new Map();
  projects.forEach((project, index) => {
    if (index < taskColumns.length) {
      projectToColumnMap.set(project.name, taskColumns[index]);
    }
  });
  
  // 步骤5：按去重后的数据填充
  console.log(`[填充数据] 每日执行: 开始填充 ${uniqueDailyReports.length} 天的数据`);
  let rowIndex = 2; // 从第2行开始（第1行是表头）
  
  uniqueDailyReports.forEach(report => {
    const row = dailySheet.getRow(rowIndex);
    console.log(`[填充数据] 每日执行: 第${rowIndex}行, 日期=${report.date}`);
    
    // 填充基础信息
    // 日期格式：yyyy/mm/dd
    // 使用 dateToExcelSerial 避免时区转换问题
    const dateCell = row.getCell(1);
    const dateSerial = dateToExcelSerial(report.date);
    dateCell.value = dateSerial;
    dateCell.numFmt = 'yyyy/mm/dd';
    
    row.getCell(2).value = report.workStartTime; // 起
    row.getCell(3).value = report.workEndTime; // 止
    row.getCell(4).value = report.totalWorkHours; // 总工时
    
    // 填充工作任务
    report.projects.forEach(project => {
      const columnConfig = projectToColumnMap.get(project.name);
      if (columnConfig) {
        // 如果该日期该任务有提交，填入项目名称
        row.getCell(columnConfig.taskCol).value = project.name;
        // 工时列留空，等待人工填写
      }
    });
    
    rowIndex++;
  });
  
  console.log(`[填充数据] 每日执行: 填充完成，共填充 ${uniqueDailyReports.length} 行数据`);
  
  // 获取或创建"内容参考"sheet
  let contentSheet = workbook.getWorksheet('内容参考');
  if (!contentSheet) {
    contentSheet = workbook.addWorksheet('内容参考');
  }
  
  // 设置"内容参考"sheet的表头
  const contentHeaderRow = contentSheet.getRow(1);
  if (!contentHeaderRow.getCell(1).value) {
    contentHeaderRow.getCell(1).value = '项目名称';
    contentHeaderRow.getCell(2).value = '工作内容';
  }
  
  // 步骤2：强制清空所有数据行（内容参考sheet）
  const contentDimensions = contentSheet.dimensions;
  if (contentDimensions && contentDimensions.bottom > 1) {
    console.log(`[清空数据] 内容参考: 开始清空第2行到第${contentDimensions.bottom}行的所有数据`);
    let clearedCells = 0;
    for (let row = 2; row <= contentDimensions.bottom; row++) {
      const rowObj = contentSheet.getRow(row);
      rowObj.eachCell((cell) => {
        if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
          cell.value = null;
          clearedCells++;
        }
      });
    }
    console.log(`[清空数据] 内容参考: 已清空 ${clearedCells} 个有值的单元格`);
  }
  
  // 步骤3：从下往上删除所有数据行（内容参考sheet）
  const contentDimensionsAfterClear = contentSheet.dimensions;
  if (contentDimensionsAfterClear && contentDimensionsAfterClear.bottom > 1) {
    const rowsToDelete = [];
    // 收集所有需要删除的行号（从第2行开始，从下往上）
    for (let r = contentDimensionsAfterClear.bottom; r >= 2; r--) {
      rowsToDelete.push(r);
    }
    console.log(`[删除行] 内容参考: 准备从下往上删除 ${rowsToDelete.length} 行`);
    
    // 从下往上删除
    for (const r of rowsToDelete) {
      contentSheet.spliceRows(r, 1);
    }
    console.log(`[删除行] 内容参考: 从下往上删除完成`);
  }
  
  // 步骤4：验证删除结果（内容参考sheet）
  const contentFinalLastRow = contentSheet.lastRow;
  if (contentFinalLastRow && contentFinalLastRow.number > 1) {
    console.warn(`[验证] 内容参考: 警告！删除后仍有数据行，最后一行=${contentFinalLastRow.number}`);
  } else {
    console.log(`[验证] 内容参考: 删除成功，当前只有表头行（最后一行=${contentFinalLastRow?.number || 1}）`);
  }
  
  // 填充项目名称（工作内容留空，等待人工填写）
  projects.forEach((project, index) => {
    const row = contentSheet.getRow(index + 2);
    row.getCell(1).value = project.name;
    row.getCell(2).value = ''; // 工作内容留空
  });
  
  // 保存文件
  const fileName = '工作内容参考.xlsx';
  const filePath = path.join(outputDir, fileName);
  await workbook.xlsx.writeFile(filePath);
  
  return filePath;
}

module.exports = {
  generateWorkReference
};
