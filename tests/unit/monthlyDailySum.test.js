import { describe, test, expect, vi } from 'vitest';
const fs = require('fs-extra');
const os = require('os');
const path = require('path');

const { parseDailyReport } = require('../../src/monthlyReport/parseDailyReports');
const {
  groupReportsByDay,
  renderDailySumMonthlyReport,
  enrichDaySummaries
} = require('../../src/monthlyDailySum');

describe('monthlyDailySum', () => {
  test('应该解析日报中的 commit 作者', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'daily-sum-parse-'));
    const reportPath = path.join(tempDir, '日报_2026-04-01.md');
    const content = [
      '# 工作日报 - 2026-04-01',
      '',
      '**时间区间**: 08:30 ~ 20:31',
      '',
      '**总工作时间**: 10小时',
      '',
      '## 💻 代码提交',
      '',
      '### 代码提交记录',
      '',
      '#### 📁 microfb',
      '',
      '- **abc1234** - feat: first change',
      '  - 作者: 惠岩',
      '  - 时间: 2026-04-01 10:00:00',
      '',
      '- **def5678** - feat: second change',
      '  - 作者: 叶倩',
      '  - 时间: 2026-04-01 11:00:00',
      '',
      '## 🧪 测试记录',
      '',
      '**今日无测试截图**',
      '',
      '## 📝 添加的文字',
      '',
      '（无）',
      ''
    ].join('\n');

    try {
      await fs.writeFile(reportPath, content, 'utf-8');

      const parsed = await parseDailyReport(reportPath, '2026-04-01');

      expect(parsed.projects[0].commits).toEqual([
        { hash: 'abc1234', message: 'feat: first change', author: '惠岩' },
        { hash: 'def5678', message: 'feat: second change', author: '叶倩' }
      ]);
    } finally {
      await fs.remove(tempDir);
    }
  });

  test('应该按日期分组并只保留白名单作者的提交', () => {
    const groups = groupReportsByDay([
      {
        date: '2026-04-01',
        workStartTime: '08:30',
        workEndTime: '20:31',
        totalWorkHours: 10,
        notes: [{ time: '18:00:00', content: '完成联调和提测。' }],
        screenshots: [],
        projects: [
          {
            name: 'microfb',
            commits: [
              { hash: 'a1', message: 'feat: allowed one', author: '惠岩' },
              { hash: 'a2', message: 'feat: filtered', author: '叶倩' }
            ]
          },
          {
            name: 'apex_dev',
            commits: [
              { message: 'fix: allowed two', author: 'Deosiree' }
            ]
          }
        ]
      }
    ], ['惠岩', 'Deosiree', 'deosiree']);

    expect(groups).toHaveLength(1);
    expect(groups[0].projects).toEqual([
      {
        name: 'microfb',
        commits: [{ hash: 'a1', message: 'feat: allowed one', author: '惠岩' }]
      },
      {
        name: 'apex_dev',
        commits: [{ message: 'fix: allowed two', author: 'Deosiree' }]
      }
    ]);
  });

  test('没有白名单提交时仍应保留当天但项目列表为空', () => {
    const groups = groupReportsByDay([
      {
        date: '2026-04-01',
        workStartTime: '08:30',
        workEndTime: '20:31',
        totalWorkHours: 10,
        notes: [{ time: '18:00:00', content: '整理日报与沟通联调事项。' }],
        screenshots: [],
        issues: [],
        tomorrowPlans: [],
        projects: [
          {
            name: 'microfb',
            commits: [
              { message: 'feat: filtered', author: '叶倩' }
            ]
          }
        ]
      }
    ], ['惠岩', 'Deosiree', 'deosiree']);

    expect(groups).toHaveLength(1);
    expect(groups[0].date).toBe('2026-04-01');
    expect(groups[0].projects).toEqual([]);
    expect(groups[0].notes).toEqual([{ time: '18:00:00', content: '整理日报与沟通联调事项。' }]);
  });

  test('应该渲染固定层级的日维度月报', () => {
    const content = renderDailySumMonthlyReport([
      {
        date: '2026-04-01',
        workStartTime: '08:30',
        workEndTime: '20:31',
        totalWorkHours: 10,
        dailySummary: '推进了两个仓库的联调与修复。',
        projects: [
          {
            name: 'microfb',
            summary: '处理登录相关改动。',
            commits: [{ message: 'feat: login', author: '惠岩' }]
          },
          {
            name: 'apex_dev',
            summary: '',
            commits: [{ message: 'fix: ui', author: 'Deosiree' }]
          }
        ]
      }
    ]);

    expect(content).toContain('# 工时统计');
    expect(content).toContain('2026/04/01-08:30-20:31-10');
    expect(content).toContain('# 2026/04/01-08:30-20:31-10');
    expect(content).toContain('推进了两个仓库的联调与修复。');
    expect(content).toContain('## microfb');
    expect(content).toContain('处理登录相关改动。');
    expect(content).toContain('- feat: login');
    expect(content).toContain('## apex_dev');
    expect(content).not.toContain('当日总结：');
    expect(content).not.toContain('总结：');
  });

  test('无项目日期应只渲染一级标题和日摘要', () => {
    const content = renderDailySumMonthlyReport([
      {
        date: '2026-04-02',
        workStartTime: '08:30',
        workEndTime: '17:30',
        totalWorkHours: 8,
        dailySummary: '当日主要完成例行工作推进、沟通与整理。',
        projects: []
      }
    ]);

    expect(content).toContain('# 2026/04/02-08:30-17:30-8');
    expect(content).toContain('当日主要完成例行工作推进、沟通与整理。');
    expect(content).not.toContain('## ');
  });

  test('同一天全部摘要成功时应该只打印一条成功日志', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      await enrichDaySummaries([
        {
          date: '2026-04-01',
          workStartTime: '08:30',
          workEndTime: '20:31',
          totalWorkHours: 10,
          notes: [],
          screenshots: [],
          projects: [
            { name: 'microfb', commits: [{ message: 'feat: login', author: '惠岩' }] },
            { name: 'apex_dev', commits: [{ message: 'fix: ui', author: 'Deosiree' }] }
          ]
        }
      ], {
        summarizeDay: async () => 'day summary',
        summarizeProject: async ({ projectName }) => `${projectName} summary`
      });

      expect(logSpy).toHaveBeenCalledWith('2026-04-01 基于Agent的项目总结：成功');
      const dayLogs = logSpy.mock.calls
        .map(call => call[0])
        .filter(message => String(message).includes('2026-04-01 基于Agent的项目总结：'));
      expect(dayLogs).toEqual(['2026-04-01 基于Agent的项目总结：成功']);
    } finally {
      logSpy.mockRestore();
    }
  });

  test('同一天部分摘要失败时应该只打印一条失败日志并带首个错误', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      await enrichDaySummaries([
        {
          date: '2026-04-01',
          workStartTime: '08:30',
          workEndTime: '20:31',
          totalWorkHours: 10,
          notes: [],
          screenshots: [],
          projects: [
            { name: 'microfb', commits: [{ message: 'feat: login', author: '惠岩' }] },
            { name: 'apex_dev', commits: [{ message: 'fix: ui', author: 'Deosiree' }] }
          ]
        }
      ], {
        summarizeDay: async () => 'day summary',
        summarizeProject: async ({ projectName }) => {
          if (projectName === 'microfb') {
            throw new Error('llm down');
          }
          return `${projectName} summary`;
        }
      });

      expect(logSpy).toHaveBeenCalledWith('2026-04-01 基于Agent的项目总结：失败，llm down');
      const dayLogs = logSpy.mock.calls
        .map(call => call[0])
        .filter(message => String(message).includes('2026-04-01 基于Agent的项目总结：'));
      expect(dayLogs).toEqual(['2026-04-01 基于Agent的项目总结：失败，llm down']);
    } finally {
      logSpy.mockRestore();
    }
  });
});
