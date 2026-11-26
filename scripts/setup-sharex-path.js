/**
 * ShareX 路径配置助手
 * 自动生成 ShareX 配置所需的绝对路径
 */

const fs = require('fs-extra');
const path = require('path');
const config = require('../config.json');

// 根据脚本位置定位项目根目录，避免调用方工作目录影响输出路径
const projectRoot = path.resolve(__dirname, '..');
const screenshotDir = path.resolve(projectRoot, config.screenshotDir || './screenshots');

// 确保目录存在
fs.ensureDirSync(screenshotDir);

console.log('='.repeat(60));
console.log('ShareX 配置路径信息');
console.log('='.repeat(60));
console.log('');
console.log('📁 截图保存目录（绝对路径）:');
console.log(`   ${screenshotDir}`);
console.log('');
console.log('📝 在 ShareX 设置中配置以下内容:');
console.log('');
console.log('1. 打开 ShareX 设置 (Ctrl + ,)');
console.log('2. 点击左侧菜单 "路径" (Paths)');
console.log('3. 在 "截图保存路径" 中填入上面的路径');
console.log('4. 文件名模式建议: screenshot_%y-%mo-%d_%h-%mi-%s');
console.log('5. 确保勾选 "保存截图到文件"');
console.log('');
console.log('💡 提示:');
console.log('   - 可以使用 Ctrl+C 复制上面的路径');
console.log('   - 配置完成后，使用 Print Screen 测试截图');
console.log('   - 截图文件会自动保存到项目目录');
console.log('');
console.log('='.repeat(60));

// 生成配置文件内容（可选）
const sharexConfig = {
  screenshotDir: screenshotDir,
  filenamePattern: 'screenshot_%y-%mo-%d_%h-%mi-%s',
  format: 'PNG',
  saveToFile: true,
  uploadToServer: false
};

const configPath = path.join(projectRoot, 'sharex-config.json');
fs.writeJsonSync(configPath, sharexConfig, { spaces: 2 });

console.log(`\n✅ 配置文件已生成: ${configPath}`);
console.log('   你可以参考此文件配置 ShareX');
console.log('   ShareX 程序设置仍需手动更新为上面的截图目录');

