/**
 * 运行所有测试脚本
 */

const { spawn } = require('child_process');
const path = require('path');

const testFiles = [
  'test-time-calculation.js',
  'test-screenshot-path.js',
  'test-screenshot-recursive.js',
  'test-integration.js'
];

async function runTest(testFile) {
  return new Promise((resolve, reject) => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`运行测试: ${testFile}`);
    console.log('='.repeat(60));
    
    const testPath = path.join(__dirname, testFile);
    const proc = spawn('node', [testPath], {
      stdio: 'inherit',
      shell: true
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`测试 ${testFile} 失败，退出码: ${code}`));
      }
    });

    proc.on('error', (error) => {
      reject(error);
    });
  });
}

async function runAllTests() {
  console.log('开始运行所有测试...\n');
  
  const results = {
    passed: 0,
    failed: 0,
    errors: []
  };

  for (const testFile of testFiles) {
    try {
      await runTest(testFile);
      results.passed++;
    } catch (error) {
      results.failed++;
      results.errors.push({ testFile, error: error.message });
      console.error(`\n❌ 测试失败: ${testFile}`);
      console.error(`   错误: ${error.message}\n`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('测试总结');
  console.log('='.repeat(60));
  console.log(`✅ 通过: ${results.passed}`);
  console.log(`❌ 失败: ${results.failed}`);
  console.log(`📊 总计: ${results.passed + results.failed}`);
  
  if (results.errors.length > 0) {
    console.log('\n失败的测试:');
    results.errors.forEach(({ testFile, error }) => {
      console.log(`  - ${testFile}: ${error}`);
    });
  }
  
  console.log('='.repeat(60));
  
  process.exit(results.failed > 0 ? 1 : 0);
}

runAllTests().catch(error => {
  console.error('运行测试时出错:', error);
  process.exit(1);
});


