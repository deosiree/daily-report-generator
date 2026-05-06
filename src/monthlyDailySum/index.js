const path = require('path');
const dayjs = require('dayjs');
const { readConfig, ensureDir, writeFile } = require('../utils');
const { getMonthFolder, getDailySumMonthlyReportPath } = require('../utils/reportPath');
const { parseDailyReports } = require('../monthlyReport/parseDailyReports');
const { createLlmSummarizer, hasDeepSeekConfig } = require('./llmSummarizer');

const DEFAULT_ALLOWED_AUTHORS = ['惠岩', 'Deosiree', 'deosiree'];

function formatDayKey(report) {
  return `${String(report.date || '').replace(/-/g, '/')}-${report.workStartTime || ''}-${report.workEndTime || ''}-${report.totalWorkHours || 0}`;
}

function normalizeAllowedAuthors(allowedAuthors = []) {
  return new Set(
    allowedAuthors
      .map(author => String(author || '').trim().toLowerCase())
      .filter(Boolean)
  );
}

function groupReportsByDay(dailyReports, allowedAuthors = DEFAULT_ALLOWED_AUTHORS) {
  const allowedAuthorSet = normalizeAllowedAuthors(allowedAuthors);

  return dailyReports
    .map(report => {
      const projects = (report.projects || [])
        .map(project => ({
          name: project.name,
          commits: (project.commits || []).filter(commit => {
            const author = String(commit.author || '').trim().toLowerCase();
            return author && allowedAuthorSet.has(author);
          })
        }))
        .filter(project => project.commits.length > 0);

      return {
        date: report.date,
        workStartTime: report.workStartTime,
        workEndTime: report.workEndTime,
        totalWorkHours: report.totalWorkHours,
        notes: report.notes || [],
        screenshots: report.screenshots || [],
        issues: report.issues || [],
        tomorrowPlans: report.tomorrowPlans || [],
        projects
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

function applyDefaultSummary(day, defaultSummary = '') {
  if (!defaultSummary || day.dailySummary) {
    return day;
  }

  if (Array.isArray(day.projects) && day.projects.length > 0) {
    return day;
  }

  return {
    ...day,
    dailySummary: defaultSummary
  };
}

async function enrichDaySummaries(dayGroups, summarizer, defaultSummary = '') {
  const result = [];

  for (const day of dayGroups) {
    const nextDay = {
      ...day,
      dailySummary: ''
    };
    let firstError = null;

    if (day.projects.length > 0) {
      try {
        nextDay.dailySummary = (await summarizer.summarizeDay({ day })) || '';
      } catch (error) {
        firstError = firstError || error;
      }
    }

    nextDay.projects = [];

    for (const project of day.projects) {
      const nextProject = {
        ...project,
        summary: ''
      };

      try {
        nextProject.summary = (await summarizer.summarizeProject({
          day: nextDay,
          project,
          projectName: project.name
        })) || '';
      } catch (error) {
        firstError = firstError || error;
      }

      nextDay.projects.push(nextProject);
    }

    const dayWithDefaultSummary = applyDefaultSummary(nextDay, defaultSummary);

    if (firstError) {
      console.log(`${day.date} 基于Agent的项目总结：失败，${firstError.message}`);
    } else if (day.projects.length > 0) {
      console.log(`${day.date} 基于Agent的项目总结：成功`);
    }

    result.push(dayWithDefaultSummary);
  }

  return result;
}

function renderDailySumMonthlyReport(dayGroups) {
  let markdown = '# 工时统计\n\n';

  dayGroups.forEach(day => {
    markdown += `${formatDayKey(day)}\n\n`;
  });

  markdown += '\n';

  dayGroups.forEach(day => {
    markdown += `# ${formatDayKey(day)}\n\n`;

    if (day.dailySummary) {
      markdown += `${day.dailySummary}\n\n`;
    }

    day.projects.forEach(project => {
      markdown += `## ${project.name}\n\n`;

      if (project.summary) {
        markdown += `${project.summary}\n\n`;
      }

      project.commits.forEach(commit => {
        markdown += `- ${commit.message}\n`;
      });
      markdown += '\n';
    });
  });

  return markdown;
}

async function generateMonthlyReportByDailySum({ year, month, config, summarizer } = {}) {
  const now = dayjs();
  const y = year || now.year();
  const m = month || now.month() + 1;

  const resolvedConfig = config || await readConfig();
  const baseReportDir = resolvedConfig.reportOutputDir || './reports';
  const dailyReports = await parseDailyReports(y, m, baseReportDir);

  if (dailyReports.length === 0) {
    throw new Error(`在目录中未找到任何日报: ${path.join(baseReportDir, `${y}年`, `${m}月`, '日报')}`);
  }

  const allowedAuthors = resolvedConfig.monthlyDailySum?.allowedAuthors || DEFAULT_ALLOWED_AUTHORS;
  const defaultSummary = String(resolvedConfig.monthlyDailySum?.defaultSummary || '').trim();
  const groupedReports = groupReportsByDay(dailyReports, allowedAuthors);
  const summaryProvider = summarizer || createLlmSummarizer();
  const shouldSummarize = Boolean(
    summarizer ||
    (typeof summaryProvider?.summarizeDay === 'function' &&
      typeof summaryProvider?.summarizeProject === 'function' &&
      hasDeepSeekConfig())
  );

  if (shouldSummarize) {
    console.log('检测到 DeepSeek 配置，开始生成 DailySum 月报摘要');
  } else {
    console.log('未检测到 DeepSeek 配置，跳过 Agent 摘要生成');
  }

  const enrichedGroups = shouldSummarize
    ? await enrichDaySummaries(groupedReports, summaryProvider, defaultSummary)
    : groupedReports.map(day => ({
      ...day,
        dailySummary: (day.projects.length === 0 && defaultSummary) ? defaultSummary : '',
        projects: day.projects.map(project => ({
          ...project,
          summary: ''
        }))
      }));

  const content = renderDailySumMonthlyReport(enrichedGroups);
  const monthlyDir = getMonthFolder(resolvedConfig, y, m);
  const outputPath = getDailySumMonthlyReportPath(resolvedConfig, y, m);

  await ensureDir(monthlyDir);
  await writeFile(outputPath, content);
  return outputPath;
}

module.exports = {
  DEFAULT_ALLOWED_AUTHORS,
  formatDayKey,
  groupReportsByDay,
  applyDefaultSummary,
  enrichDaySummaries,
  renderDailySumMonthlyReport,
  generateMonthlyReportByDailySum
};
