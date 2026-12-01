const simpleGit = require('simple-git');
const fs = require('fs-extra');
const path = require('path');
const dayjs = require('dayjs');
const { formatDate } = require('./utils');
const { sanitizeCommitMessage } = require('./utils/textUtils');
const { HOURS_PER_DAY, MILLIS_PER_HOUR, DIR_GIT } = require('./constants');

/**
 * Git提交记录收集器
 */
class GitCollector {
  constructor() {
    this.skipDirNames = new Set([
      DIR_GIT,
      'node_modules',
      'dist',
      'build',
      'coverage',
      'reports',
      'screenshots',
      'html'
    ]);
    this.maxDiscoveryDepth = 4;
  }

  /**
   * 收集指定仓库今日的提交记录
   */
  async collectTodayCommits(repoPath, targetDate = new Date()) {
    try {
      const git = simpleGit(repoPath);
      
      // 检查是否是Git仓库
      const isRepo = await git.checkIsRepo();
      if (!isRepo) {
        console.log(`跳过非Git仓库: ${repoPath}`);
        return [];
      }

      const today = formatDate(targetDate);
      const tomorrow = formatDate(new Date(new Date(targetDate).getTime() + HOURS_PER_DAY * MILLIS_PER_HOUR));

      // 获取今日的提交记录
      // 注意：simple-git 需要使用 '--since' / '--until' 形式，否则会生成类似
      // "since=2025-12-22" 这样的参数，导致 Git 报错 ambiguous argument
      const log = await git.log({
        '--since': `${today} 00:00`,
        '--until': `${tomorrow} 00:00`,
        '--stat': null
      });
    
      return log.all.map(commit => ({
        hash: commit.hash.substring(0, 7),
        message: sanitizeCommitMessage(commit.message),
        author: commit.author_name,
        date: commit.date,
        files: this.extractFilesFromCommit(commit)
      }));
    } catch (error) {
      console.error(`收集Git提交失败 (${repoPath}):`, error.message);
      return [];
    }
  }

  /**
   * 从提交信息中提取文件列表
   */
  extractFilesFromCommit(commit) {
    // simple-git 的 log 可能不包含文件列表，需要单独获取
    return [];
  }

  /**
   * 在给定路径下发现所有 Git 仓库
   * 支持两种配置方式：
   * 1）直接配置某个项目路径（该路径本身是 Git 仓库）
   * 2）配置一个根目录（会自动扫描其子目录中的 Git 仓库）
   */
  async discoverGitRepos(paths = []) {
    const repoSet = new Set();

    const scanDirectory = async (dirPath, depth = 0) => {
      let stat;
      try {
        stat = await fs.stat(dirPath);
      } catch {
        return;
      }

      if (!stat.isDirectory()) {
        return;
      }

      if (depth > this.maxDiscoveryDepth) {
        return;
      }

      const gitDirPath = path.join(dirPath, DIR_GIT);
      const hasGitDir = await fs.pathExists(gitDirPath).catch(() => false);

      if (hasGitDir) {
        repoSet.add(dirPath);
        return;
      }

      try {
        const git = simpleGit(dirPath);
        const isRepo = await git.checkIsRepo();
        if (isRepo) {
          repoSet.add(dirPath);
          return;
        }
      } catch {
        // 忽略 simple-git 无法识别的目录
      }

      let entries = [];
      try {
        entries = await fs.readdir(dirPath);
      } catch {
        return;
      }

      for (const entry of entries) {
        if (this.skipDirNames.has(entry)) {
          continue;
        }

        const entryPath = path.join(dirPath, entry);

        try {
          const entryStat = await fs.stat(entryPath);
          if (!entryStat.isDirectory()) {
            continue;
          }

          const childGitDir = path.join(entryPath, DIR_GIT);
          const hasChildGitDir = await fs.pathExists(childGitDir);
          if (hasChildGitDir) {
            repoSet.add(entryPath);
            continue;
          }

          await scanDirectory(entryPath, depth + 1);
        } catch {
          // 忽略无法访问的子目录
        }
      }
    };

    for (const rawPath of paths) {
      if (!rawPath) continue;

      const basePath = path.resolve(rawPath);

      await scanDirectory(basePath);
    }

    return Array.from(repoSet);
  }

  /**
   * 日报和周报只读取名单中的仓库根目录，不走递归发现。
   */
  async selectConfiguredRepos(repoPaths) {
    if (!Array.isArray(repoPaths)) return [];

    const repos = [];
    const seen = new Set();

    for (const configuredPath of repoPaths) {
      if (typeof configuredPath !== 'string' || !configuredPath.trim()) {
        console.warn('跳过无效的 Git 仓库路径:', configuredPath);
        continue;
      }

      const repoPath = path.resolve(configuredPath);
      try {
        const canonicalPath = await fs.realpath(repoPath);
        if (seen.has(canonicalPath)) continue;
        seen.add(canonicalPath);

        // 检查当前目录的 .git 标记（目录或文件），避免从普通子目录查找上级仓库。
        await fs.access(path.join(repoPath, DIR_GIT));
        const prefix = await simpleGit(repoPath).revparse(['--show-prefix']);
        if (prefix === '') {
          repos.push(repoPath);
        } else {
          console.warn(`跳过非 Git 仓库根目录: ${repoPath}`);
        }
      } catch (error) {
        console.warn(`跳过无效或无法访问的 Git 仓库根目录 (${repoPath}): ${error.message}`);
      }
    }

    return repos;
  }

  /**
   * 收集指定仓库在时间范围内的提交记录
   * @param {string} repoPath Git 仓库路径
   * @param {Date|string} startDate 起始日期
   * @param {Date|string} endDate 结束日期
   * @returns {Promise<Array<Object>>} 仓库提交记录
   */
  async collectCommitsInRange(repoPath, startDate, endDate) {
    try {
      const git = simpleGit(repoPath);
      const isRepo = await git.checkIsRepo();
      if (!isRepo) {
        return [];
      }

      const start = formatDate(startDate);
      const until = dayjs(endDate).add(1, 'day').format('YYYY-MM-DD');

      const log = await git.log({
        '--since': `${start} 00:00`,
        '--until': `${until} 00:00`,
        '--stat': null
      });

      return log.all.map(commit => ({
        hash: commit.hash.substring(0, 7),
        message: sanitizeCommitMessage(commit.message),
        author: commit.author_name,
        date: dayjs(commit.date).format('YYYY-MM-DD'),
        files: this.extractFilesFromCommit(commit)
      }));
    } catch (error) {
      console.error(`收集Git提交失败 (${repoPath}):`, error.message);
      return [];
    }
  }

  /**
   * 收集所有仓库在时间范围内的提交记录
   * @param {Array<string>} repoPaths 仓库路径列表
   * @param {Date|string} startDate 起始日期
   * @param {Date|string} endDate 结束日期
   * @returns {Promise<Array<Object>>} 按仓库分组的提交记录
   */
  async collectAllReposInRange(repoPaths, startDate, endDate) {
    const allCommits = [];
    const configuredRepos = await this.selectConfiguredRepos(repoPaths);

    for (const repoPath of configuredRepos) {
      const commits = await this.collectCommitsInRange(repoPath, startDate, endDate);

      if (commits.length > 0) {
        allCommits.push({
          repository: path.basename(repoPath),
          path: repoPath,
          commits
        });
      }
    }

    return allCommits;
  }

  /**
   * 收集名单内仓库在目标日期的提交记录。
   */
  async collectAllRepos(repoPaths, targetDate = new Date()) {
    const allCommits = [];

    const configuredRepos = await this.selectConfiguredRepos(repoPaths);

    for (const repoPath of configuredRepos) {
      const commits = await this.collectTodayCommits(repoPath, targetDate);
      
      if (commits.length > 0) {
        allCommits.push({
          repository: path.basename(repoPath),
          path: repoPath,
          commits
        });
      }
    }

    return allCommits;
  }

  /**
   * 获取提交的详细文件变更
   */
  async getCommitFiles(repoPath, commitHash) {
    try {
      const git = simpleGit(repoPath);
      const diff = await git.show([commitHash, '--name-status', '--pretty=format:']);
      
      const files = diff.split('\n')
        .filter(line => line.trim())
        .map(line => {
          const parts = line.split('\t');
          return {
            status: parts[0],
            file: parts[1] || ''
          };
        })
        .filter(file => file.file);

      return files;
    } catch (error) {
      console.error(`获取提交文件失败:`, error.message);
      return [];
    }
  }

  /**
   * 格式化提交记录为Markdown
   */
  formatCommitsToMarkdown(commitsByRepo) {
    if (commitsByRepo.length === 0) {
      return '**今日无代码提交**\n';
    }

    let markdown = '### 代码提交记录\n\n';

    for (const repo of commitsByRepo) {
      markdown += `#### 📁 ${repo.repository}\n\n`;
      markdown += `**路径**: \`${repo.path}\`\n\n`;

      if (repo.commits.length === 0) {
        markdown += '今日无提交\n\n';
        continue;
      }

      for (const commit of repo.commits) {
        markdown += `- **${commit.hash}** - ${commit.message}\n`;
        markdown += `  - 作者: ${commit.author}\n`;
        markdown += `  - 时间: ${commit.date}\n`;
        
        if (commit.files && commit.files.length > 0) {
          markdown += `  - 变更文件: ${commit.files.length} 个\n`;
        }
        markdown += '\n';
      }
    }

    return markdown;
  }
}

module.exports = new GitCollector();















