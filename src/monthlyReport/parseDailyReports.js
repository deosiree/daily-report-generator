/**
 * 日报解析模块
 * 解析指定月份的所有日报文件，提取结构化数据
 */

const path = require('path');
const fs = require('fs-extra');
const dayjs = require('dayjs');
const { YEAR_SUFFIX, MONTH_SUFFIX, DIR_DAILY_REPORTS, FILE_ENCODING } = require('../constants');
const { getDailyReportDir } = require('../utils/reportPath');
const { stripBom } = require('../utils/textUtils');

function extractSection(content, titlePattern) {
  const regex = new RegExp(`##\\s*${titlePattern}[\\s\\S]*?(?=\\n##\\s|$)`);
  const match = content.match(regex);
  return match ? match[0] : '';
}

function extractBulletLines(sectionContent, emptyMarker) {
  if (!sectionContent || sectionContent.includes(emptyMarker)) {
    return [];
  }

  return sectionContent
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.startsWith('- '))
    .map(line => line.replace(/^- \[[ xX]\]\s*/, '').replace(/^- /, '').trim())
    .filter(Boolean);
}

/**
 * 解析单个日报文件
 * @param {string} filePath 日报文件路径
 * @param {string} date 日期字符串 (YYYY-MM-DD)
 * @returns {Object|null} 解析后的日报数据，失败返回 null
 */
async function parseDailyReport(filePath, date) {
  try {
    const content = stripBom(await fs.readFile(filePath, FILE_ENCODING));
    
    // 提取时间区间
    const timeRangeMatch = content.match(/\*\*时间区间\*\*:\s*(\d{2}:\d{2})\s*~\s*(\d{2}:\d{2})/);
    const workStartTime = timeRangeMatch ? timeRangeMatch[1] : '';
    const workEndTime = timeRangeMatch ? timeRangeMatch[2] : '';
    
    // 提取总工作时间（支持小数，如 9.5小时）
    const totalHoursMatch = content.match(/\*\*总工作时间\*\*:\s*([\d.]+)小时/);
    const totalWorkHours = totalHoursMatch ? parseFloat(totalHoursMatch[1]) : 0;
    
    // 提取项目提交记录
    const projects = [];
    // 匹配项目标题：#### 📁 project-name，后面跟着内容直到下一个 #### 或 ##
    const projectRegex = /####\s*📁\s*([^\n]+)([\s\S]*?)(?=####\s*📁|##\s*[🧪📝⚠️📅]|$)/g;
    let projectMatch;
    
    while ((projectMatch = projectRegex.exec(content)) !== null) {
      const projectName = projectMatch[1].trim();
      const projectContent = projectMatch[2];
      
      // 提取提交信息：- **hash** - message，后面可选作者/时间信息
      const commits = [];
      const commitRegex = /-\s*\*\*([^\*]+)\*\*\s*-\s*([^\n]+)([\s\S]*?)(?=\n-\s*\*\*|\n####\s*📁|\n##\s*[🧪📝⚠️📅]|$)/g;
      let commitMatch;
      
      while ((commitMatch = commitRegex.exec(projectContent)) !== null) {
        const hash = commitMatch[1].trim();
        const message = commitMatch[2].trim();
        const commitMeta = commitMatch[3] || '';
        const authorMatch = commitMeta.match(/-\s*作者:\s*([^\n]+)/);
        commits.push({
          hash,
          message,
          author: authorMatch ? authorMatch[1].trim() : ''
        });
      }
      
      if (commits.length > 0) {
        projects.push({
          name: projectName,
          commits
        });
      }
    }
    
    // 提取截图记录
    const screenshots = [];
    const screenshotSectionMatch = content.match(/##\s*🧪\s*测试记录[\s\S]*?##\s*📝/);
    if (screenshotSectionMatch) {
      const screenshotContent = screenshotSectionMatch[0];
      // 匹配格式：- **filename** (HH:mm:ss)
      // 后面跟着：![测试截图](file:///path/to/image.png)
      // 使用更灵活的正则，支持不同的换行和空白字符
      const screenshotRegex = /-\s*\*\*([^\*]+)\*\*\s*\((\d{2}:\d{2}:\d{2})\)[\s\S]*?!\[([^\]]*)\]\(([^\)]+)\)/g;
      let screenshotMatch;
      
      while ((screenshotMatch = screenshotRegex.exec(screenshotContent)) !== null) {
        screenshots.push({
          filename: screenshotMatch[1].trim(),
          time: screenshotMatch[2].trim(),
          imagePath: screenshotMatch[4].trim() // 提取图片路径
        });
      }
      
      // 如果没有匹配到完整格式（包含图片路径），尝试只匹配文件名和时间
      // 先检查是否已经有匹配结果
      if (screenshots.length === 0) {
        const simpleScreenshotRegex = /-\s*\*\*([^\*]+)\*\*\s*\((\d{2}:\d{2}:\d{2})\)/g;
        let simpleMatch;
        
        while ((simpleMatch = simpleScreenshotRegex.exec(screenshotContent)) !== null) {
          // 检查这个匹配后面是否有图片链接
          const matchEnd = simpleMatch.index + simpleMatch[0].length;
          const afterMatch = screenshotContent.substring(matchEnd);
          const imageLinkMatch = afterMatch.match(/!\[([^\]]*)\]\(([^\)]+)\)/);
          
          screenshots.push({
            filename: simpleMatch[1].trim(),
            time: simpleMatch[2].trim(),
            imagePath: imageLinkMatch ? imageLinkMatch[2].trim() : '' // 如果有图片路径则提取，否则留空
          });
        }
      }
    }
    
    // 提取添加的文字
    const notes = [];
    const notesSectionMatch = content.match(/##\s*📝\s*添加的文字[\s\S]*?(?=##|$)/);
    if (notesSectionMatch) {
      const notesContent = notesSectionMatch[0];
      const noteRegex = /\*\*([^\*]+)\*\*\s*\n\n([\s\S]*?)(?=\n---|\n\*\*|$)/g;
      let noteMatch;
      
      while ((noteMatch = noteRegex.exec(notesContent)) !== null) {
        const time = noteMatch[1].trim();
        const content = noteMatch[2].trim();
        if (content && content !== '（无）') {
          notes.push({ time, content });
        }
      }
    }

    const issuesSection = extractSection(content, '⚠️\\s*遇到的问题');
    const tomorrowPlansSection = extractSection(content, '📅\\s*明日计划');
    const issues = extractBulletLines(issuesSection, '（无）');
    const tomorrowPlans = extractBulletLines(tomorrowPlansSection, '（待补充）');
    
    return {
      date,
      workStartTime,
      workEndTime,
      totalWorkHours,
      projects,
      screenshots,
      notes,
      issues,
      tomorrowPlans
    };
  } catch (error) {
    console.warn(`解析日报文件失败: ${filePath}`, error.message);
    return null;
  }
}

async function resolveDailyReportDir(baseReportDir, year, month) {
  const newDailyDir = getDailyReportDir({ reportOutputDir: baseReportDir }, year, month);

  const legacyDailyDir = path.join(
    baseReportDir,
    DIR_DAILY_REPORTS,
    `${year}${YEAR_SUFFIX}`,
    `${month}${MONTH_SUFFIX}`
  );

  if (await fs.pathExists(newDailyDir)) {
    return newDailyDir;
  }

  if (await fs.pathExists(legacyDailyDir)) {
    return legacyDailyDir;
  }

  return null;
}

async function loadParsedReportsFromDir(dailyDir) {
  if (!dailyDir) {
    return [];
  }

  const files = await fs.readdir(dailyDir);
  const mdFiles = files.filter(name => name.toLowerCase().endsWith('.md') && name.startsWith('日报_'));

  const reports = [];

  for (const name of mdFiles) {
    const fullPath = path.join(dailyDir, name);

    let dateStr = '';
    const m = name.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) {
      dateStr = m[1];
    } else {
      const stat = await fs.stat(fullPath);
      dateStr = dayjs(stat.mtime).format('YYYY-MM-DD');
    }

    const parsed = await parseDailyReport(fullPath, dateStr);
    if (parsed) {
      reports.push(parsed);
    }
  }

  reports.sort((a, b) => a.date.localeCompare(b.date));
  return reports;
}

async function parseDailyReportsInRange(startDate, endDate, baseReportDir) {
  const start = dayjs(startDate).startOf('day');
  const end = dayjs(endDate).startOf('day');

  if (!start.isValid() || !end.isValid() || start.isAfter(end)) {
    return [];
  }

  const allReports = [];
  let cursor = start.startOf('month');
  const endMonth = end.startOf('month');

  while (cursor.isBefore(endMonth) || cursor.isSame(endMonth)) {
    const year = cursor.year();
    const month = cursor.month() + 1;
    const dailyDir = await resolveDailyReportDir(baseReportDir, year, month);
    const reports = await loadParsedReportsFromDir(dailyDir);
    allReports.push(...reports);
    cursor = cursor.add(1, 'month');
  }

  const startStr = start.format('YYYY-MM-DD');
  const endStr = end.format('YYYY-MM-DD');

  return allReports.filter(report => report.date >= startStr && report.date <= endStr);
}

/**
 * 读取指定月份的所有日报文件
 * @param {number} year 年份
 * @param {number} month 月份 (1-12)
 * @param {string} baseReportDir 报告基础目录
 * @returns {Promise<Array>} 解析后的日报数据数组
 */
async function parseDailyReports(year, month, baseReportDir) {
  const dailyDir = await resolveDailyReportDir(baseReportDir, year, month);
  return loadParsedReportsFromDir(dailyDir);
}

module.exports = {
  parseDailyReport,
  parseDailyReports,
  parseDailyReportsInRange,
  resolveDailyReportDir
};
