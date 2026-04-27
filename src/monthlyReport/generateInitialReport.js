/**
 * 初始月报生成模块
 * 基于聚合的项目数据生成初始月报 Markdown
 */

const dayjs = require('dayjs');
const { calculateWorkHours } = require('../utils/dateUtils');

/**
 * 生成初始月报内容
 * @param {Object} aggregatedData 聚合后的项目数据
 * @param {Array} dailyReports 原始日报数据数组（用于工时统计）
 * @param {Object} config 配置对象（可选）
 * @returns {string} 初始月报 Markdown 内容
 */
function generateInitialReport(aggregatedData, dailyReports = [], config = {}) {
  const { projects, dailySummaries } = aggregatedData;
  let markdown = '';
  
  // 生成工时统计部分（在所有项目前）
  markdown += '# 工时统计\n\n';
  
  // 收集所有日报的工时信息（按日期去重，每个日期只记录一次）
  const dailyHoursMap = new Map();
  dailyReports.forEach(report => {
    if (!dailyHoursMap.has(report.date)) {
      dailyHoursMap.set(report.date, {
        date: report.date,
        workStartTime: report.workStartTime,
        workEndTime: report.workEndTime,
        totalWorkHours: report.totalWorkHours
      });
    }
  });
  
  // 按日期排序
  const sortedDailyHours = Array.from(dailyHoursMap.values()).sort((a, b) => 
    a.date.localeCompare(b.date)
  );
  
  // 生成工时统计内容
  sortedDailyHours.forEach(dailyHour => {
    // 方案A：从日报中读取的总工作时间
    const totalWorkHoursA = dailyHour.totalWorkHours;
    
    // 方案B：根据起止时间计算总工作时间
    let totalWorkHoursB = totalWorkHoursA; // 默认值
    if (dailyHour.workStartTime && dailyHour.workEndTime) {
      try {
        const date = dayjs(dailyHour.date).toDate();
        const calculated = calculateWorkHours(
          dailyHour.workEndTime,
          {
            date: date,
            mockStartTime: dailyHour.workStartTime,
            config: config
          }
        );
        totalWorkHoursB = calculated.workHoursAll;
      } catch (error) {
        console.warn(`计算总工时失败 (${dailyHour.date}):`, error.message);
      }
    }
    
    // 校验：如果两个时间不一致，输出日志
    if (Math.abs(totalWorkHoursA - totalWorkHoursB) > 0.01) {
      const dateFormatted = dailyHour.date.replace(/-/g, '/');
      console.log(`${dateFormatted}总工时计算：方案A：${totalWorkHoursA}；方案B：${totalWorkHoursB}`);
    }
    
    // 使用方案A（从日报中读取的）
    const finalTotalWorkHours = totalWorkHoursA;
    
    // 日期格式：YYYY/MM/DD-HH:mm-HH:mm-{工时}
    const dateFormatted = dailyHour.date.replace(/-/g, '/');
    markdown += `${dateFormatted}-${dailyHour.workStartTime}-${dailyHour.workEndTime}-${finalTotalWorkHours}\n\n`;
  });
  
  markdown += '\n';
  
  // 生成项目部分
  projects.forEach(project => {
    markdown += `# ${project.name}\n\n`;
    
    project.dates.forEach(dateData => {
      // 方案A：从日报中读取的总工作时间
      const totalWorkHoursA = dateData.totalWorkHours;
      
      // 方案B：根据起止时间计算总工作时间
      let totalWorkHoursB = totalWorkHoursA; // 默认值
      if (dateData.workStartTime && dateData.workEndTime) {
        try {
          const date = dayjs(dateData.date).toDate();
          const calculated = calculateWorkHours(
            dateData.workEndTime,
            {
              date: date,
              mockStartTime: dateData.workStartTime,
              config: config
            }
          );
          totalWorkHoursB = calculated.workHoursAll;
        } catch (error) {
          console.warn(`计算总工时失败 (${dateData.date}):`, error.message);
        }
      }
      
      // 校验：如果两个时间不一致，输出日志
      if (Math.abs(totalWorkHoursA - totalWorkHoursB) > 0.01) {
        const dateFormatted = dateData.date.replace(/-/g, '/');
        console.log(`${dateFormatted}总工时计算：方案A：${totalWorkHoursA}；方案B：${totalWorkHoursB}`);
      }
      
      // 使用方案A（从日报中读取的）
      const finalTotalWorkHours = totalWorkHoursA;
      
      // 日期格式：YYYY/MM/DD-HH:mm-HH:mm-{工时}
      const dateFormatted = dateData.date.replace(/-/g, '/');
      markdown += `## ${dateFormatted}-${dateData.workStartTime}-${dateData.workEndTime}-${finalTotalWorkHours}\n\n`;
      
      // 推送部分
      markdown += '### 推送\n';
      if (dateData.commits && dateData.commits.length > 0) {
        dateData.commits.forEach(commit => {
          markdown += `- ${commit.message}\n`;
        });
      } else {
        markdown += '\n';
      }
      markdown += '\n';
      
      // 工作内容部分
      markdown += '### 工作内容\n';
      markdown += '\n\n';
    });
    
    markdown += '\n';
  });
  
  // 生成日报总结部分
  markdown += '# 日报总结\n\n';
  
  dailySummaries.forEach(summary => {
    // 日期格式：YYYY/MM/DD-HH:mm-HH:mm-{工时}
    const dateFormatted = summary.date.replace(/-/g, '/');
    markdown += `## ${dateFormatted}-${summary.workStartTime || ''}-${summary.workEndTime || ''}-${summary.totalWorkHours || 0}\n\n`;
    
    // 截图记录
    markdown += '### 截图记录\n';
    if (summary.screenshots && summary.screenshots.length > 0) {
      summary.screenshots.forEach(screenshot => {
        markdown += `- **${screenshot.filename}** (${screenshot.time})\n`;
        // 如果有图片路径，添加图片链接
        if (screenshot.imagePath) {
          markdown += `  ![测试截图](${screenshot.imagePath})\n`;
        }
      });
    } else {
      markdown += '（无）\n';
    }
    markdown += '\n';
    
    // 添加的文字
    markdown += '### 添加的文字\n';
    if (summary.notes && summary.notes.length > 0) {
      summary.notes.forEach(note => {
        markdown += `**${note.time}**\n\n${note.content}\n\n---\n\n`;
      });
    } else {
      markdown += '（无）\n';
    }
    markdown += '\n';
  });
  
  return markdown;
}

module.exports = {
  generateInitialReport
};
