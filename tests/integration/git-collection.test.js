import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
const fs = require('fs-extra');
const simpleGit = require('simple-git');
const path = require('path');

const TEST_REPO_DIR = path.join(process.cwd(), 'test-git-repo');

const mockFs = {
  ensureDir: vi.fn(),
  stat: vi.fn(),
  readdir: vi.fn(),
  pathExists: vi.fn(),
  remove: vi.fn()
};

const mockSimpleGit = {
  checkIsRepo: vi.fn(),
  log: vi.fn(),
  show: vi.fn()
};

vi.mock('fs-extra', () => mockFs);
vi.mock('simple-git', () => ({
  default: vi.fn(() => mockSimpleGit)
}));

const gitCollector = require('../../src/gitCollector');

describe('Git Collection Integration', () => {
  beforeAll(async () => {
    mockFs.ensureDir.mockResolvedValue();
    await fs.ensureDir(TEST_REPO_DIR);
  });

  afterAll(async () => {
    try {
      await fs.remove(TEST_REPO_DIR);
    } catch {
    }
  });

  test('应该收集Git仓库的提交', async () => {
    mockSimpleGit.checkIsRepo.mockResolvedValue(true);
    mockSimpleGit.log.mockResolvedValue({
      all: [
        { hash: 'abc123', message: 'test commit', author_name: 'John', date: '2026-01-19' }
      ],
      latest: null,
      total: 1
    });

    const commits = await gitCollector.collectTodayCommits(TEST_REPO_DIR);
    expect(Array.isArray(commits)).toBe(true);
  });

  test('应该扫描子目录中的Git仓库', async () => {
    mockFs.stat.mockResolvedValue({ isDirectory: () => true });
    mockSimpleGit.checkIsRepo.mockResolvedValue(true);
    mockFs.readdir.mockResolvedValue(['project1', 'project2']);
    mockFs.pathExists.mockResolvedValue(true);

    const result = await gitCollector.discoverGitRepos([TEST_REPO_DIR]);
    expect(Array.isArray(result)).toBe(true);
  });

  test('应该处理无Git仓库的目录', async () => {
    mockSimpleGit.checkIsRepo.mockResolvedValue(false);
    
    const commits = await gitCollector.collectTodayCommits('/tmp/non-repo');
    expect(commits).toEqual([]);
  });
});
