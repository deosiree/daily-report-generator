const path = require('path');

const {
  formatDate,
  formatDateTime,
  writeFile,
  calculateWorkHours,
  applyFuzzyTimePlus1
} = require('./utils');
const { getDailyReportDir } = require('./utils/reportPath');

/**
 * 日报生成器
 */
class ReportGenerator {
  constructor(config) {
    this.config = config;
  }

  /**
   * 生成日报内容
   */
  generateReport(data) {
    const {
      workStartTime,
      workEndTime,
      commitsByRepo,
      screenshots,
      notes = [],
      issues = [],
      tomorrowPlans = [],
      targetDate,
      reportDate,
      generatedAt
    } = data;

    const baseDate = targetDate || new Date();
    const today = reportDate || formatDate(baseDate, 'YYYY-MM-DD');
    const now = generatedAt || formatDateTime(baseDate);

    // 使用模糊时间处理展示/计算用的下班时间（与加班申请表一致）
    const fuzzyMinutes = this.config.fuzzyTime ?? 5;
    const displayEndTime = applyFuzzyTimePlus1(workEndTime, fuzzyMinutes);

    // 计算上班时间和加班时间（支持周末/法定节假日整天加班）
    // 注意：新函数内部会处理模糊时间，但这里已经处理过了，所以传入处理后的时间并禁用模糊时间
    const options = {
      date: baseDate,
      config: this.config,
      applyFuzzyTime: false  // 已经手动处理过模糊时间
    };
    // 只有在明确提供了 workStartTime 时才使用它，否则根据日期类型自动确定
    if (workStartTime) {
      options.mockStartTime = workStartTime;
    }
    const result = calculateWorkHours(displayEndTime, options);
    const { morningHours, afternoonHours, workHours, overtimeHours, workHoursAll, workStartTime: actualWorkStartTime } = result;

    let markdown = `# ${this.config.reportTemplate.title} - ${today}\n\n`;
    markdown += `**生成时间**: ${now}\n\n`;
    markdown += `**时间区间**: ${actualWorkStartTime} ~ ${displayEndTime}\n\n`;
    markdown += `**上午时间**: ${morningHours}小时\n\n`;
    markdown += `**下午时间**: ${afternoonHours}小时\n\n`;
    markdown += `**加班时间**: ${overtimeHours}小时\n\n`;
    markdown += `**正常工作时间**: ${workHours}小时（上午时间 + 下午时间）\n\n`;
    markdown += `**总工作时间**: ${workHoursAll}小时（正常工作时间 + 加班时间）\n\n`;
    markdown += '---\n\n';

    // 工作内容
    markdown += '## 📋 工作内容\n\n';
    if (commitsByRepo && commitsByRepo.length > 0) {
      markdown += '今日主要完成了以下工作：\n\n';
      for (const repo of commitsByRepo) {
        if (repo.commits.length > 0) {
          markdown += `- **${repo.repository}**: ${repo.commits.length} 次提交\n`;
        }
      }
      markdown += '\n';
    } else {
      markdown += '（待补充）\n\n';
    }

    // 代码提交
    markdown += '## 💻 代码提交\n\n';
    if (commitsByRepo && commitsByRepo.length > 0) {
      // 使用 GitCollector 的格式化方法
      const gitCollector = require('./gitCollector');
      markdown += gitCollector.formatCommitsToMarkdown(commitsByRepo);
    } else {
      markdown += '**今日无代码提交**\n\n';
    }

    // 测试记录
    markdown += '## 🧪 测试记录\n\n';
    if (screenshots && screenshots.length > 0) {
      const ScreenshotManager = require('./screenshot');
      const screenshotManager = new ScreenshotManager(this.config.screenshotDir);
      markdown += screenshotManager.formatScreenshotsToMarkdown(screenshots);
    } else {
      markdown += '**今日无测试截图**\n\n';
    }

    // 添加的文字
    markdown += '## 📝 添加的文字\n\n';
    if (notes && notes.length > 0) {
      for (const note of notes) {
        const time = note.time || formatDateTime();
        const source = note.source ? `（来源：${note.source}）` : '';
        markdown += `**${time} ${source}**\n\n${note.content}\n\n---\n\n`;
      }
    } else {
      markdown += '（无）\n\n';
    }

    // 遇到的问题
    markdown += '## ⚠️ 遇到的问题\n\n';
    if (issues && issues.length > 0) {
      for (const issue of issues) {
        markdown += `- ${issue}\n`;
      }
    } else {
      markdown += '（无）\n';
    }
    markdown += '\n';

    // 明日计划
    markdown += '## 📅 明日计划\n\n';
    if (tomorrowPlans && tomorrowPlans.length > 0) {
      for (const plan of tomorrowPlans) {
        markdown += `- [ ] ${plan}\n`;
      }
    } else {
      markdown += '（待补充）\n';
    }
    markdown += '\n';

    markdown += '---\n\n';
    markdown += `*本报告由日报自动生成工具生成于 ${now}*\n`;

    return markdown;
  }

  /**
   * 保存日报到文件
   * @param {string} content - 日报内容
   * @param {string|null} filename - 文件名（可选）
   * @param {Date} targetDate - 目标日期（用于生成文件名和目录路径）
   */
  async saveReport(content, filename = null, targetDate = null) {
    const baseDate = targetDate || new Date();
    
    if (!filename) {
      const today = formatDate(baseDate);
      filename = `日报_${today}.md`;
    }

    // 路径规则：reports\[当前年份]年\[当前月份]月\日报\日报_YYYY-MM-DD.md（复用公共路径工具）
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth() + 1;
    const baseDir = getDailyReportDir(this.config, year, month);

    const filePath = path.join(baseDir, filename);
    await writeFile(filePath, content, 'utf-8');

    console.log(`日报已保存: ${filePath}`);
    return filePath;
  }
}

module.exports = ReportGenerator;















