import { describe, test, expect } from 'vitest';

const {
  replaceDailyReportCodeSection,
  renderCodeSubmitSectionFromProjects
} = require('../../src/utils/dailyMarkdownCodeSection');

describe('dailyMarkdownCodeSection', () => {
  test('replaceDailyReportCodeSection 应替换代码提交块并保留其它章节', () => {
    const original = [
      '# 工作日报 - 2026-05-01',
      '',
      '## 💻 代码提交',
      '',
      '### 代码提交记录',
      '',
      '#### 📁 opsdeck',
      '',
      '- **x1** - bad',
      '  - 作者: 叶倩',
      '',
      '## 🧪 测试记录',
      '',
      '**今日无测试截图**',
      ''
    ].join('\n');

    const next = replaceDailyReportCodeSection(original, [
      {
        name: 'opsdeck',
        commits: [{ hash: 'h1', message: 'good', author: '惠岩' }]
      }
    ]);

    expect(next).toContain('- **h1** - good');
    expect(next).toContain('  - 作者: 惠岩');
    expect(next).not.toContain('bad');
    expect(next).toContain('## 🧪 测试记录');
  });

  test('renderCodeSubmitSectionFromProjects 无项目时应输出无提交', () => {
    const s = renderCodeSubmitSectionFromProjects([]);
    expect(s).toContain('**今日无代码提交**');
  });
});
