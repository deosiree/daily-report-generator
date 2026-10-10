const path = require('path');
const dayjs = require('dayjs');
const { readConfig, writeFile, sanitizeCommitMessage } = require('../utils');
const { filterCommitsByAllowedAuthors, filterCommitsByRepo, DEFAULT_ALLOWED_AUTHORS } = require('../utils/authorFilter');
const { getDailyReportDir } = require('../utils/reportPath');
const { parseDailyReportsInRange } = require('../monthlyReport/parseDailyReports');
const gitCollector = require('../gitCollector');

/**
 * 获取基于指定日期的上一个完整自然周的时间范围
 * 
 * @param {Date} [baseDate=new Date()] - 基准日期，默认为当前时间。用于计算相对于该日期的上一个完整周（周一至周日）
 * @returns {Object} 包含上一个完整周的起始和结束日期信息
 * @returns {string} returns.startDate - 上一个周一的日期字符串，格式为 'YYYY-MM-DD'
 * @returns {string} returns.endDate - 上一个周日的日期字符串，格式为 'YYYY-MM-DD'
 * @returns {Dayjs} returns.start - 上一个周一的 Dayjs 对象
 * @returns {Dayjs} returns.end - 上一个周日的 Dayjs 对象
 */
function getLastCompleteWeekRange(baseDate = new Date()) {
  // 将基准日期标准化为当天的起始时刻，确保时间部分不影响日期计算
  const current = dayjs(baseDate).startOf('day');

  // 计算当前日期是星期几，将星期日（0）转换为7，以便统一使用1-7表示周一到周日
  const currentWeekday = current.day() === 0 ? 7 : current.day();

  // 计算当前周的周一日期
  const currentWeekMonday = current.subtract(currentWeekday - 1, 'day');

  // 向前推7天得到上一个完整周的周一
  const lastWeekMonday = currentWeekMonday.subtract(7, 'day');

  // 从上周周一向后推6天得到上周周日
  const lastWeekSunday = lastWeekMonday.add(6, 'day');

  return {
    startDate: lastWeekMonday.format('YYYY-MM-DD'),
    endDate: lastWeekSunday.format('YYYY-MM-DD'),
    start: lastWeekMonday,
    end: lastWeekSunday
  };
}

/**
 * 获取本周统计范围：本周一 ~ 基准日期当天
 * @param {Date|string} [baseDate=new Date()] 计算日期
 * @returns {Object} 包含起止日期和 Dayjs 对象的统计范围
 */
function getCurrentWeekRange(baseDate = new Date()) {
  const current = dayjs(baseDate).startOf('day');
  const currentWeekday = current.day() === 0 ? 7 : current.day();
  const currentWeekMonday = current.subtract(currentWeekday - 1, 'day');

  return {
    startDate: currentWeekMonday.format('YYYY-MM-DD'),
    endDate: current.format('YYYY-MM-DD'),
    start: currentWeekMonday,
    end: current
  };
}

/**
 * 获取周报统计范围（默认：本周一 ~ 今天）
 * @param {Date|string} [baseDate=new Date()] 计算日期
 * @returns {Object} 包含起止日期和 Dayjs 对象的周报范围
 */
function getWeeklyReportRange(baseDate = new Date()) {
  return getCurrentWeekRange(baseDate);
}

/**
 * 合并 Git 仓库提交到周报聚合结果，按 hash 去重
 * @param {Object} aggregated 日报聚合结果
 * @param {Array<Object>} gitCommitsByRepo 按仓库分组的 Git 提交
 * @returns {Object} 合并后的提交分组和仓库工作摘要
 */
function mergeGitCommitsIntoAggregated(aggregated, gitCommitsByRepo) {
  const repoMap = new Map();

  for (const repo of aggregated.commitsByRepo || []) {
    repoMap.set(repo.repository, {
      repository: repo.repository,
      commits: (repo.commits || []).map(commit => ({
        ...commit,
        message: sanitizeCommitMessage(commit.message)
      }))
    });
  }

  for (const repo of gitCommitsByRepo || []) {
    if (!repoMap.has(repo.repository)) {
      repoMap.set(repo.repository, {
        repository: repo.repository,
        commits: []
      });
    }

    const target = repoMap.get(repo.repository);
    const seenHashes = new Set(
      target.commits
        .map(commit => String(commit.hash || '').trim())
        .filter(Boolean)
    );

    for (const commit of repo.commits || []) {
      const hash = String(commit.hash || '').trim();
      if (hash && seenHashes.has(hash)) {
        continue;
      }

      target.commits.push({
        hash,
        message: sanitizeCommitMessage(commit.message),
        author: commit.author,
        date: commit.date
      });

      if (hash) {
        seenHashes.add(hash);
      }
    }
  }

  const commitsByRepo = Array.from(repoMap.values()).map(repo => ({
    ...repo,
    commits: repo.commits.sort((a, b) => {
      const dateCompare = String(a.date || '').localeCompare(String(b.date || ''));
      return dateCompare !== 0 ? dateCompare : String(a.hash || '').localeCompare(String(b.hash || ''));
    })
  }));

  const workSummaryByRepo = commitsByRepo.map(repo => ({
    repository: repo.repository,
    commitCount: repo.commits.length
  }));

  return {
    commitsByRepo,
    workSummaryByRepo
  };
}

/**
 * 聚合每日报告生成周报数据
 * 
 * @param {Array} dailyReports - 每日报告数组，每个元素包含 projects, screenshots, notes, issues, tomorrowPlans 等字段
 * @param {Object} weekRange - 周范围对象，包含 startDate 和 endDate
 * @param {Array} [allowedAuthors=DEFAULT_ALLOWED_AUTHORS] - 允许的作者列表，默认为 DEFAULT_ALLOWED_AUTHORS
 * @returns {Object} 聚合后的周报对象，包含 startDate, endDate, dailyCount, commitsByRepo, workSummaryByRepo, screenshots, notes, issues, tomorrowPlans
 */
function aggregateWeeklyReports(dailyReports, weekRange, allowedAuthors = DEFAULT_ALLOWED_AUTHORS) {
  const repoMap = new Map();
  const screenshots = [];
  const notes = [];
  const issues = [];
  const tomorrowPlans = [];

  // 遍历所有每日报告，提取并聚合各类数据
  for (const report of dailyReports) {
    // 处理项目提交记录：按仓库分组，过滤作者，并附加日期信息
    for (const project of report.projects || []) {
      const filteredCommits = filterCommitsByAllowedAuthors(project.commits || [], allowedAuthors);
      for (const commit of filteredCommits) {
        if (!repoMap.has(project.name)) {
          repoMap.set(project.name, {
            repository: project.name,
            commits: []
          });
        }
        const repo = repoMap.get(project.name);
        repo.commits.push({
          ...commit,
          message: sanitizeCommitMessage(commit.message),
          date: report.date
        });
      }
    }

    // 收集截图信息并附加日期
    for (const screenshot of report.screenshots || []) {
      screenshots.push({
        ...screenshot,
        date: report.date
      });
    }

    // 收集笔记信息并附加日期
    for (const note of report.notes || []) {
      notes.push({
        ...note,
        date: report.date
      });
    }

    // 收集问题信息并附加日期
    for (const issue of report.issues || []) {
      issues.push({
        date: report.date,
        content: issue
      });
    }

    // 收集明日计划并附加日期
    for (const plan of report.tomorrowPlans || []) {
      tomorrowPlans.push({
        date: report.date,
        content: plan
      });
    }
  }

  // 将仓库映射转换为数组，并生成各仓库的工作摘要（仓库名及提交数量）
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

/**
 * 根据提供的数据生成工作周报的 Markdown 格式字符串。
 * 
 * @param {Object} data - 包含周报各项数据的对象。
 * @param {string} [data.title] - 周报标题，若未提供则默认为“工作周报”。
 * @param {string} data.startDate - 统计开始日期。
 * @param {string} data.endDate - 统计结束日期。
 * @param {number} data.dailyCount - 日报覆盖的天数。
 * @param {Array<Object>} data.workSummaryByRepo - 按仓库汇总的工作内容列表，每个元素包含 repository 和 commitCount。
 * @param {Array<Object>} data.commitsByRepo - 按仓库分组的代码提交记录列表，每个元素包含 repository 和 commits 数组。
 * @param {Array<Object>} data.screenshots - 测试截图列表，每个元素包含 filename, time, date, imagePath。
 * @param {Array<Object>} data.notes - 手动添加的文字记录列表，每个元素包含 date, time, content。
 * @param {Array<Object>} data.issues - 遇到的问题列表，每个元素包含 date, content。
 * @param {Array<Object>} data.tomorrowPlans - 明日计划列表，每个元素包含 date, content。
 * @returns {string} 生成的完整 Markdown 字符串。
 */
function renderWeeklyReportMarkdown(data) {
  // 初始化标题、生成时间及 Markdown 头部信息（包含标题、时间范围、统计信息等）
  const title = data.title || '工作周报';
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  let markdown = `# ${title} - ${data.startDate} ~ ${data.endDate}\n\n`;
  markdown += `**生成时间**: ${now}\n\n`;
  markdown += `**统计范围**: ${data.startDate} ~ ${data.endDate}\n\n`;
  markdown += `**日报数量**: ${data.dailyCount} 天\n\n`;
  markdown += '---\n\n';

  // 构建“工作内容”部分，列出各仓库的提交次数统计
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

  // 构建“代码提交”部分，详细列出各仓库的具体提交记录（日期和消息）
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

  // 构建“测试记录”部分，展示测试截图文件名、时间及图片预览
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

  // 构建“添加的文字”部分，按时间顺序展示手动备注内容
  markdown += '## 📝 添加的文字\n\n';
  if (data.notes.length === 0) {
    markdown += '（无）\n\n';
  } else {
    for (const note of data.notes) {
      markdown += `**${note.date} ${note.time || ''}**\n\n${note.content}\n\n---\n\n`;
    }
  }

  // 构建“遇到的问题”部分，列出问题发生日期及具体内容
  markdown += '## ⚠️ 遇到的问题\n\n';
  if (data.issues.length === 0) {
    markdown += '（无）\n\n';
  } else {
    for (const issue of data.issues) {
      markdown += `- [${issue.date}] ${issue.content}\n`;
    }
    markdown += '\n';
  }

  // 构建“明日计划”部分，以复选框形式列出后续计划
  markdown += '## 📅 明日计划\n\n';
  if (data.tomorrowPlans.length === 0) {
    markdown += '（待补充）\n\n';
  } else {
    for (const plan of data.tomorrowPlans) {
      markdown += `- [ ] [${plan.date}] ${plan.content}\n`;
    }
    markdown += '\n';
  }

  // 添加底部横线及自动生成报告的脚注信息
  markdown += '---\n\n';
  markdown += `*本报告由日报自动生成工具生成于 ${now}*\n`;
  return markdown;
}

/**
 * 根据配置解析并生成周报标题
 * 
 * @param {Object} [config={}] - 配置对象
 * @param {Object} [config.reportTemplate] - 报表模板配置
 * @param {string} [config.reportTemplate.title] - 日报标题模板，默认为'工作日报'
 * @returns {string} 生成的周报标题
 */
function resolveWeeklyTitle(config = {}) {
  // 获取日报标题，若未配置则使用默认值
  const dailyTitle = config.reportTemplate?.title || '工作日报';

  // 若日报标题以"日报"结尾，则替换为"周报"；否则返回默认周报标题
  if (dailyTitle.endsWith('日报')) {
    return `${dailyTitle.slice(0, -2)}周报`;
  }
  return '工作周报';
}

/**
 * 生成指定时间范围内的周报文件
 * 
 * @param {Object} [options={}] - 配置选项对象
 * @param {Object} [options.config] - 自定义配置对象，若未提供则从默认位置读取
 * @param {Date|string} [options.baseDate] - 基准日期，用于计算完整的周范围，默认为当前日期
 * @returns {Promise<string>} 返回生成的周报文件的绝对路径
 */
async function generateWeeklyReport(options = {}) {
  // 初始化配置和基准日期，若未提供则使用默认值
  const config = options.config || await readConfig();
  const baseDate = options.baseDate || new Date();
  
  // 计算周报时间范围（本周一 ~ 今天）
  const weekRange = getWeeklyReportRange(baseDate);
  const baseReportDir = config.reportOutputDir || './reports';

  // 解析指定周范围内所有的日报数据
  const dailyReports = await parseDailyReportsInRange(
    weekRange.startDate,
    weekRange.endDate,
    baseReportDir
  );

  // 获取允许统计的作者列表，并聚合周报数据
  const allowedAuthors = config.monthlyDailySum?.allowedAuthors || DEFAULT_ALLOWED_AUTHORS;
  let aggregated = aggregateWeeklyReports(dailyReports, weekRange, allowedAuthors);

  // 从 Git 仓库补充提交记录，确保覆盖统计范围内所有提交
  console.log(`正在从 Git 仓库补充 ${weekRange.startDate} ~ ${weekRange.endDate} 的提交记录...`);
  const gitCommitsByRepo = await gitCollector.collectAllReposInRange(
    config.gitRepositories,
    weekRange.startDate,
    weekRange.endDate
  );
  const filteredGitCommits = filterCommitsByRepo(gitCommitsByRepo, allowedAuthors);
  const mergedCommits = mergeGitCommitsIntoAggregated(aggregated, filteredGitCommits);
  aggregated = {
    ...aggregated,
    ...mergedCommits
  };
  console.log(`Git 补充完成，共 ${filteredGitCommits.length} 个仓库有提交记录\n`);
  
  // 渲染周报 Markdown 内容
  const content = renderWeeklyReportMarkdown({
    ...aggregated,
    title: resolveWeeklyTitle(config)
  });

  // 构建输出路径并写入文件
  const start = dayjs(weekRange.startDate);
  const outputDir = getDailyReportDir(config, start.year(), start.month() + 1);
  const outputPath = path.join(outputDir, `周报_${weekRange.startDate}_${weekRange.endDate}.md`);
  await writeFile(outputPath, content);
  return outputPath;
}

module.exports = {
  getLastCompleteWeekRange,
  getCurrentWeekRange,
  getWeeklyReportRange,
  aggregateWeeklyReports,
  mergeGitCommitsIntoAggregated,
  renderWeeklyReportMarkdown,
  generateWeeklyReport
};
