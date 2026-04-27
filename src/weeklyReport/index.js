const path = require('path');
const dayjs = require('dayjs');
const { readConfig, writeFile } = require('../utils');
const { getDailyReportDir } = require('../utils/reportPath');
const { parseDailyReportsInRange } = require('../monthlyReport/parseDailyReports');

function getLastCompleteWeekRange(baseDate = new Date()) {
  const current = dayjs(baseDate).startOf('day');
  const currentWeekday = current.day() === 0 ? 7 : current.day();
  const currentWeekMonday = current.subtract(currentWeekday - 1, 'day');
  const lastWeekMonday = currentWeekMonday.subtract(7, 'day');
  const lastWeekSunday = lastWeekMonday.add(6, 'day');

  return {
    startDate: lastWeekMonday.format('YYYY-MM-DD'),
    endDate: lastWeekSunday.format('YYYY-MM-DD'),
    start: lastWeekMonday,
    end: lastWeekSunday
  };
}

function aggregateWeeklyReports(dailyReports, weekRange) {
  const repoMap = new Map();
  const screenshots = [];
  const notes = [];
  const issues = [];
  const tomorrowPlans = [];

  for (const report of dailyReports) {
    for (const project of report.projects || []) {
      if (!repoMap.has(project.name)) {
        repoMap.set(project.name, {
          repository: project.name,
          commits: []
        });
      }

      const repo = repoMap.get(project.name);
      for (const commit of project.commits || []) {
        repo.commits.push({
          ...commit,
          date: report.date
        });
      }
    }

    for (const screenshot of report.screenshots || []) {
      screenshots.push({
        ...screenshot,
        date: report.date
      });
    }

    for (const note of report.notes || []) {
      notes.push({
        ...note,
        date: report.date
      });
    }

    for (const issue of report.issues || []) {
      issues.push({
        date: report.date,
        content: issue
      });
    }

    for (const plan of report.tomorrowPlans || []) {
      tomorrowPlans.push({
        date: report.date,
        content: plan
      });
    }
  }

  const commitsByRepo = Array.from(repoMap.values());
  const workSummaryByRepo = commitsByRepo.map(repo => ({
    repository: repo.repository,
    commitCount: repo.commits.length
  }));

  return {
    startDate: weekRange.startDate,
    endDate: weekRange.endDate,
    dailyCount: dailyReports.length,
    commitsByRepo,
    workSummaryByRepo,
    screenshots,
    notes,
    issues,
    tomorrowPlans
  };
}

function renderWeeklyReportMarkdown(data) {
  const title = data.title || '工作周报';
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  let markdown = `# ${title} - ${data.startDate} ~ ${data.endDate}\n\n`;
  markdown += `**生成时间**: ${now}\n\n`;
  markdown += `**统计范围**: ${data.startDate} ~ ${data.endDate}\n\n`;
  markdown += `**日报数量**: ${data.dailyCount} 天\n\n`;
  markdown += '---\n\n';

  markdown += '## 📋 工作内容\n\n';
  if (data.workSummaryByRepo.length === 0) {
    markdown += '（待补充）\n\n';
  } else {
    markdown += '本周主要完成了以下工作：\n\n';
    for (const repo of data.workSummaryByRepo) {
      markdown += `- **${repo.repository}**: ${repo.commitCount} 次提交\n`;
    }
    markdown += '\n';
  }

  markdown += '## 💻 代码提交\n\n';
  if (data.commitsByRepo.length === 0) {
    markdown += '**本周无代码提交**\n\n';
  } else {
    markdown += '### 代码提交记录\n\n';
    for (const repo of data.commitsByRepo) {
      markdown += `#### 📁 ${repo.repository}\n\n`;
      for (const commit of repo.commits) {
        markdown += `- **${commit.date}** - ${commit.message}\n`;
      }
      markdown += '\n';
    }
  }

  markdown += '## 🧪 测试记录\n\n';
  if (data.screenshots.length === 0) {
    markdown += '**本周无测试截图**\n\n';
  } else {
    for (const screenshot of data.screenshots) {
      markdown += `- **${screenshot.filename}** (${screenshot.time || ''}) - ${screenshot.date}\n\n`;
      if (screenshot.imagePath) {
        markdown += `![测试截图](${screenshot.imagePath})\n\n`;
      }
    }
  }

  markdown += '## 📝 添加的文字\n\n';
  if (data.notes.length === 0) {
    markdown += '（无）\n\n';
  } else {
    for (const note of data.notes) {
      markdown += `**${note.date} ${note.time || ''}**\n\n${note.content}\n\n---\n\n`;
    }
  }

  markdown += '## ⚠️ 遇到的问题\n\n';
  if (data.issues.length === 0) {
    markdown += '（无）\n\n';
  } else {
    for (const issue of data.issues) {
      markdown += `- [${issue.date}] ${issue.content}\n`;
    }
    markdown += '\n';
  }

  markdown += '## 📅 明日计划\n\n';
  if (data.tomorrowPlans.length === 0) {
    markdown += '（待补充）\n\n';
  } else {
    for (const plan of data.tomorrowPlans) {
      markdown += `- [ ] [${plan.date}] ${plan.content}\n`;
    }
    markdown += '\n';
  }

  markdown += '---\n\n';
  markdown += `*本报告由日报自动生成工具生成于 ${now}*\n`;
  return markdown;
}

function resolveWeeklyTitle(config = {}) {
  const dailyTitle = config.reportTemplate?.title || '工作日报';
  if (dailyTitle.endsWith('日报')) {
    return `${dailyTitle.slice(0, -2)}周报`;
  }
  return '工作周报';
}

async function generateWeeklyReport(options = {}) {
  const config = options.config || await readConfig();
  const baseDate = options.baseDate || new Date();
  const weekRange = getLastCompleteWeekRange(baseDate);
  const baseReportDir = config.reportOutputDir || './reports';

  const dailyReports = await parseDailyReportsInRange(
    weekRange.startDate,
    weekRange.endDate,
    baseReportDir
  );

  const aggregated = aggregateWeeklyReports(dailyReports, weekRange);
  const content = renderWeeklyReportMarkdown({
    ...aggregated,
    title: resolveWeeklyTitle(config)
  });

  const start = dayjs(weekRange.startDate);
  const outputDir = getDailyReportDir(config, start.year(), start.month() + 1);
  const outputPath = path.join(outputDir, `周报_${weekRange.startDate}_${weekRange.endDate}.md`);
  await writeFile(outputPath, content);
  return outputPath;
}

module.exports = {
  getLastCompleteWeekRange,
  aggregateWeeklyReports,
  renderWeeklyReportMarkdown,
  generateWeeklyReport
};
