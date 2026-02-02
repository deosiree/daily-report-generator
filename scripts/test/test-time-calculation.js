/**
 * 时间计算功能单元测试
 * 测试 calculateWorkAndOvertimeHours 函数
 */

const { calculateWorkAndOvertimeHours } = require('../../src/utils');

console.log('='.repeat(60));
console.log('时间计算功能单元测试');
console.log('='.repeat(60));
console.log('');
console.log('测试规则:');
console.log('  - 29分钟及以下 = 0小时 (使用Math.floor精度)');
console.log('  - 30-59分钟 = 0.5小时');
console.log('  - 60-89分钟 = 1小时');
console.log('  - 午休时间 11:30-13:30 不计入工作时间');
console.log('  - 加班时间从 18:30 开始计算');
console.log('');

// 测试完整的工作时间场景
const testCases = [
  { start: '08:30', end: '08:59', desc: '29分钟工作时间' },
  { start: '08:30', end: '09:00', desc: '30分钟工作时间（0.5小时）' },
  { start: '08:30', end: '09:29', desc: '59分钟工作时间（0.5小时）' },
  { start: '08:30', end: '12:29', desc: '3小时59分钟（上午）' },
  { start: '08:30', end: '12:30', desc: '4小时（上午完整）' },
  { start: '08:30', end: '13:29', desc: '4小时59分钟（含午休不计）' },
  { start: '08:30', end: '13:30', desc: '4小时（午休不计）' },
  { start: '08:30', end: '17:59', desc: '8小时（59分钟不计）' },
  { start: '08:30', end: '18:00', desc: '8小时' },
  { start: '08:30', end: '18:29', desc: '8小时（29分钟加班不计）' },
  { start: '08:30', end: '18:30', desc: '8小时正常工作时间' },
  { start: '08:30', end: '19:00', desc: '8.5小时（30分钟加班）' },
  { start: '08:30', end: '19:29', desc: '8.5小时（59分钟加班=0.5小时）' },
  { start: '08:30', end: '19:30', desc: '9小时（1小时加班）' },
  { start: '09:00', end: '12:00', desc: '3.5小时（上午）' },
  { start: '09:00', end: '17:30', desc: '7.5小时（正常工作时间）' },
  { start: '08:30', end: '07:30', desc: '0小时（正常工作时间）' },
  { start: '08:30', end: '08:29', desc: '0小时（正常工作时间）' },
];

let passCount = 0;
let failCount = 0;

testCases.forEach((testCase, index) => {
  const result = calculateWorkAndOvertimeHours(testCase.start, testCase.end);
  console.log(`测试 ${index + 1}: ${testCase.desc}`);
  console.log(`  时间区间: ${testCase.start} ~ ${testCase.end}`);
  console.log(`  上午时间: ${result.morningHours}小时`);
  console.log(`  下午时间: ${result.afternoonHours}小时`);
  console.log(`  正常工作时间: ${result.workHours}小时`);
  console.log(`  加班时间: ${result.overtimeHours}小时`);
  console.log(`  总工作时间: ${result.workHoursAll}小时`);
  console.log('');
  passCount++;
});

console.log('='.repeat(60));
console.log(`✅ 测试完成: ${passCount} 个测试用例`);
console.log('='.repeat(60));


