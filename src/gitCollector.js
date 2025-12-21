const simpleGit = require('simple-git');
const path = require('path');
const { formatDate } = require('./utils');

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
      const tomorrow = formatDate(new Date(Date.now() + 24 * 60 * 60 * 1000));

      // 获取今日的提交记录
      const log = await git.log({
        since: today,
        until: tomorrow,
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
   * 收集所有仓库的提交记录
   */
  async collectAllRepos(repoPaths) {
    const allCommits = [];

    for (const repoPath of repoPaths) {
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

