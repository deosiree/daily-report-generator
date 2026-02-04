/**
 * 月报生成器：汇总当月所有日报生成一份 Markdown 月报
 * 目录规则：
 * - 日报来源：reports/日报/[年]年/[月]月/日报_YYYY-MM-DD.md
 * - 月报输出：reports/月报/[年]年/月报_YYYY-MM.md
 */

const path = require('path');
const fs = require('fs-extra');
const dayjs = require('dayjs');
const { ensureDir, readConfig, writeFile } = require('./utils');

/**
 * 读取指定目录下的所有日报文件
 * @param {string} dailyDir 日报所在目录
 * @returns {Promise<Array<{ file: string, date: string, content: string }>>}
 */
async function loadDailyReports(dailyDir) {
  if (!(await fs.pathExists(dailyDir))) {
    return [];
  }

  const files = await fs.readdir(dailyDir);
  const mdFiles = files.filter(name => name.toLowerCase().endsWith('.md'));

  const reports = [];
  for (const name of mdFiles) {
    const fullPath = path.join(dailyDir, name);
    const content = await fs.readFile(fullPath, 'utf-8');

    // 尝试从文件名中解析日期：日报_YYYY-MM-DD.md
    let dateStr = '';
    const m = name.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) {
      dateStr = m[1];
    } else {
      // 兜底：按文件修改时间
      const stat = await fs.stat(fullPath);
      dateStr = dayjs(stat.mtime).format('YYYY-MM-DD');
    }

    reports.push({
      file: fullPath,
      date: dateStr,
      content
    });
  }

  // 按日期排序
  reports.sort((a, b) => a.date.localeCompare(b.date));
  return reports;
}

/**
 * 生成月报内容
 * @param {number} year 年份
 * @param {number} month 月份（1-12）
 * @param {Array<{ file: string, date: string, content: string }>} dailyReports
 */
function buildMonthlyMarkdown(year, month, dailyReports) {
  const ym = `${year}-${String(month).padStart(2, '0')}`;
  let md = `# 工作月报 - ${ym}\n\n`;
  md += `> 本月报由日报自动汇总生成，共包含 ${dailyReports.length} 天的日报。\n\n`;
  md += '---\n\n';

  for (const report of dailyReports) {
    md += `## ${report.date}\n\n`;
    md += report.content.trim();
    md += '\n\n---\n\n';
  }

  return md;
}

/**
 * 生成指定年月的月报
 * @param {Object} options
 * @param {number} [options.year] 年份，默认当前年
 * @param {number} [options.month] 月份（1-12），默认当前月
 * @returns {Promise<string>} 生成的月报路径
 */
async function generateMonthlyReport({ year, month } = {}) {
  const now = dayjs();
  const y = year || now.year();
  const m = month || now.month() + 1;

  const config = await readConfig();
  const baseReportDir = config.reportOutputDir || './reports';

  const dailyDir = path.join(
    baseReportDir,
    '日报',
    `${y}年`,
    `${m}月`
  );

  const dailyReports = await loadDailyReports(dailyDir);
  if (dailyReports.length === 0) {
    throw new Error(`在目录中未找到任何日报: ${dailyDir}`);
  }

  const monthlyDir = path.join(
    baseReportDir,
    '月报',
    `${y}年`
  );
  await ensureDir(monthlyDir);

  const fileName = `月报_${y}-${String(m).padStart(2, '0')}.md`;
  const filePath = path.join(monthlyDir, fileName);

  const content = buildMonthlyMarkdown(y, m, dailyReports);
  await writeFile(filePath, content);

  console.log(`月报已生成: ${filePath}`);
  return filePath;
}

module.exports = {
  generateMonthlyReport
};

