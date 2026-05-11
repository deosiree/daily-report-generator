/**
 * 月报生成器：汇总当月所有日报生成一份 Markdown 月报
 * 目录规则与 parseDailyReports 一致：reports/[年]年/[月]月/日报/日报_YYYY-MM-DD.md（或旧版目录）
 * 月报输出：reports/月报/[年]年/月报_YYYY-MM.md
 */

const path = require('path');
const fs = require('fs-extra');
const dayjs = require('dayjs');
const { ensureDir, readConfig, writeFile } = require('./utils');
const { parseDailyReports, resolveDailyReportDir } = require('./monthlyReport/parseDailyReports');
const {
  filterParsedDailyReportsByAllowedAuthors,
  DEFAULT_ALLOWED_AUTHORS
} = require('./utils/authorFilter');
const { replaceDailyReportCodeSection } = require('./utils/dailyMarkdownCodeSection');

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

  const parsedRaw = await parseDailyReports(y, m, baseReportDir);
  if (parsedRaw.length === 0) {
    const hint = path.join(baseReportDir, `${y}年`, `${m}月`, '日报');
    throw new Error(`在目录中未找到任何日报: ${hint}`);
  }

  const allowedAuthors = config.monthlyDailySum?.allowedAuthors || DEFAULT_ALLOWED_AUTHORS;
  const parsedFiltered = filterParsedDailyReportsByAllowedAuthors(parsedRaw, allowedAuthors);
  const projectsByDate = new Map(parsedFiltered.map(r => [r.date, r.projects]));

  const dailyDir = await resolveDailyReportDir(baseReportDir, y, m);
  if (!dailyDir) {
    throw new Error(`无法解析日报目录: ${baseReportDir} ${y}年${m}月`);
  }

  const names = await fs.readdir(dailyDir);
  const mdFiles = names.filter(name => name.toLowerCase().endsWith('.md') && name.startsWith('日报_'));

  const dailyReports = [];
  for (const name of mdFiles) {
    const fullPath = path.join(dailyDir, name);
    let content = await fs.readFile(fullPath, 'utf-8');
    const dm = name.match(/(\d{4}-\d{2}-\d{2})/);
    let dateStr = dm ? dm[1] : dayjs((await fs.stat(fullPath)).mtime).format('YYYY-MM-DD');

    const projects = projectsByDate.get(dateStr);
    if (projects !== undefined) {
      content = replaceDailyReportCodeSection(content, projects);
    }

    dailyReports.push({
      file: fullPath,
      date: dateStr,
      content
    });
  }

  dailyReports.sort((a, b) => a.date.localeCompare(b.date));

  if (dailyReports.length === 0) {
    throw new Error(`目录中无日报_*.md 文件: ${dailyDir}`);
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
