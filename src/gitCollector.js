const simpleGit = require('simple-git');
const fs = require('fs-extra');
const path = require('path');
const { formatDate } = require('./utils');
const { HOURS_PER_DAY, MILLIS_PER_MINUTE, MILLIS_PER_HOUR, DIR_GIT } = require('./constants');

/**
 * Git提交记录收集器
 */
class GitCollector {
  /**
   * 收集指定仓库今日的提交记录
   */
  async collectTodayCommits(repoPath) {
    try {
      const git = simpleGit(repoPath);
      
      // 检查是否是Git仓库
      const isRepo = await git.checkIsRepo();
      if (!isRepo) {
        console.log(`跳过非Git仓库: ${repoPath}`);
        return [];
      }

      const today = formatDate();
      const yesterday = formatDate(new Date(Date.now() - HOURS_PER_DAY * MILLIS_PER_HOUR));
      const tomorrow = formatDate(new Date(Date.now() + HOURS_PER_DAY * MILLIS_PER_HOUR));

      // 获取今日的提交记录
      // 注意：simple-git 需要使用 '--since' / '--until' 形式，否则会生成类似
      // "since=2025-12-22" 这样的参数，导致 Git 报错 ambiguous argument
      const log = await git.log({
        '--since': today+" 00:00",
        '--until': tomorrow+" 00:00",
        '--stat': null
      });
    
      return log.all.map(commit => ({
        hash: commit.hash.substring(0, 7),
        message: commit.message,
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

    for (const rawPath of paths) {
      if (!rawPath) continue;

      const basePath = path.resolve(rawPath);

      try {
        const stat = await fs.stat(basePath);
        if (!stat.isDirectory()) {
          continue;
        }

        // 情况一：当前目录本身是 Git 仓库
        const git = simpleGit(basePath);
        const isRepo = await git.checkIsRepo();
        if (isRepo) {
          repoSet.add(basePath);
        }

        // 情况二：扫描子目录，查找包含 .git 的目录（视为 Git 仓库）
        const entries = await fs.readdir(basePath);
        for (const entry of entries) {
          const entryPath = path.join(basePath, entry);
          try {
            const entryStat = await fs.stat(entryPath);
            if (!entryStat.isDirectory()) continue;

            const gitDir = path.join(entryPath, DIR_GIT);
            const hasGitDir = await fs.pathExists(gitDir);
            if (hasGitDir) {
              repoSet.add(entryPath);
            }
          } catch {
            // 忽略无法访问的子目录
          }
        }
      } catch {
        // 忽略不存在或无法访问的路径
      }
    }

    return Array.from(repoSet);
  }

  /**
   * 收集所有仓库的提交记录（支持根目录自动扫描 Git 仓库）
   */
  async collectAllRepos(repoPaths) {
    const allCommits = [];

    // 根据配置路径自动发现所有实际 Git 仓库
    const discoveredRepos = await this.discoverGitRepos(repoPaths || []);

    for (const repoPath of discoveredRepos) {
      const commits = await this.collectTodayCommits(repoPath);
      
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















