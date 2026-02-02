/**
 * 模糊时间功能单元测试
 * 测试 isWorkingHours 函数在不同场景下的表现
 */

const { isWorkingHours } = require('../../src/utils/dateUtils');

// 测试用例
const testCases = [
  {
    name: '场景1: 当前时间 = 下班时间（应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T17:30:00'),
    expected: true
  },
  {
    name: '场景2: 当前时间 = 下班时间 - 模糊时间（应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T17:25:00'),
    expected: true
  },
  {
    name: '场景3: 当前时间 = 下班时间 - 模糊时间 + 1（应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T17:26:00'),
    expected: true
  },
  {
    name: '场景4: 当前时间 = 下班时间 - 模糊时间 - 1（不应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T17:24:00'),
    expected: false
  },
  {
    name: '场景5: 当前时间 = 下班时间 - 模糊时间 - 10（不应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T17:15:00'),
    expected: false
  },
  {
    name: '场景6: 模糊时间 = 0，当前时间 = 下班时间（应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 0 },
    currentTime: new Date('2026-01-19T17:30:00'),
    expected: true
  },
  {
    name: '场景7: 模糊时间 = 0，当前时间 = 下班时间 - 1（不应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 0 },
    currentTime: new Date('2026-01-19T17:29:00'),
    expected: false
  },
  {
    name: '场景8: 模糊时间 = 10，当前时间 = 下班时间 - 10（应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 10 },
    currentTime: new Date('2026-01-19T17:20:00'),
    expected: true
  },
  {
    name: '场景9: 模糊时间 = 10，当前时间 = 下班时间 - 11（不应该触发）',
    config: { workEndTime: '17:30', fuzzyTime: 10 },
    currentTime: new Date('2026-01-19T17:19:00'),
    expected: false
  },
  {
    name: '场景10: 未配置 fuzzyTime，使用默认值 5（当前时间 = 17:25，应该触发）',
    config: { workEndTime: '17:30' },
    currentTime: new Date('2026-01-19T17:25:00'),
    expected: true
  },
  {
    name: '场景11: 未配置 fuzzyTime，使用默认值 5（当前时间 = 17:24，不应该触发）',
    config: { workEndTime: '17:30' },
    currentTime: new Date('2026-01-19T17:24:00'),
    expected: false
  },
  {
    name: '场景12: 下班时间为 18:26，模糊时间 5（当前时间 = 18:21，应该触发）',
    config: { workEndTime: '18:26', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T18:21:00'),
    expected: true
  },
  {
    name: '场景13: 下班时间为 18:26，模糊时间 5（当前时间 = 18:20，不应该触发）',
    config: { workEndTime: '18:26', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T18:20:00'),
    expected: false
  },
  {
    name: '场景14: 下班时间为 18:26，模糊时间 5（当前时间 = 18:30，应该触发）',
    config: { workEndTime: '18:26', fuzzyTime: 5 },
    currentTime: new Date('2026-01-19T18:30:00'),
    expected: true
  }
];

// 运行测试
function runTests() {
  console.log('=== 模糊时间功能单元测试 ===\n');

  let passed = 0;
  let failed = 0;

  for (const testCase of testCases) {
    // 模拟当前时间
    const originalDate = Date;
    global.Date = class extends Date {
      constructor(...args) {
        if (args.length === 0) {
          return testCase.currentTime;
        }
        return super(...args);
      }
      static now() {
        return testCase.currentTime.getTime();
      }
    };

    try {
      const result = isWorkingHours(testCase.config);
      const status = result === testCase.expected ? '✅ 通过' : '❌ 失败';

      if (result === testCase.expected) {
        passed++;
      } else {
        failed++;
      }

      console.log(`${status} - ${testCase.name}`);
      console.log(`  配置: workEndTime=${testCase.config.workEndTime}, fuzzyTime=${testCase.config.fuzzyTime ?? '默认(5)'}`);
      console.log(`  当前时间: ${testCase.currentTime.toTimeString().split(' ')[0]}`);
      console.log(`  预期: ${testCase.expected}, 实际: ${result}\n`);
    } catch (error) {
      failed++;
      console.log(`❌ 失败 - ${testCase.name}`);
      console.log(`  错误: ${error.message}\n`);
    }

    // 恢复原始 Date
    global.Date = originalDate;
  }

  console.log('=== 测试结果 ===');
  console.log(`通过: ${passed}/${testCases.length}`);
  console.log(`失败: ${failed}/${testCases.length}`);
  console.log(`总计: ${testCases.length}\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('✅ 所有测试通过！');
    process.exit(0);
  }
}

// 运行测试
runTests();
