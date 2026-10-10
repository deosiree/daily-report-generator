import { describe, test, expect } from 'vitest';
const fs = require('fs-extra');
const os = require('os');
const path = require('path');

const {
  parseDailyReportsInRange
} = require('../../src/monthlyReport/parseDailyReports');
const {
  getLastCompleteWeekRange,
  getWeeklyReportRange,
  aggregateWeeklyReports,
  renderWeeklyReportMarkdown
} = require('../../src/weeklyReport');

async function writeDailyReport(baseDir, year, month, date, content) {
  const dir = path.join(baseDir, `${year}年`, `${month}月`, '日报');
  await fs.ensureDir(dir);
  await fs.writeFile(path.join(dir, `日报_${date}.md`), content, 'utf-8');
}

describe('weeklyReport', () => {
  test('应该计算上一个完整自然周范围', () => {
    const result = getLastCompleteWeekRange(new Date('2026-04-27T09:00:00+08:00'));

    expect(result.startDate).toBe('2026-04-20');
    expect(result.endDate).toBe('2026-04-26');
  });

  test('应该计算本周一至今天的周报范围', () => {
    const result = getWeeklyReportRange(new Date('2026-06-23T09:00:00+08:00'));

    expect(result.startDate).toBe('2026-06-22');
    expect(result.endDate).toBe('2026-06-23');
  });

  test('应该只解析日期范围内的日报并忽略周报文件', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'weekly-parse-'));

    try {
      const content = [
        '# 工作日报 - 2026-04-21',
        '',
        '**时间区间**: 08:30 ~ 19:01',
        '',
        '**总工作时间**: 9小时',
        '',
        '## 💻 代码提交',
        '',
        '### 代码提交记录',
        '',
        '#### 📁 microfb',
        '',
        '- **abc1234** - feat: test',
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

      await writeDailyReport(tempDir, 2026, 4, '2026-04-21', content);
      await writeDailyReport(tempDir, 2026, 4, '2026-04-28', content.replaceAll('2026-04-21', '2026-04-28'));

      const reportDir = path.join(tempDir, '2026年', '4月', '日报');
      await fs.writeFile(path.join(reportDir, '周报_2026-04-20_2026-04-26.md'), '# 工作周报', 'utf-8');
      await fs.writeFile(path.join(reportDir, '说明.md'), '# ignore', 'utf-8');

      const reports = await parseDailyReportsInRange('2026-04-20', '2026-04-26', tempDir);

      expect(reports).toHaveLength(1);
      expect(reports[0].date).toBe('2026-04-21');
    } finally {
      await fs.remove(tempDir);
    }
  });

  test('应该按仓库聚合跨天提交并保留首次出现顺序', () => {
    const aggregated = aggregateWeeklyReports([
      {
        date: '2026-04-21',
        projects: [
          { name: 'microfb', commits: [{ message: 'feat: first', author: '惠岩' }] },
          { name: 'apex_dev', commits: [{ message: 'fix: second', author: '惠岩' }] }
        ],
        screenshots: [],
        notes: [],
        issues: [],
        tomorrowPlans: []
      },
      {
        date: '2026-04-22',
        projects: [
          { name: 'microfb', commits: [{ message: 'feat: third', author: '惠岩' }] }
        ],
        screenshots: [],
        notes: [],
        issues: [],
        tomorrowPlans: []
      }
    ], {
      startDate: '2026-04-20',
      endDate: '2026-04-26'
    });

    expect(aggregated.commitsByRepo.map(item => item.repository)).toEqual(['microfb', 'apex_dev']);
    expect(aggregated.commitsByRepo[0].commits).toHaveLength(2);
    expect(aggregated.workSummaryByRepo[0].commitCount).toBe(2);
  });

  test('应该按 allowedAuthors 过滤周报中的提交', () => {
    const aggregated = aggregateWeeklyReports(
      [
        {
          date: '2026-05-09',
          projects: [
            {
              name: 'opsdeck',
              commits: [
                { message: 'fix: allowed', author: '惠岩' },
                { message: 'fix: other', author: '叶倩' }
              ]
            }
          ],
          screenshots: [],
          notes: [],
          issues: [],
          tomorrowPlans: []
        }
      ],
      { startDate: '2026-05-04', endDate: '2026-05-10' },
      ['惠岩', 'Deosiree', 'deosiree']
    );

    expect(aggregated.commitsByRepo).toHaveLength(1);
    expect(aggregated.commitsByRepo[0].commits).toHaveLength(1);
    expect(aggregated.commitsByRepo[0].commits[0].message).toBe('fix: allowed');
  });

  test('应该渲染空周报的占位内容', () => {
    const content = renderWeeklyReportMarkdown({
      title: '工作周报',
      startDate: '2026-04-20',
      endDate: '2026-04-26',
      commitsByRepo: [],
      workSummaryByRepo: [],
      screenshots: [],
      notes: [],
      issues: [],
      tomorrowPlans: [],
      dailyCount: 0
    });

    expect(content).toContain('# 工作周报 - 2026-04-20 ~ 2026-04-26');
    expect(content).toContain('**本周无代码提交**');
    expect(content).toContain('**本周无测试截图**');
    expect(content).toContain('（无）');
    expect(content).toContain('（待补充）');
  });
});
