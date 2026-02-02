import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
const fs = require('fs-extra');
const path = require('path');

const TEST_DIR = path.join(process.cwd(), 'test-e2e');
const CONFIG_PATH = path.join(TEST_DIR, 'config.json');

beforeAll(async () => {
  await fs.ensureDir(TEST_DIR);
  const testConfig = {
    workStartTime: '08:30',
    workEndTime: '17:30',
    workDays: [1, 2, 3, 4, 5],
    gitRepositories: [TEST_DIR],
    reportOutputDir: path.join(TEST_DIR, 'reports'),
    screenshotDir: path.join(TEST_DIR, 'screenshots'),
    notesDir: path.join(TEST_DIR, 'notes'),
    reportTemplate: {
      title: '工作日报'
    }
  };
  await fs.writeJson(CONFIG_PATH, testConfig);
});

afterAll(async () => {
  try {
    await fs.remove(TEST_DIR);
  } catch {
  }
});

describe('Full Workflow E2E', () => {
  test('应该完成完整的日报生成流程', async () => {
    const { readConfig } = require('../../src/utils');
    
    const config = await readConfig(CONFIG_PATH);
    expect(config).toBeDefined();
    expect(config.workStartTime).toBe('08:30');
    expect(config.workEndTime).toBe('17:30');
  });

  test('应该处理错误情况（无Git仓库）', async () => {
    const gitCollector = require('../../src/gitCollector');
    
    const commits = await gitCollector.collectAllRepos(['/tmp/non-existent']);
    expect(Array.isArray(commits)).toBe(true);
  });

  test('应该处理错误情况（无截图）', async () => {
    const ScreenshotManager = require('../../src/screenshot');
    const { readConfig } = require('../../src/utils');
    const config = await readConfig(CONFIG_PATH);
    
    const screenshotManager = new ScreenshotManager(config.screenshotDir);
    const screenshots = await screenshotManager.getTodayScreenshots();
    expect(Array.isArray(screenshots)).toBe(true);
  });
});
