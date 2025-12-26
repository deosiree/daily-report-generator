/**
 * 综合测试脚本
 * 用于测试各个模块的功能
 */

const { readConfig } = require('../../src/utils');
const gitCollector = require('../../src/gitCollector');
const ScreenshotManager = require('../../src/screenshot');
const ReportGenerator = require('../../src/reportGenerator');

async function test() {
  console.log('开始测试...\n');

  try {
    // 读取配置
    const config = await readConfig();
    console.log('✅ 配置读取成功\n');

    // 测试Git收集
    console.log('测试Git提交收集...');
    if (config.gitRepositories && config.gitRepositories.length > 0) {
      const commits = await gitCollector.collectAllRepos(config.gitRepositories);
      console.log(`✅ Git收集成功，找到 ${commits.length} 个仓库的提交\n`);
      if (commits.length > 0) {
        console.log('提交记录预览:');
        commits.forEach(repo => {
          console.log(`  - ${repo.repository}: ${repo.commits.length} 次提交`);
        });
        console.log();
      }
    } else {
      console.log('⚠️  未配置Git仓库\n');
    }

    // 测试截图收集
    console.log('测试截图收集...');
    const screenshotManager = new ScreenshotManager(config.screenshotDir);
    const screenshots = await screenshotManager.getTodayScreenshots();
    console.log(`✅ 截图收集成功，找到 ${screenshots.length} 张截图\n`);

    // 测试日报生成
    console.log('测试日报生成...');
    const reportGenerator = new ReportGenerator(config);
    const reportContent = reportGenerator.generateReport({
      workStartTime: config.workStartTime,
      workEndTime: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      commitsByRepo: [],
      screenshots: []
    });
    console.log('✅ 日报生成成功\n');
    console.log('日报内容预览（前500字符）:');
    console.log(reportContent.substring(0, 500) + '...\n');

    console.log('所有测试通过！');
  } catch (error) {
    console.error('测试失败:', error);
    process.exit(1);
  }
}

test();


