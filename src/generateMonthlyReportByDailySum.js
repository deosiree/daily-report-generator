const { generateMonthlyReportByDailySum } = require('./monthlyDailySum');

async function main() {
  try {
    const args = process.argv.slice(2);
    let year;
    let month;

    if (args.length >= 2) {
      year = parseInt(args[0], 10);
      month = parseInt(args[1], 10);
    }

    const reportPath = await generateMonthlyReportByDailySum({ year, month });
    console.log(`\n✅ 日维度归纳月报生成完成: ${reportPath}\n`);
    process.exit(0);
  } catch (error) {
    console.error('生成日维度归纳月报失败:', error.message || error);
    process.exit(1);
  }
}

main();
