// 日期时间工具
const {
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  isWeekendOrHoliday,
  applyFuzzyTimePlus1,
  calculateWorkDuration,
  calculateWorkAndOvertimeHours
} = require('./dateUtils');

// 文件操作工具
const {
  ensureDir,
  readConfig,
  writeFile,
  getFilesInDir,
  getFilesInDirRecursive,
  getTodayFiles,
  getTodayNotes
} = require('./fileUtils');

module.exports = {
  // 日期时间工具
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  isWeekendOrHoliday,
  applyFuzzyTimePlus1,
  calculateWorkDuration,
  calculateWorkAndOvertimeHours,
  
  // 文件操作工具
  ensureDir,
  readConfig,
  writeFile,
  getFilesInDir,
  getFilesInDirRecursive,
  getTodayFiles,
  getTodayNotes
};
