/**
 * 手动生成日报脚本
 * 使用:
 *   node src/generateReport.js
 *   node src/generateReport.js --mockStart 08:00 --mockEnd 19:00 --mockDate 2026.02.20
 */

const DailyReportApp = require('./index');

function parseCliOptions() {
  const args = process.argv.slice(2);
  const options = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--mockStart' && args[i + 1]) {
      options.mockStart = args[++i];
    } else if (arg === '--mockEnd' && args[i + 1]) {
      options.mockEnd = args[++i];
    } else if (arg === '--mockDate' && args[i + 1]) {
      options.mockDate = args[++i];
    }
  }

  return options;
}

const app = new DailyReportApp();
const cliOptions = parseCliOptions();

app.init().then(() => {
  app.generateReport(cliOptions).then(() => {
    console.log('日报生成完成');
    process.exit(0);
  }).catch(error => {
    console.error('生成日报失败:', error);
    process.exit(1);
  });
}).catch(error => {
  console.error('初始化失败:', error);
  process.exit(1);
});















