/**
 * Git 提交作者白名单：与 DailySum 月报一致（trim + 小写比较；无作者则不保留）
 */

const DEFAULT_ALLOWED_AUTHORS = ['惠岩', 'Deosiree', 'deosiree'];

/**
 * 标准化允许的作者列表，将其转换为去重后的小写字符串集合。
 * 
 * @param {Array} allowedAuthors - 原始的作者列表数组，默认为空数组。
 * @returns {Set} 包含处理后作者名称的 Set 对象，所有名称均为小写、去除首尾空格且非空。
 */
function normalizeAllowedAuthors(allowedAuthors = []) {
  // 将作者名称转换为小写、去除空格并过滤掉空值，最后存入 Set 以去重
  return new Set(
    allowedAuthors
      .map(author => String(author || '').trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * 根据允许的作者列表过滤提交记录。
 *
 * @param {Array} commits - 提交记录数组，默认为空数组。
 * @param {Array|string} allowedAuthors - 允许的作者列表或配置，默认为 DEFAULT_ALLOWED_AUTHORS。
 * @returns {Array} 过滤后的提交记录数组，仅包含作者在被允许列表中的提交。
 */
function filterCommitsByAllowedAuthors(commits = [], allowedAuthors = DEFAULT_ALLOWED_AUTHORS) {
  // 将允许的作者列表标准化为集合，以提高查找效率
  const allowedAuthorSet = normalizeAllowedAuthors(allowedAuthors);
  return commits.filter(commit => {
    // 提取作者姓名并进行标准化处理（转为小写、去除首尾空格）
    const author = String(commit.author || '').trim().toLowerCase();
    // 仅保留作者存在且在允许集合中的提交
    return author && allowedAuthorSet.has(author);
  });
}

/**
 * 按仓库过滤提交，并移除已无提交的仓库条目（供日报生成）
 * @param {Array<{ repository?: string, path?: string, commits?: Array }>} commitsByRepo
 * @param {string[]} allowedAuthors
 */
function filterCommitsByRepo(commitsByRepo = [], allowedAuthors = DEFAULT_ALLOWED_AUTHORS) {
  return commitsByRepo
    .map(repo => ({
      ...repo,
      commits: filterCommitsByAllowedAuthors(repo.commits || [], allowedAuthors)
    }))
    .filter(repo => (repo.commits || []).length > 0);
}

/**
 * 对已解析的日报列表按作者过滤各项目 commits，并去掉无提交的项目（供初始月报、汇总月报等）
 */
function filterParsedDailyReportsByAllowedAuthors(dailyReports = [], allowedAuthors = DEFAULT_ALLOWED_AUTHORS) {
  return dailyReports.map(report => ({
    ...report,
    projects: (report.projects || [])
      .map(project => ({
        ...project,
        commits: filterCommitsByAllowedAuthors(project.commits || [], allowedAuthors)
      }))
      .filter(project => (project.commits || []).length > 0)
  }));
}

module.exports = {
  DEFAULT_ALLOWED_AUTHORS,
  normalizeAllowedAuthors,
  filterCommitsByAllowedAuthors,
  filterCommitsByRepo,
  filterParsedDailyReportsByAllowedAuthors
};
