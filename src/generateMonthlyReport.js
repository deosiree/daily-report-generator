/**
 * 手动生成月报脚本
 * 使用示例：
 *   node src/generateMonthlyReport.js           # 生成本月月报
 *   node src/generateMonthlyReport.js 2026 2   # 生成 2026-02 的月报
 */

const { generateMonthlyReport } = require('./monthReport');

async function main() {
  try {
    const args = process.argv.slice(2);
    let year;
    let month;

    if (args.length >= 2) {
      year = parseInt(args[0], 10);
      month = parseInt(args[1], 10);
    }

    const reportPath = await generateMonthlyReport({ year, month });
    console.log(`月报生成完成: ${reportPath}`);
    process.exit(0);
  } catch (error) {
    console.error('生成月报失败:', error.message || error);
    process.exit(1);
  }
}

main();

