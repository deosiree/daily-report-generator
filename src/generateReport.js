/**
 * 手动生成日报脚本
 * 使用: node src/generateReport.js
 */

const DailyReportApp = require('./index');

const app = new DailyReportApp();

app.init().then(() => {
  app.generateReport().then(() => {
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















