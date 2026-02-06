/**
 * 日报解析模块
 * 解析指定月份的所有日报文件，提取结构化数据
 */

const path = require('path');
const fs = require('fs-extra');
const dayjs = require('dayjs');
const { YEAR_SUFFIX, MONTH_SUFFIX, DIR_DAILY_REPORTS } = require('../constants');
const { getDailyReportDir } = require('../utils/reportPath');

/**
 * 解析单个日报文件
 * @param {string} filePath 日报文件路径
 * @param {string} date 日期字符串 (YYYY-MM-DD)
 * @returns {Object|null} 解析后的日报数据，失败返回 null
 */
async function parseDailyReport(filePath, date) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    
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
      
      // 提取提交信息：- **hash** - message
      const commits = [];
      const commitRegex = /-\s*\*\*([^\*]+)\*\*\s*-\s*([^\n]+)/g;
      let commitMatch;
      
      while ((commitMatch = commitRegex.exec(projectContent)) !== null) {
        const message = commitMatch[2].trim();
        commits.push({ message });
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
    
    return {
      date,
      workStartTime,
      workEndTime,
      totalWorkHours,
      projects,
      screenshots,
      notes
    };
  } catch (error) {
    console.warn(`解析日报文件失败: ${filePath}`, error.message);
    return null;
  }
}

/**
 * 读取指定月份的所有日报文件
 * @param {number} year 年份
 * @param {number} month 月份 (1-12)
 * @param {string} baseReportDir 报告基础目录
 * @returns {Promise<Array>} 解析后的日报数据数组
 */
async function parseDailyReports(year, month, baseReportDir) {
  // 新结构优先：reports/[YYYY]年/[M]月/日报（通过公共路径工具与常量构建）
  const newDailyDir = getDailyReportDir({ reportOutputDir: baseReportDir }, year, month);

  // 兼容旧结构：reports/日报/[YYYY]年/[M]月（同样使用常量管理片段）
  const legacyDailyDir = path.join(
    baseReportDir,
    DIR_DAILY_REPORTS,
    `${year}${YEAR_SUFFIX}`,
    `${month}${MONTH_SUFFIX}`
  );

  let dailyDir = null;
  if (await fs.pathExists(newDailyDir)) {
    dailyDir = newDailyDir;
  } else if (await fs.pathExists(legacyDailyDir)) {
    dailyDir = legacyDailyDir;
  } else {
    return [];
  }
  
  const files = await fs.readdir(dailyDir);
  const mdFiles = files.filter(name => name.toLowerCase().endsWith('.md') && name.startsWith('日报_'));
  
  const reports = [];
  
  for (const name of mdFiles) {
    const fullPath = path.join(dailyDir, name);
    
    // 从文件名中解析日期：日报_YYYY-MM-DD.md
    let dateStr = '';
    const m = name.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) {
      dateStr = m[1];
    } else {
      // 兜底：按文件修改时间
      const stat = await fs.stat(fullPath);
      dateStr = dayjs(stat.mtime).format('YYYY-MM-DD');
    }
    
    const parsed = await parseDailyReport(fullPath, dateStr);
    if (parsed) {
      reports.push(parsed);
    }
  }
  
  // 按日期排序
  reports.sort((a, b) => a.date.localeCompare(b.date));
  
  return reports;
}

module.exports = {
  parseDailyReports
};
