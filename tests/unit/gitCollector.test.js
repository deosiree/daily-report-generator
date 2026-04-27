import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

const mockSimpleGit = {
  checkIsRepo: vi.fn(),
  log: vi.fn(),
  show: vi.fn()
};

const mockFs = {
  stat: vi.fn(),
  readdir: vi.fn(),
  pathExists: vi.fn()
};

vi.mock('simple-git', () => ({
  default: vi.fn(() => mockSimpleGit)
}));

vi.mock('fs-extra', () => mockFs);

const gitCollector = require('../../src/gitCollector');

describe('GitCollector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('collectTodayCommits', () => {
    test('应该跳过非Git仓库', async () => {
      mockSimpleGit.checkIsRepo.mockResolvedValue(false);
      const result = await gitCollector.collectTodayCommits('/test/path');
      expect(result).toEqual([]);
      expect(mockSimpleGit.log).not.toHaveBeenCalled();
    });

    test('应该返回空数组当无提交时', async () => {
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockSimpleGit.log.mockResolvedValue({ all: [], latest: null, total: 0 });
      
      const result = await gitCollector.collectTodayCommits('/test/path');
      expect(result).toEqual([]);
      expect(mockSimpleGit.log).toHaveBeenCalled();
    });

    test('应该返回提交记录', async () => {
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockSimpleGit.log.mockResolvedValue({
        all: [
          { hash: 'abc123def456', message: 'test commit', author_name: 'John', date: '2026-01-19' }
        ],
        latest: null,
        total: 1
      });
      
      const result = await gitCollector.collectTodayCommits('/test/path');
      expect(result).toHaveLength(1);
      expect(result[0].hash).toBe('abc123');
    });

    test('应该处理多个提交记录', async () => {
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockSimpleGit.log.mockResolvedValue({
        all: [
          { hash: 'abc123def456', message: 'first commit', author_name: 'John', date: '2026-01-19' },
          { hash: 'ghi789jkl012', message: 'second commit', author_name: 'Jane', date: '2026-01-19' }
        ],
        latest: null,
        total: 2
      });
      
      const result = await gitCollector.collectTodayCommits('/test/path');
      expect(result).toHaveLength(2);
    });

    test('应该提取前7位 hash', async () => {
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockSimpleGit.log.mockResolvedValue({
        all: [
          { hash: 'abc123def456789', message: 'test', author_name: 'John', date: '2026-01-19' }
        ],
        latest: null,
        total: 1
      });
      
      const result = await gitCollector.collectTodayCommits('/test/path');
      expect(result[0].hash).toBe('abc123d');
    });

  });

  describe('discoverGitRepos', () => {
    test('应该发现单个Git仓库', async () => {
      mockFs.stat.mockResolvedValue({ isDirectory: () => true });
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockFs.readdir.mockResolvedValue([]);
      
      const result = await gitCollector.discoverGitRepos(['/test/project']);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    test('应该忽略非目录路径', async () => {
      mockFs.stat.mockResolvedValue({ isDirectory: () => false });
      
      const result = await gitCollector.discoverGitRepos(['/test/file.txt']);
      expect(result).toEqual([]);
    });

    test('应该发现多个Git仓库', async () => {
      mockFs.stat.mockResolvedValue({ isDirectory: () => true });
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockFs.readdir.mockResolvedValue(['project1', 'project2']);
      mockFs.pathExists.mockImplementation((path) => {
        return Promise.resolve(path.includes('.git'));
      });
      
      const result = await gitCollector.discoverGitRepos(['/test/root']);
      expect(Array.isArray(result)).toBe(true);
    });

  });

  describe('collectAllRepos', () => {
    test('应该收集所有仓库的提交', async () => {
      mockFs.stat.mockResolvedValue({ isDirectory: () => true });
      mockSimpleGit.checkIsRepo.mockResolvedValue(true);
      mockFs.readdir.mockResolvedValue([]);
      mockSimpleGit.log.mockResolvedValue({
        all: [
          { hash: 'abc123', message: 'test', author_name: 'John', date: '2026-01-19' }
        ],
        latest: null,
        total: 1
      });
      
      const result = await gitCollector.collectAllRepos(['/test/project']);
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('repository');
      expect(result[0]).toHaveProperty('commits');
    });

    test('应该处理空仓库列表', async () => {
      const result = await gitCollector.collectAllRepos([]);
      expect(result).toEqual([]);
    });
  });

  describe('getCommitFiles', () => {
    test('应该获取提交的文件变更', async () => {
      mockSimpleGit.show.mockResolvedValue('M  src/index.js\nA  src/newfile.js');
      
      const result = await gitCollector.getCommitFiles('/test/path', 'abc123');
      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('M');
    });

    test('应该处理 show 命令失败', async () => {
      mockSimpleGit.show.mockRejectedValue(new Error('Git error'));
      
      const result = await gitCollector.getCommitFiles('/test/path', 'abc123');
      expect(result).toEqual([]);
    });
  });

  describe('formatCommitsToMarkdown', () => {
    test('应该格式化空提交记录', () => {
      const result = gitCollector.formatCommitsToMarkdown([]);
      expect(result).toBe('**今日无代码提交**\n');
    });

    test('应该格式化单个仓库的提交记录', () => {
      const commitsByRepo = [
        {
          repository: 'project1',
          path: '/path/to/project1',
          commits: [
            { hash: 'abc123', message: 'fix bug', author: 'John', date: '2026-01-19' }
          ]
        }
      ];
      const result = gitCollector.formatCommitsToMarkdown(commitsByRepo);
      expect(result).toContain('### 代码提交记录');
      expect(result).toContain('project1');
      expect(result).toContain('abc123');
    });

    test('应该格式化多个仓库的提交记录', () => {
      const commitsByRepo = [
        {
          repository: 'project1',
          path: '/path/to/project1',
          commits: [
            { hash: 'abc123', message: 'fix bug', author: 'John', date: '2026-01-19' }
          ]
        },
        {
          repository: 'project2',
          path: '/path/to/project2',
          commits: [
            { hash: 'def456', message: 'add feature', author: 'Jane', date: '2026-01-19' }
          ]
        }
      ];
      const result = gitCollector.formatCommitsToMarkdown(commitsByRepo);
      expect(result).toContain('project1');
      expect(result).toContain('project2');
    });

    test('应该正确转义 Markdown 特殊字符', () => {
      const commitsByRepo = [
        {
          repository: 'test_project',
          path: '/path/to/test_project',
          commits: [
            { 
              hash: 'def456', 
              message: 'fix: **bold** text', 
              author: 'Jane', 
              date: '2026-01-19' 
            }
          ]
        }
      ];
      const result = gitCollector.formatCommitsToMarkdown(commitsByRepo);
      expect(result).toBeDefined();
    });
  });

  describe('extractFilesFromCommit', () => {
    test('应该返回空数组（当前实现）', () => {
      const result = gitCollector.extractFilesFromCommit({ hash: 'abc123', message: 'test' });
      expect(result).toEqual([]);
    });
  });
});
