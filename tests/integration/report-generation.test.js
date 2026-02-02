import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
const fs = require('fs-extra');
const path = require('path');
const ReportGenerator = require('../../src/reportGenerator');

const TEST_DIR = path.join(process.cwd(), 'test-reports');

beforeAll(async () => {
  await fs.ensureDir(TEST_DIR);
});

afterAll(async () => {
  try {
    await fs.remove(TEST_DIR);
  } catch {
  }
});

describe('Report Generation Integration', () => {
  const config = {
    reportTemplate: {
      title: '工作日报'
    },
    workStartTime: '08:30',
    workEndTime: '17:30',
    screenshotDir: TEST_DIR,
    reportOutputDir: TEST_DIR
  };

  test('应该生成完整的日报文件', async () => {
    const generator = new ReportGenerator(config);
    const commitsByRepo = [
      {
        repository: 'test-project',
        path: '/test/project',
        commits: [
          { hash: 'abc123', message: 'test commit', author: 'John', date: '2026-01-19' }
        ]
      }
    ];
    const screenshots = [
      { path: path.join(TEST_DIR, 'screenshot1.png'), name: 'screenshot1.png', mtime: new Date() }
    ];

    const content = generator.generateReport({
      workStartTime: '08:30',
      workEndTime: '17:30',
      commitsByRepo,
      screenshots
    });

    expect(content).toBeDefined();
    expect(content).toContain('工作日报');
    expect(content).toContain('test commit');
  });

  test('应该包含所有必要的章节', () => {
    const generator = new ReportGenerator(config);
    const content = generator.generateReport({
      workStartTime: '08:30',
      workEndTime: '17:30',
      commitsByRepo: [],
      screenshots: []
    });
    expect(content).toContain('工作日报');
    expect(content).toContain('工作内容');
    expect(content).toContain('代码提交');
    expect(content).toContain('测试记录');
    expect(content).toContain('遇到的问题');
    expect(content).toContain('明日计划');
  });

  test('应该处理空数据', () => {
    const generator = new ReportGenerator(config);
    const content = generator.generateReport({
      workStartTime: '08:30',
      workEndTime: '17:30',
      commitsByRepo: [],
      screenshots: []
    });
    expect(content).toContain('今日无代码提交');
    expect(content).toContain('今日无测试截图');
  });

  test('应该使用正确的文件名格式', async () => {
    const generator = new ReportGenerator(config);
    const today = new Date().toISOString().split('T')[0];
    
    vi.spyOn(generator, 'generateReport').mockReturnValue('test content');
    vi.spyOn(fs, 'writeFile').mockResolvedValue();
    vi.spyOn(fs, 'ensureDir').mockResolvedValue();

    const reportPath = await generator.saveReport('test content');
    
    expect(reportPath).toBeDefined();
    expect(reportPath).toContain(`日报_${today}.md`);
  });
});
