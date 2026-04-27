const { generateWeeklyReport } = require('./weeklyReport');

async function main() {
  try {
    const reportPath = await generateWeeklyReport();
    console.log(`\n✅ 周报生成完成: ${reportPath}\n`);
    process.exit(0);
  } catch (error) {
    console.error('生成周报失败:', error.message || error);
    process.exit(1);
  }
}

main();
