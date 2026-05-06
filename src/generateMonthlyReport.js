/**
 * 手动生成月报脚本
 * 使用示例：
 *   node src/generateMonthlyReport.js           # 阶段1：生成本月初始月报和工作内容参考
 *   node src/generateMonthlyReport.js 2026 2   # 阶段1：生成 2026-02 的初始月报和工作内容参考
 *   node src/generateMonthlyReport.js --final  # 阶段3：生成本月最终月报
 *   node src/generateMonthlyReport.js 2026 2 --final  # 阶段3：生成 2026-02 的最终月报
 */

const { generateInitialMonthlyReport, generateFinalMonthlyReport } = require('./monthlyReport');

async function main() {
  try {
    const args = process.argv.slice(2);
    const isFinal = args.includes('--final');
    
    // 移除 --final 参数
    const filteredArgs = args.filter(arg => arg !== '--final');
    
    let year;
    let month;

    if (filteredArgs.length >= 2) {
      year = parseInt(filteredArgs[0], 10);
      month = parseInt(filteredArgs[1], 10);
    }

    if (isFinal) {
      // 阶段3：生成最终月报
      const reportPath = await generateFinalMonthlyReport({ year, month });
      console.log(`\n✅ 最终月报生成完成: ${reportPath}\n`);
    } else {
      // 阶段1：生成初始月报和工作内容参考
      const result = await generateInitialMonthlyReport({ year, month });
      console.log(`\n✅ 初始月报和工作内容参考生成完成:`);
      console.log(`   - 初始月报: ${result.initialReportPath}`);
      console.log(`   - 工作内容参考: ${result.workReferencePath}`);
      console.log(`\n请编辑工作内容参考.xlsx，填写工时和工作内容后，运行:`);
      if (year && month) {
        console.log(`   node src/generateMonthlyReport.js ${year} ${month} --final`);
      }
      console.log(`   或 pnpm monthly:final\n`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('生成月报失败:', error.message || error);
    process.exit(1);
  }
}

main();
