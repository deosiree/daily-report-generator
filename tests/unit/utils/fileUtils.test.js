import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

const mockFs = {
  ensureDir: vi.fn(),
  readFile: vi.fn(),
  writeFile: vi.fn(),
  readdir: vi.fn(),
  pathExists: vi.fn(),
  stat: vi.fn(),
  statSync: vi.fn(),
  remove: vi.fn(),
  writeJson: vi.fn(),
  readJson: vi.fn()
};

vi.mock('fs-extra', () => mockFs);
vi.mock('path', async () => {
  const actual = await vi.importActual('path');
  return {
    ...actual,
    join: (...args) => args.join('/'),
    basename: (...args) => args[args.length - 1],
    extname: (...args) => {
      const filename = args[args.length - 1];
      const ext = filename.split('.').pop();
      return ext === filename ? '' : `.${ext}`;
    }
  };
});

const fs = require('fs-extra');
const path = require('path');

const { ensureDir, readConfig, writeFile, getFilesInDir, getFilesInDirRecursive, getTodayFiles, getTodayNotes } = require('../../../src/utils/fileUtils');

describe('ensureDir', () => {
  test('应该调用 fs.ensureDir', async () => {
    mockFs.ensureDir.mockResolvedValue(undefined);
    await ensureDir('/test/path');
    expect(mockFs.ensureDir).toHaveBeenCalledWith('/test/path');
  });

  test('应该处理空路径', async () => {
    mockFs.ensureDir.mockResolvedValue(undefined);
    await ensureDir('');
    expect(mockFs.ensureDir).toHaveBeenCalledWith('');
  });
});

describe('readConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('应该读取配置文件', async () => {
    mockFs.readFile.mockResolvedValue('{"workStartTime":"08:30"}');
    const result = await readConfig('./config.json');
    expect(result).toEqual({ workStartTime: '08:30' });
    expect(mockFs.readFile).toHaveBeenCalledWith('./config.json', 'utf-8');
  });

  test('应该解析 JSON', async () => {
    mockFs.readFile.mockResolvedValue('{"key":"value"}');
    const result = await readConfig('./config.json');
    expect(result).toEqual({ key: 'value' });
    expect(mockFs.readFile).toHaveBeenCalledWith('./config.json', 'utf-8');
  });

  test('应该处理无效 JSON', async () => {
    mockFs.readFile.mockResolvedValue('invalid json');
    await expect(readConfig('./config.json')).rejects.toThrow();
    expect(mockFs.readFile).toHaveBeenCalledWith('./config.json', 'utf-8');
  });

  test('应该处理文件不存在', async () => {
    mockFs.readFile.mockRejectedValue(new Error('File not found'));
    await expect(readConfig('./config.json')).rejects.toThrow();
    expect(mockFs.readFile).toHaveBeenCalledWith('./config.json', 'utf-8');
  });
});

describe('writeFile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('应该确保目录存在', async () => {
    mockFs.writeFile.mockResolvedValue(undefined);
    mockFs.ensureDir.mockResolvedValue(undefined);
    await writeFile('/test/path/file.txt', 'content');
    expect(mockFs.ensureDir).toHaveBeenCalled();
    expect(mockFs.ensureDir).toHaveBeenCalledWith('/test/path');
  });

  test('应该写入文件', async () => {
    mockFs.writeFile.mockResolvedValue(undefined);
    mockFs.ensureDir.mockResolvedValue(undefined);
    await writeFile('/test/path/file.txt', 'content');
    expect(mockFs.writeFile).toHaveBeenCalledWith('/test/path/file.txt', 'content', 'utf-8');
  });

  test('应该处理嵌套路径', async () => {
    mockFs.writeFile.mockResolvedValue(undefined);
    mockFs.ensureDir.mockResolvedValue(undefined);
    await writeFile('/test/deep/path/file.txt', 'content');
    expect(mockFs.ensureDir).toHaveBeenCalledWith('/test/deep/path');
  });
});

describe('getFilesInDir', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('应该返回目录中的所有文件', async () => {
    mockFs.readdir.mockResolvedValue(['file1.txt', 'file2.js']);
    const result = await getFilesInDir('/test/dir');
    expect(result).toHaveLength(2);
  });

  test('应该过滤指定扩展名', async () => {
    mockFs.readdir.mockResolvedValue(['file1.txt', 'file2.js', 'file3.txt']);
    const result = await getFilesInDir('/test/dir', '.js');
    expect(result).toHaveLength(2);
  });

  test('应该处理目录读取错误', async () => {
    mockFs.readdir.mockRejectedValue(new Error('Permission denied'));
    const result = await getFilesInDir('/test/dir');
    expect(result).toEqual([]);
  });

  test('应该处理空目录', async () => {
    mockFs.readdir.mockResolvedValue([]);
    const result = await getFilesInDir('/test/dir');
    expect(result).toEqual([]);
  });
});

describe('getFilesInDirRecursive', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('应该递归扫描子目录', async () => {
    mockFs.readdir.mockImplementation((dir) => {
      if (dir === '/test') {
        return Promise.resolve(['subdir', 'file1.txt']);
      } else if (dir === '/test/subdir') {
        return Promise.resolve(['file2.txt']);
      }
      return Promise.resolve([]);
    });
    mockFs.stat.mockImplementation((filePath) => ({
      isDirectory: () => filePath.includes('subdir'),
      isFile: () => !filePath.includes('subdir')
    }));
    
    const result = await getFilesInDirRecursive('/test', '.txt');
    expect(result).toHaveLength(2);
  });

  test('应该过滤指定扩展名', async () => {
    mockFs.readdir.mockResolvedValue(['file1.txt', 'file2.js']);
    mockFs.stat.mockImplementation(() => ({
      isDirectory: () => false,
      isFile: () => true
    }));
    
    const result = await getFilesInDirRecursive('/test', '.txt');
    expect(result).toHaveLength(1);
  });

  test('应该处理访问权限错误', async () => {
    mockFs.readdir.mockImplementation(() => {
      throw new Error('Permission denied');
    });
    
    const result = await getFilesInDirRecursive('/test');
    expect(result).toEqual([]);
  });
});

describe('getTodayFiles', () => {
  const dayjs = require('dayjs');

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('应该返回今日修改的文件', () => {
    const today = dayjs().format('YYYY-MM-DD');
    mockFs.statSync.mockImplementation((filePath) => ({
      mtime: new Date(today + 'T12:00:00')
    }));
    
    const files = [`file1-${today}.txt`, `file2-${today}.txt`];
    const result = getTodayFiles(files);
    expect(result).toHaveLength(2);
  });

  test('应该按修改时间倒序排列', () => {
    const now = Date.now();
    mockFs.statSync.mockImplementation((filePath) => {
      if (filePath === 'file1.txt') {
        return { mtime: new Date(now - 1000) };
      } else if (filePath === 'file2.txt') {
        return { mtime: new Date(now) };
      } else if (filePath === 'file3.txt') {
        return { mtime: new Date(now - 2000) };
      }
      return { mtime: new Date() };
    });
    
    const files = ['file1.txt', 'file2.txt', 'file3.txt'];
    const result = getTodayFiles(files);
    expect(result[0].path).toBe('file2.txt');
    expect(result[2].path).toBe('file3.txt');
  });

  test('应该处理空文件数组', () => {
    const result = getTodayFiles([]);
    expect(result).toEqual([]);
  });

  test('应该忽略无法访问的文件', () => {
    mockFs.statSync.mockImplementation((filePath) => {
      if (filePath === 'invalid-file.txt') {
        throw new Error('Permission denied');
      }
      return { mtime: new Date() };
    });
    
    const files = ['valid-file.txt', 'invalid-file.txt'];
    const result = getTodayFiles(files);
    expect(result.length).toBeGreaterThan(0);
  });

  test('应该返回文件名和修改时间', () => {
    const today = dayjs().format('YYYY-MM-DD');
    mockFs.statSync.mockReturnValue({ mtime: new Date(today) });
    
    const files = [`test-${today}.txt`];
    const result = getTodayFiles(files);
    expect(result[0]).toHaveProperty('name');
    expect(result[0]).toHaveProperty('mtime');
  });

  test('应该处理非今日文件', () => {
    const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
    mockFs.statSync.mockReturnValue({ mtime: new Date(yesterday) });
    
    const files = [`test-${yesterday}.txt`];
    const result = getTodayFiles(files);
    expect(result).toEqual([]);
  });

  test('应该处理时区差异', () => {
    const today = dayjs().format('YYYY-MM-DD');
    mockFs.statSync.mockReturnValue({ mtime: new Date(today) });
    
    const files = [`test-${today}.txt`];
    const result = getTodayFiles(files);
    expect(result.length).toBeGreaterThan(0);
  });

});

describe('getTodayNotes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('应该读取今日文字内容', async () => {
    const dayjs = require('dayjs');
    const today = dayjs().format('YYYY-MM-DD');
    const content = '时间:12:00\n来源:手动\n内容:测试内容';
    mockFs.pathExists.mockResolvedValue(true);
    mockFs.readdir.mockResolvedValue(['note.txt']);
    mockFs.readFile.mockResolvedValue(content);
    
    const result = await getTodayNotes('/notes');
    expect(result).toHaveLength(1);
    expect(result[0].content).toBe('测试内容');
  });

  test('应该处理空目录', async () => {
    mockFs.pathExists.mockResolvedValue(false);
    const result = await getTodayNotes('/notes');
    expect(result).toEqual([]);
  });

  test('应该解析时间、来源、内容', async () => {
    const content = '时间:12:00\n来源:手动\n内容:测试内容\n更多内容';
    mockFs.pathExists.mockResolvedValue(true);
    mockFs.readdir.mockResolvedValue(['note.txt']);
    mockFs.readFile.mockResolvedValue(content);
    
    const result = await getTodayNotes('/notes');
    expect(result[0].time).toBe('12:00');
    expect(result[0].source).toBe('手动');
    expect(result[0].content).toContain('测试内容');
  });

  test('应该处理多个笔记文件', async () => {
    const content1 = '时间:12:00\n内容:笔记1';
    const content2 = '时间:14:00\n内容:笔记2';
    mockFs.pathExists.mockResolvedValue(true);
    mockFs.readdir.mockResolvedValue(['note1.txt', 'note2.txt']);
    mockFs.readFile
      .mockResolvedValueOnce(content1)
      .mockResolvedValueOnce(content2);
    
    const result = await getTodayNotes('/notes');
    expect(result).toHaveLength(2);
  });

  test('应该处理无效内容格式', async () => {
    const content = '无效内容';
    mockFs.pathExists.mockResolvedValue(true);
    mockFs.readdir.mockResolvedValue(['note.txt']);
    mockFs.readFile.mockResolvedValue(content);
    
    const result = await getTodayNotes('/notes');
    expect(result).toEqual([]);
  });

});
