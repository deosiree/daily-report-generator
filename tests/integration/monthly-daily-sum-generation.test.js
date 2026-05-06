import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
const fs = require('fs-extra');
const os = require('os');
const path = require('path');

const { generateMonthlyReportByDailySum } = require('../../src/monthlyDailySum');

function createDailyReportContent({
  date,
  start = '08:30',
  end = '20:31',
  totalHours = 10,
  projects = [],
  screenshots = [],
  notes = []
}) {
  let markdown = `# 工作日报 - ${date}\n\n`;
  markdown += `**时间区间**: ${start} ~ ${end}\n\n`;
  markdown += `**总工作时间**: ${totalHours}小时\n\n`;
  markdown += '## 💻 代码提交\n\n### 代码提交记录\n\n';

  projects.forEach(project => {
    markdown += `#### 📁 ${project.name}\n\n`;
    markdown += `**路径**: \`/repo/${project.name}\`\n\n`;
    project.commits.forEach(commit => {
      markdown += `- **${commit.hash}** - ${commit.message}\n`;
      markdown += `  - 作者: ${commit.author}\n`;
      markdown += `  - 时间: ${date} 10:00:00\n\n`;
    });
  });

  markdown += '## 🧪 测试记录\n\n';
  if (screenshots.length === 0) {
    markdown += '**今日无测试截图**\n\n';
  } else {
    screenshots.forEach(item => {
      markdown += `- **${item.filename}** (${item.time})\n\n![测试截图](${item.imagePath})\n\n`;
    });
  }

  markdown += '## 📝 添加的文字\n\n';
  if (notes.length === 0) {
    markdown += '（无）\n\n';
  } else {
    notes.forEach(note => {
      markdown += `**${date} ${note.time}**\n\n${note.content}\n\n---\n\n`;
    });
  }

  markdown += '## ⚠️ 遇到的问题\n\n（无）\n\n';
  markdown += '## 📅 明日计划\n\n（待补充）\n';
  return markdown;
}

describe('Monthly Daily Sum Report Integration', () => {
  let tempDir;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'monthly-daily-sum-'));
  });

  afterEach(async () => {
    await fs.remove(tempDir);
  });

  test('应该生成按日归纳的月报并写入摘要', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const dailyDir = path.join(tempDir, '2026年', '4月', '日报');
    await fs.ensureDir(dailyDir);
    try {
      await fs.writeFile(path.join(dailyDir, '日报_2026-04-01.md'), createDailyReportContent({
        date: '2026-04-01',
        projects: [
          {
            name: 'microfb',
            commits: [
              { hash: 'abc1234', message: 'feat: login', author: '惠岩' },
              { hash: 'def5678', message: 'chore: ignored', author: '叶倩' }
            ]
          },
          {
            name: 'apex_dev',
            commits: [{ hash: 'ghi9012', message: 'fix: ui', author: 'Deosiree' }]
          }
        ],
        notes: [{ time: '19:00:00', content: '完成登录链路联调。' }]
      }), 'utf-8');

      const outputPath = await generateMonthlyReportByDailySum({
        year: 2026,
        month: 4,
        config: {
          reportOutputDir: tempDir,
          monthlyDailySum: {
            allowedAuthors: ['惠岩', 'Deosiree', 'deosiree']
          }
        },
        summarizer: {
          summarizeDay: async () => '当日联调和修复顺利推进。',
          summarizeProject: async ({ projectName }) => `${projectName} 项目已完成归纳。`
        }
      });

      const content = await fs.readFile(outputPath, 'utf-8');

      expect(outputPath).toContain(path.join('2026年', '4月', 'DailySum月报.md'));
      expect(content).toContain('# 工时统计');
      expect(content).toContain('# 2026/04/01-08:30-20:31-10');
      expect(content).toContain('当日联调和修复顺利推进。');
      expect(content).toContain('## microfb');
      expect(content).toContain('microfb 项目已完成归纳。');
      expect(content).toContain('- feat: login');
      expect(content).not.toContain('chore: ignored');
      expect(content).not.toContain('当日总结：');
      expect(content).not.toContain('总结：');

      const dayLogs = logSpy.mock.calls
        .map(call => call[0])
        .filter(message => String(message).includes('2026-04-01 基于Agent的项目总结：'));
      expect(dayLogs).toEqual(['2026-04-01 基于Agent的项目总结：成功']);
    } finally {
      logSpy.mockRestore();
    }
  });

  test('LLM 失败时应该继续生成并保留 commit 列表', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const dailyDir = path.join(tempDir, '2026年', '4月', '日报');
    await fs.ensureDir(dailyDir);
    try {
      await fs.writeFile(path.join(dailyDir, '日报_2026-04-01.md'), createDailyReportContent({
        date: '2026-04-01',
        projects: [
          {
            name: 'microfb',
            commits: [{ hash: 'abc1234', message: 'feat: login', author: '惠岩' }]
          }
        ]
      }), 'utf-8');

      const outputPath = await generateMonthlyReportByDailySum({
        year: 2026,
        month: 4,
        config: {
          reportOutputDir: tempDir,
          monthlyDailySum: {
            allowedAuthors: ['惠岩']
          }
        },
        summarizer: {
          summarizeDay: async () => {
            throw new Error('llm down');
          },
          summarizeProject: async () => {
            throw new Error('ignored later error');
          }
        }
      });

      const content = await fs.readFile(outputPath, 'utf-8');

      expect(content).toContain('# 2026/04/01-08:30-20:31-10');
      expect(content).toContain('## microfb');
      expect(content).toContain('- feat: login');
      expect(content).not.toContain('当日总结：');
      expect(content).not.toContain('总结：');

      const dayLogs = logSpy.mock.calls
        .map(call => call[0])
        .filter(message => String(message).includes('2026-04-01 基于Agent的项目总结：'));
      expect(dayLogs).toEqual(['2026-04-01 基于Agent的项目总结：失败，llm down']);
    } finally {
      logSpy.mockRestore();
    }
  });

  test('无白名单 commit 的日报仍应输出日期并使用默认总结兜底', async () => {
    const dailyDir = path.join(tempDir, '2026年', '4月', '日报');
    await fs.ensureDir(dailyDir);

    await fs.writeFile(path.join(dailyDir, '日报_2026-04-01.md'), createDailyReportContent({
      date: '2026-04-01',
      projects: [
        {
          name: 'microfb',
          commits: [{ hash: 'abc1234', message: 'feat: hidden', author: '叶倩' }]
        }
      ],
      notes: [{ time: '19:00:00', content: '完成沟通、整理与日报记录。' }]
    }), 'utf-8');

    const outputPath = await generateMonthlyReportByDailySum({
      year: 2026,
      month: 4,
      config: {
        reportOutputDir: tempDir,
        monthlyDailySum: {
          allowedAuthors: ['惠岩'],
          defaultSummary: '当日主要完成例行工作推进、沟通与整理。'
        }
      }
    });

    const content = await fs.readFile(outputPath, 'utf-8');

    expect(content).toContain('# 2026/04/01-08:30-20:31-10');
    expect(content).toContain('当日主要完成例行工作推进、沟通与整理。');
    expect(content).not.toContain('## microfb');
    expect(content).not.toContain('feat: hidden');
  });
});
