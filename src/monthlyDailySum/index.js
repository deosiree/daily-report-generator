const path = require('path');
const dayjs = require('dayjs');
const { readConfig, ensureDir, writeFile } = require('../utils');
const { getMonthFolder, getDailySumMonthlyReportPath } = require('../utils/reportPath');
const { parseDailyReports } = require('../monthlyReport/parseDailyReports');
const { createLlmSummarizer, hasDeepSeekConfig } = require('./llmSummarizer');
const {
  DEFAULT_ALLOWED_AUTHORS,
  filterCommitsByAllowedAuthors
} = require('../utils/authorFilter');

/**
 * 格式化日报的关键字字符串
 * 
 * @param {Object} report - 日报对象
 * @param {string} [report.date] - 日期字符串，格式应为 YYYY-MM-DD
 * @param {string} [report.workStartTime] - 工作开始时间
 * @param {string} [report.workEndTime] - 工作结束时间
 * @param {number} [report.totalWorkHours] - 总工作小时数
 * @returns {string} 格式化后的关键字字符串，格式为 "YYYY/MM/DD-开始时间-结束时间-总工时"
 */
function formatDayKey(report) {
  // 将日期中的横杠替换为斜杠，并与其他字段拼接成唯一键
  return `${String(report.date || '').replace(/-/g, '/')}-${report.workStartTime || ''}-${report.workEndTime || ''}-${report.totalWorkHours || 0}`;
}

/**
 * 按天分组处理日报数据，并过滤出允许的作者提交的 commits。
 *
 * @param {Array} dailyReports - 原始日报数组，每个元素包含日期、工作时间、项目列表等信息。
 * @param {Array} [allowedAuthors=DEFAULT_ALLOWED_AUTHORS] - 允许的作者列表，默认为 DEFAULT_ALLOWED_AUTHORS。
 * @returns {Array} 处理后的日报数组，按日期升序排列，每个日报中的 projects 仅保留有有效 commits 的项目。
 */
function groupReportsByDay(dailyReports, allowedAuthors = DEFAULT_ALLOWED_AUTHORS) {
  return dailyReports
    .map(report => {
      // 处理每个日报中的项目列表：过滤 commits 并移除无有效 commit 的项目
      const projects = (report.projects || [])
        .map(project => ({
          name: project.name,
          commits: filterCommitsByAllowedAuthors(project.commits || [], allowedAuthors)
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

/**
 * 为日期对象应用默认摘要。
 * 如果已存在每日摘要或包含项目数据，则保持原样；否则使用提供的默认摘要。
 *
 * @param {Object} day - 日期对象，可能包含 dailySummary 和 projects 属性。
 * @param {string} [defaultSummary=''] - 当需要填充时使用的默认摘要文本。
 * @returns {Object} 处理后的日期对象。如果无需修改则返回原对象，否则返回带有 defaultSummary 的新对象。
 */
function applyDefaultSummary(day, defaultSummary = '') {
  // 如果未提供默认摘要或日期对象中已存在每日摘要，则直接返回原对象
  if (!defaultSummary || day.dailySummary) {
    return day;
  }

  // 如果日期对象中包含非空的项目数组，则直接返回原对象
  if (Array.isArray(day.projects) && day.projects.length > 0) {
    return day;
  }

  // 返回一个新对象，保留原有属性并添加默认摘要
  return {
    ...day,
    dailySummary: defaultSummary
  };
}

/**
 * 异步 enrich 每日摘要数据，为每一天及其包含的项目生成基于 Agent 的总结。
 *
 * @param {Array} dayGroups - 每日数据分组数组，每个元素代表一天的数据，包含 date 和 projects 等字段。
 * @param {Object} summarizer - 摘要生成器对象，需实现 summarizeDay 和 summarizeProject 方法。
 * @param {string} [defaultSummary=''] - 当无法生成有效摘要时使用的默认摘要文本。
 * @returns {Promise<Array>} 返回处理后的每日数据数组，每个元素包含更新后的 dailySummary 和项目级的 summary。
 */
async function enrichDaySummaries(dayGroups, summarizer, defaultSummary = '') {
  const result = [];

  for (const day of dayGroups) {
    // 创建当天的副本并初始化每日摘要字段
    const nextDay = {
      ...day,
      dailySummary: ''
    };
    let firstError = null;

    // 如果当天有项目，则尝试生成每日整体摘要
    if (day.projects.length > 0) {
      try {
        nextDay.dailySummary = (await summarizer.summarizeDay({ day })) || '';
      } catch (error) {
        firstError = firstError || error;
      }
    }

    // 重置项目列表，准备填充带摘要的项目数据
    nextDay.projects = [];

    // 遍历当天的每个项目，生成项目级摘要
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

    // 应用默认摘要逻辑，确保每日摘要不为空
    const dayWithDefaultSummary = applyDefaultSummary(nextDay, defaultSummary);

    // 记录处理结果日志：失败时输出错误信息，成功时输出成功状态
    if (firstError) {
      console.log(`${day.date} 基于Agent的项目总结：失败，${firstError.message}`);
    } else if (day.projects.length > 0) {
      console.log(`${day.date} 基于Agent的项目总结：成功`);
    }

    result.push(dayWithDefaultSummary);
  }

  return result;
}

/**
 * 渲染每日汇总的月度报告，生成 Markdown 格式的工时统计文档
 * @param {Array} dayGroups - 按天分组的数据数组，每个元素包含日期键、每日摘要、项目列表等信息
 * @returns {string} 生成的 Markdown 格式字符串
 */
function renderDailySumMonthlyReport(dayGroups) {
  let markdown = '# 工时统计\n\n';

  // 首次遍历：生成顶部目录列表
  dayGroups.forEach(day => {
    markdown += `${formatDayKey(day)}\n\n`;
  });

  markdown += '\n';

  // 第二次遍历：生成详细的每日内容，包括每日摘要、项目详情及提交记录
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

/**
 * 根据指定年份和月份的日报数据，生成月度汇总报告。
 * 
 * 该函数会读取指定目录下的日报文件，按天和项目分组。如果配置了摘要生成器（如 DeepSeek），
 * 则会为每天的项目生成智能摘要；否则使用默认摘要或留空。最后将渲染好的报告保存至指定路径。
 *
 * @param {Object} params - 函数参数对象
 * @param {number} [params.year] - 目标年份，默认为当前年份
 * @param {number} [params.month] - 目标月份（1-12），默认为当前月份
 * @param {Object} [params.config] - 配置对象，若未提供则从默认位置读取
 * @param {Object} [params.summarizer] - 可选的摘要生成器实例，若未提供且配置允许，则创建默认的 LLM 摘要器
 * @returns {Promise<string>} 返回生成的月度报告文件的绝对路径
 */
async function generateMonthlyReportByDailySum({ year, month, config, summarizer } = {}) {
  const now = dayjs();
  const y = year || now.year();
  const m = month || now.month() + 1;

  // 解析配置并确定日报基础目录
  const resolvedConfig = config || await readConfig();
  const baseReportDir = resolvedConfig.reportOutputDir || './reports';
  const dailyReports = await parseDailyReports(y, m, baseReportDir);

  if (dailyReports.length === 0) {
    throw new Error(`在目录中未找到任何日报: ${path.join(baseReportDir, `${y}年`, `${m}月`, '日报')}`);
  }

  // 提取作者白名单和默认摘要文本
  const allowedAuthors = resolvedConfig.monthlyDailySum?.allowedAuthors || DEFAULT_ALLOWED_AUTHORS;
  const defaultSummary = String(resolvedConfig.monthlyDailySum?.defaultSummary || '').trim();
  const groupedReports = groupReportsByDay(dailyReports, allowedAuthors);
  
  // 初始化摘要提供者并判断是否启用智能摘要功能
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

  // 根据是否启用摘要功能，对分组后的日报数据进行增强处理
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

  // 渲染报告内容并写入文件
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
