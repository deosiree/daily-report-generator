/**
 * 月报生成主入口模块
 * 协调各模块，实现阶段1和阶段3的功能
 */

const path = require('path');
const fs = require('fs-extra');
const dayjs = require('dayjs');
const { readConfig, ensureDir, writeFile } = require('../utils');
const {
  filterParsedDailyReportsByAllowedAuthors,
  DEFAULT_ALLOWED_AUTHORS
} = require('../utils/authorFilter');
const {
  getMonthFolder,
  getInitialMonthlyReportPath,
  getWorkReferencePath,
  getFinalMonthlyReportPath
} = require('../utils/reportPath');
const { parseDailyReports } = require('./parseDailyReports');
const { aggregateProjects } = require('./aggregateProjects');
const { generateInitialReport } = require('./generateInitialReport');
const { generateWorkReference } = require('./generateWorkReference');
const { readWorkReference } = require('./readWorkReference');
const { generateFinalReport } = require('./generateFinalReport');

/**
 * 阶段1：生成初始月报和工作内容参考
 * @param {Object} options
 * @param {number} [options.year] 年份
 * @param {number} [options.month] 月份 (1-12)
 * @returns {Promise<Object>} 生成的文件路径
 */
async function generateInitialMonthlyReport({ year, month } = {}) {
  const now = dayjs();
  const y = year || now.year();
  const m = month || now.month() + 1;
  
  const config = await readConfig();
  const baseReportDir = config.reportOutputDir || './reports';
  
  // 解析日报
  console.log(`正在解析 ${y}年${m}月 的日报...`);
  const dailyReportsRaw = await parseDailyReports(y, m, baseReportDir);
  
  if (dailyReportsRaw.length === 0) {
    throw new Error(`在目录中未找到任何日报: ${path.join(baseReportDir, `${y}年`, `${m}月`, '日报')}`);
  }

  const allowedAuthors = config.monthlyDailySum?.allowedAuthors || DEFAULT_ALLOWED_AUTHORS;
  const dailyReports = filterParsedDailyReportsByAllowedAuthors(dailyReportsRaw, allowedAuthors);
  
  console.log(`解析完成，共 ${dailyReports.length} 天的日报（已按 allowedAuthors 过滤代码提交）`);
  
  // 聚合项目数据
  console.log('正在聚合项目数据...');
  const aggregatedData = aggregateProjects(dailyReports);
  console.log(`聚合完成，共 ${aggregatedData.projects.length} 个项目`);
  
  // 生成初始月报
  console.log('正在生成初始月报...');
  const initialReportContent = generateInitialReport(aggregatedData, dailyReports, config);

  const monthlyDir = getMonthFolder(config, y, m);
  await ensureDir(monthlyDir);

  const initialReportPath = getInitialMonthlyReportPath(config, y, m);
  await writeFile(initialReportPath, initialReportContent);
  console.log(`初始月报已生成: ${initialReportPath}`);
  
  // 生成工作内容参考 Excel
  console.log('正在生成工作内容参考 Excel...');
  const templatePath = path.join(baseReportDir, '工作内容参考.xlsx');
  const workReferencePath = await generateWorkReference(
    aggregatedData,
    dailyReports,
    y,
    m,
    monthlyDir,
    templatePath
  );
  console.log(`工作内容参考已生成: ${workReferencePath}`);
  
  return {
    initialReportPath,
    workReferencePath
  };
}

/**
 * 阶段3：生成最终月报
 * @param {Object} options
 * @param {number} [options.year] 年份
 * @param {number} [options.month] 月份 (1-12)
 * @returns {Promise<string>} 生成的最终月报文件路径
 */
async function generateFinalMonthlyReport({ year, month } = {}) {
  const now = dayjs();
  const y = year || now.year();
  const m = month || now.month() + 1;
  
  const config = await readConfig();
  const baseReportDir = config.reportOutputDir || './reports';
  
  const monthlyDir = getMonthFolder(config, y, m);
  
  const initialReportPath = getInitialMonthlyReportPath(config, y, m);
  const workReferencePath = getWorkReferencePath(config, y, m);
  const finalReportPath = getFinalMonthlyReportPath(config, y, m);
  
  // 检查文件是否存在
  if (!(await fs.pathExists(initialReportPath))) {
    throw new Error(`初始月报文件不存在: ${initialReportPath}`);
  }
  
  if (!(await fs.pathExists(workReferencePath))) {
    throw new Error(`工作内容参考文件不存在: ${workReferencePath}`);
  }
  
  // 读取工作内容参考
  console.log('正在读取工作内容参考 Excel...');
  const workReferenceData = await readWorkReference(workReferencePath);
  console.log('读取完成');
  
  // 生成最终月报
  console.log('正在生成最终月报...');
  const finalPath = await generateFinalReport(
    initialReportPath,
    workReferenceData,
    finalReportPath
  );
  console.log(`最终月报已生成: ${finalPath}`);
  
  return finalPath;
}

module.exports = {
  generateInitialMonthlyReport,
  generateFinalMonthlyReport
};
