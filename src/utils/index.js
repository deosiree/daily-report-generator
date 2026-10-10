// 日期时间工具
const {
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  isWeekendOrHoliday,
  applyFuzzyTimePlus1,
  calculateWorkDuration,
  calculateWorkHours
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

const {
  DEFAULT_ALLOWED_AUTHORS,
  normalizeAllowedAuthors,
  filterCommitsByAllowedAuthors,
  filterCommitsByRepo,
  filterParsedDailyReportsByAllowedAuthors
} = require('./authorFilter');

const {
  sanitizeCommitMessage,
  stripBom
} = require('./textUtils');

module.exports = {
  // 日期时间工具
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  isWeekendOrHoliday,
  applyFuzzyTimePlus1,
  calculateWorkDuration,
  calculateWorkHours,
  
  // 文件操作工具
  ensureDir,
  readConfig,
  writeFile,
  getFilesInDir,
  getFilesInDirRecursive,
  getTodayFiles,
  getTodayNotes,

  DEFAULT_ALLOWED_AUTHORS,
  normalizeAllowedAuthors,
  filterCommitsByAllowedAuthors,
  filterCommitsByRepo,
  filterParsedDailyReportsByAllowedAuthors,

  sanitizeCommitMessage,
  stripBom
};
