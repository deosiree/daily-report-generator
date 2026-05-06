const path = require('path');
const {
  DIR_REPORTS,
  DIR_DAILY_REPORTS,
  INITIAL_MONTHLY_REPORT_FILE,
  WORK_REFERENCE_FILE,
  FINAL_MONTHLY_REPORT_FILE,
  DAILY_SUM_MONTHLY_REPORT_FILE,
  OVERTIME_FORM_FILE_SUFFIX,
  YEAR_SUFFIX,
  MONTH_SUFFIX
} = require('../constants');

/**
 * 获取报表根目录（config.reportOutputDir，默认 ./reports）
 * @param {Object} config
 * @returns {string}
 */
function getBaseReportDir(config = {}) {
  return config.reportOutputDir || DIR_REPORTS;
}

/**
 * 获取某年某月的月度根目录：reports/[YYYY]年/[M]月
 * @param {Object} config
 * @param {number} year
 * @param {number} month 1-12
 * @returns {string}
 */
function getMonthFolder(config = {}, year, month) {
  const base = getBaseReportDir(config);
  const yearDir = `${year}${YEAR_SUFFIX}`;
  const monthDir = `${month}${MONTH_SUFFIX}`;
  return path.join(base, yearDir, monthDir);
}

/**
 * 获取日报目录：reports/[YYYY]年/[M]月/日报
 * @param {Object} config
 * @param {number} year
 * @param {number} month 1-12
 * @returns {string}
 */
function getDailyReportDir(config = {}, year, month) {
  return path.join(getMonthFolder(config, year, month), DIR_DAILY_REPORTS);
}

/**
 * 获取初始月报路径：reports/[YYYY]年/[M]月/初始月报.md
 */
function getInitialMonthlyReportPath(config = {}, year, month) {
  return path.join(getMonthFolder(config, year, month), INITIAL_MONTHLY_REPORT_FILE);
}

/**
 * 获取工作内容参考 Excel 路径：reports/[YYYY]年/[M]月/工作内容参考.xlsx
 */
function getWorkReferencePath(config = {}, year, month) {
  return path.join(getMonthFolder(config, year, month), WORK_REFERENCE_FILE);
}

/**
 * 获取最终月报路径：reports/[YYYY]年/[M]月/月报.md
 */
function getFinalMonthlyReportPath(config = {}, year, month) {
  return path.join(getMonthFolder(config, year, month), FINAL_MONTHLY_REPORT_FILE);
}

/**
 * 获取日维度归纳月报路径：reports/[YYYY]年/[M]月/DailySum月报.md
 */
function getDailySumMonthlyReportPath(config = {}, year, month) {
  return path.join(getMonthFolder(config, year, month), DAILY_SUM_MONTHLY_REPORT_FILE);
}

/**
 * 获取加班申请单路径：reports/[YYYY]年/[M]月/[M]月加班申请单.xlsx
 * 注意：仅负责相对路径，是否 resolve 为绝对路径由调用方决定
 */
function getOvertimeFormPath(config = {}, year, month) {
  const monthFolder = getMonthFolder(config, year, month);
  const fileName = `${month}${OVERTIME_FORM_FILE_SUFFIX}`;
  return path.join(monthFolder, fileName);
}

module.exports = {
  getBaseReportDir,
  getMonthFolder,
  getDailyReportDir,
  getInitialMonthlyReportPath,
  getWorkReferencePath,
  getFinalMonthlyReportPath,
  getDailySumMonthlyReportPath,
  getOvertimeFormPath
};

