import { describe, test, expect, vi, beforeAll, afterAll } from 'vitest';
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const fs = require('fs-extra');
const gitCollector = require('../../src/gitCollector');
const { readConfig } = require('../../src/utils');

describe('静态 Git 仓库名单', () => {
  const reportDate = new Date(2026, 3, 27, 12);
  let workspace;
  let listedRepo;
  let unlistedRepo;
  let nestedDirectory;

  beforeAll(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'report-git-repos-'));
    listedRepo = path.join(workspace, 'listed-project');
    unlistedRepo = path.join(workspace, 'unlisted-checkout');
    nestedDirectory = path.join(listedRepo, 'docs');

    execFileSync('git', ['init', '--quiet', listedRepo]);
    execFileSync('git', [
      '-C', listedRepo, '-c', 'user.name=Report Test', '-c', 'user.email=report@example.test',
      '-c', 'commit.gpgsign=false', 'commit', '--quiet', '--allow-empty', '-m', 'fixture commit'
    ], {
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: reportDate.toISOString(),
        GIT_COMMITTER_DATE: reportDate.toISOString()
      }
    });
    execFileSync('git', ['clone', '--quiet', listedRepo, unlistedRepo]);
    await fs.ensureDir(nestedDirectory);
  });

  afterAll(async () => {
    await fs.remove(workspace);
  });

  test.each([
    ['日报', 'collectTodayCommits', (paths) => gitCollector.collectAllRepos(paths, reportDate)],
    ['周报', 'collectCommitsInRange', (paths) => gitCollector.collectAllReposInRange(paths, reportDate, reportDate)]
  ])('%s只读取名单内的仓库根目录', async (_, collectMethod, collect) => {
    const missingRepo = path.join(workspace, 'missing-repo');
    const readCommits = vi.spyOn(gitCollector, collectMethod);
    const readDirectory = vi.spyOn(fs, 'readdir');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(await collect([])).toEqual([]);
    expect(readCommits).not.toHaveBeenCalled();

    const result = await collect([workspace, nestedDirectory, missingRepo, listedRepo, `${listedRepo}${path.sep}`]);

    expect(readCommits.mock.calls.map(([repoPath]) => repoPath)).toEqual([listedRepo]);
    expect(readDirectory).not.toHaveBeenCalled();
    expect(result.map(({ path: repoPath }) => repoPath)).toEqual([listedRepo]);
    expect(result[0].commits.map(({ message }) => message)).toEqual(['fixture commit']);
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      expect.stringContaining(workspace),
      expect.stringContaining(nestedDirectory),
      expect.stringContaining(missingRepo)
    ]);
  });

  test('递归发现仍可独立调用', async () => {
    expect(await gitCollector.discoverGitRepos([workspace])).toEqual(
      expect.arrayContaining([listedRepo, unlistedRepo])
    );
  });

  test('接受使用 .git 文件的 worktree 根目录', async () => {
    const worktree = path.join(workspace, 'worktree');
    execFileSync('git', ['-C', listedRepo, 'worktree', 'add', '--quiet', '--detach', worktree]);

    const result = await gitCollector.collectAllRepos([worktree], reportDate);

    expect(result.map(({ path: repoPath }) => repoPath)).toEqual([worktree]);
  });

  test('本地名单覆盖配置中的路径，空名单也不合并旧值', async () => {
    const configPath = path.join(workspace, 'config.json');
    const localConfigPath = path.join(workspace, 'config.local.json');
    await fs.writeJson(configPath, { workStartTime: '08:30', gitRepositories: [unlistedRepo] });
    expect((await readConfig(configPath)).gitRepositories).toEqual([unlistedRepo]);

    await fs.writeJson(localConfigPath, { gitRepositories: [listedRepo] });
    expect(await readConfig(configPath)).toEqual({ workStartTime: '08:30', gitRepositories: [listedRepo] });

    await fs.writeJson(localConfigPath, { gitRepositories: [] });
    expect((await readConfig(configPath)).gitRepositories).toEqual([]);
  });
});
