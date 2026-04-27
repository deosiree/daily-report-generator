import { describe, test, expect, beforeEach, afterEach } from 'vitest';
const fs = require('fs-extra');
const os = require('os');
const path = require('path');

const { generateWeeklyReport } = require('../../src/weeklyReport');

function createDailyReportContent({
  date,
  start = '08:30',
  end = '19:01',
  totalHours = 9,
  projects = [],
  screenshots = [],
  notes = []
}) {
  let markdown = `# 工作日报 - ${date}\n\n`;
  markdown += `**时间区间**: ${start} ~ ${end}\n\n`;
  markdown += `**总工作时间**: ${totalHours}小时\n\n`;
  markdown += '## 📋 工作内容\n\n今日主要完成了以下工作：\n\n';
  projects.forEach(project => {
    markdown += `- **${project.name}**: ${project.commits.length} 次提交\n`;
  });
  markdown += '\n## 💻 代码提交\n\n### 代码提交记录\n\n';

  projects.forEach(project => {
    markdown += `#### 📁 ${project.name}\n\n`;
    markdown += `**路径**: \`/repo/${project.name}\`\n\n`;
    project.commits.forEach(commit => {
      markdown += `- **${commit.hash}** - ${commit.message}\n`;
      markdown += `  - 作者: Tester\n`;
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

describe('Weekly Report Generation Integration', () => {
  let tempDir;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'weekly-report-'));
  });

  afterEach(async () => {
    await fs.remove(tempDir);
  });

  test('应该生成按仓库合并的一周周报', async () => {
    const dailyDir = path.join(tempDir, '2026年', '4月', '日报');
    await fs.ensureDir(dailyDir);

    await fs.writeFile(path.join(dailyDir, '日报_2026-04-21.md'), createDailyReportContent({
      date: '2026-04-21',
      projects: [
        { name: 'microfb', commits: [{ hash: 'abc1234', message: 'feat: login' }] },
        { name: 'apex_dev', commits: [{ hash: 'def5678', message: 'fix: ui' }] }
      ],
      screenshots: [{ filename: 'a.png', time: '10:00:00', imagePath: 'file:///a.png' }],
      notes: [{ time: '18:00:00', content: 'note day1' }]
    }), 'utf-8');

    await fs.writeFile(path.join(dailyDir, '日报_2026-04-22.md'), createDailyReportContent({
      date: '2026-04-22',
      projects: [
        { name: 'microfb', commits: [{ hash: 'ghi9012', message: 'feat: dashboard' }] }
      ],
      screenshots: [{ filename: 'b.png', time: '11:00:00', imagePath: 'file:///b.png' }],
      notes: [{ time: '19:00:00', content: 'note day2' }]
    }), 'utf-8');

    const outputPath = await generateWeeklyReport({
      baseDate: new Date('2026-04-27T09:00:00+08:00'),
      config: {
        reportOutputDir: tempDir,
        reportTemplate: {
          title: '工作日报'
        }
      }
    });

    const content = await fs.readFile(outputPath, 'utf-8');

    expect(outputPath).toContain(path.join('2026年', '4月', '日报', '周报_2026-04-20_2026-04-26.md'));
    expect(content).toContain('# 工作周报 - 2026-04-20 ~ 2026-04-26');
    expect(content).toContain('#### 📁 microfb');
    expect(content.match(/#### 📁 microfb/g)).toHaveLength(1);
    expect(content).toContain('feat: login');
    expect(content).toContain('feat: dashboard');
    expect(content).toContain('#### 📁 apex_dev');
    expect(content).toContain('a.png');
    expect(content).toContain('note day1');
  });

  test('跨月周应该读取两个月目录并输出到起始月目录', async () => {
    const aprilDir = path.join(tempDir, '2026年', '4月', '日报');
    const mayDir = path.join(tempDir, '2026年', '5月', '日报');
    await fs.ensureDir(aprilDir);
    await fs.ensureDir(mayDir);

    await fs.writeFile(path.join(aprilDir, '日报_2026-04-27.md'), createDailyReportContent({
      date: '2026-04-27',
      projects: [{ name: 'microfb', commits: [{ hash: 'abc1234', message: 'feat: april' }] }]
    }), 'utf-8');
    await fs.writeFile(path.join(mayDir, '日报_2026-05-02.md'), createDailyReportContent({
      date: '2026-05-02',
      projects: [{ name: 'apex_dev', commits: [{ hash: 'def5678', message: 'feat: may' }] }]
    }), 'utf-8');

    const outputPath = await generateWeeklyReport({
      baseDate: new Date('2026-05-04T09:00:00+08:00'),
      config: {
        reportOutputDir: tempDir,
        reportTemplate: {
          title: '工作日报'
        }
      }
    });

    const content = await fs.readFile(outputPath, 'utf-8');

    expect(outputPath).toContain(path.join('2026年', '4月', '日报', '周报_2026-04-27_2026-05-03.md'));
    expect(content).toContain('feat: april');
    expect(content).toContain('feat: may');
  });
});
