/**
 * 读取工作内容参考 Excel 模块
 * 读取编辑后的工作内容参考.xlsx
 */

const ExcelJS = require('exceljs');
const dayjs = require('dayjs');

/**
 * 从 Excel 单元格解析日期
 * @param {*} value - 单元格值
 * @returns {string|null} YYYY-MM-DD 格式的日期字符串
 */
function parseDateFromCell(value) {
  if (!value) return null;

  if (value instanceof Date) {
    return dayjs(value).format('YYYY-MM-DD');
  }

  if (typeof value === 'string') {
    const parsed = dayjs(value, ['YYYY/M/D', 'YYYY-MM-DD', 'M/D/YYYY']);
    return parsed.isValid() ? parsed.format('YYYY-MM-DD') : null;
  }

  if (typeof value === 'number') {
    // Excel 日期序列号
    const excelEpoch = new Date(1899, 11, 30);
    const d = new Date(excelEpoch.getTime() + value * 86400000);
    return dayjs(d).format('YYYY-MM-DD');
  }

  return null;
}

/**
 * 从 Excel 单元格解析时间
 * @param {*} value - 单元格值
 * @returns {string|null} HH:mm 格式的时间字符串
 */
function parseTimeFromCell(value) {
  if (!value) return null;

  if (value instanceof Date) {
    return dayjs(value).format('HH:mm');
  }

  if (typeof value === 'string') {
    // 尝试解析时间字符串 "HH:mm" 或 "HH:mm:ss"
    const timeMatch = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (timeMatch) {
      const hours = parseInt(timeMatch[1], 10);
      const minutes = parseInt(timeMatch[2], 10);
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }
    return null;
  }

  if (typeof value === 'number') {
    // Excel 时间序列号（小数部分表示时间）
    // 例如：0.5 表示 12:00:00
    const totalSeconds = Math.floor(value * 86400);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  return null;
}

/**
 * 读取工作内容参考 Excel
 * @param {string} filePath Excel 文件路径
 * @returns {Promise<Object>} 读取的数据
 */
async function readWorkReference(filePath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const result = {
    dailyExecution: {
      "工时统计": [] // 存储所有日期的起止时间和总工时
    },
    contentReference: {} // 内容参考数据：{ "translationtool": "工作内容...", ... }
  };

  // 读取"每日执行"sheet
  const dailySheet = workbook.getWorksheet('每日执行');
  if (dailySheet) {
    // 查找所有"工作任务x(任务)"列
    const headerRow = dailySheet.getRow(1);
    const taskColumns = [];
    headerRow.eachCell((cell, colNumber) => {
      const value = cell.value;
      console.log(`[读取工作内容参考] 找到 "每日执行" sheet`, value, typeof value, value.match(/工作任务(\d+)[(（](任务)[)）]/));
      if (value && typeof value === 'string') {
        // 支持中文括号（任务）和英文括号(任务)
        // 匹配模式：工作任务数字(或（)任务(或）)
        const match = value.match(/工作任务(\d+)[(（]任务[)）]/);
        if (match) {
          const taskNumber = parseInt(match[1], 10);
          taskColumns.push({
            taskNumber,
            taskCol: colNumber,
            hoursCol: colNumber + 1
          });
        }
      }
    });

    // 按任务编号排序
    taskColumns.sort((a, b) => a.taskNumber - b.taskNumber);

    console.log(`[读取工作内容参考] 找到 ${taskColumns.length} 个工作任务列: ${taskColumns.map(column => column.taskNumber).join(', ')}`);

    // 读取每一行数据
    dailySheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // 跳过表头

      // 读取日期（A列）
      const dateCell = row.getCell(1);
      const dateStr = parseDateFromCell(dateCell.value);
      if (!dateStr) return; // 跳过空行

      // 读取起止时间（B列、C列）
      const startTimeCell = row.getCell(2);
      const endTimeCell = row.getCell(3);
      const startTime = parseTimeFromCell(startTimeCell.value) || '';
      const endTime = parseTimeFromCell(endTimeCell.value) || '';

      // 读取总工时（D列）
      const totalHoursCell = row.getCell(4);
      let totalHours = 0;
      if (totalHoursCell.value !== null && totalHoursCell.value !== undefined && totalHoursCell.value !== '') {
        if (typeof totalHoursCell.value === 'number') {
          totalHours = totalHoursCell.value;
        } else if (typeof totalHoursCell.value === 'string') {
          const parsed = parseFloat(totalHoursCell.value);
          if (!isNaN(parsed)) {
            totalHours = parsed;
          }
        }
      }

      // 添加到"工时统计"
      result.dailyExecution["工时统计"].push({
        date: dateStr,
        startTime,
        endTime,
        totalHours
      });

      // 读取每个工作任务的工时
      taskColumns.forEach(columnConfig => {
        const taskCell = row.getCell(columnConfig.taskCol);
        const hoursCell = row.getCell(columnConfig.hoursCol);

        const projectName = taskCell.value;
        const hours = hoursCell.value;

        if (projectName && typeof projectName === 'string') {
          // 如果工时有值，转换为数字
          let hoursValue = null;
          if (hours !== null && hours !== undefined && hours !== '') {
            if (typeof hours === 'number') {
              hoursValue = hours;
            } else if (typeof hours === 'string') {
              const parsed = parseFloat(hours);
              if (!isNaN(parsed)) {
                hoursValue = parsed;
              }
            }
          }

          // 只存储有值的工时（> 0）
          if (hoursValue !== null && hoursValue > 0) {
            // 初始化项目数组（如果不存在）
            if (!result.dailyExecution[projectName]) {
              result.dailyExecution[projectName] = [];
            }

            // 添加到项目数组
            result.dailyExecution[projectName].push({
              date: dateStr,
              startTime,
              endTime,
              hours: hoursValue
            });
          }
        }
      });
    });

    // 按日期排序
    result.dailyExecution["工时统计"].sort((a, b) => a.date.localeCompare(b.date));
    Object.keys(result.dailyExecution).forEach(projectName => {
      if (projectName !== "工时统计") {
        result.dailyExecution[projectName].sort((a, b) => a.date.localeCompare(b.date));
      }
    });
  }

  // 读取"内容参考"sheet
  const contentSheet = workbook.getWorksheet('内容参考');
  if (contentSheet) {
    contentSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // 跳过表头

      const projectCell = row.getCell(1);
      const contentCell = row.getCell(2);

      const projectName = projectCell.value;
      const content = contentCell.value;

      if (projectName && typeof projectName === 'string') {
        result.contentReference[projectName] = content || '';
      }
    });
  }

  return result;
}

module.exports = {
  readWorkReference
};
