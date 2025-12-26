/**
 * 测试截图路径格式
 */

const ScreenshotManager = require('../../src/screenshot');
const path = require('path');
const fs = require('fs-extra');

async function testScreenshotPath() {
  console.log('='.repeat(60));
  console.log('测试截图路径格式');
  console.log('='.repeat(60));
  console.log('');

  const screenshotDir = path.resolve('./screenshots');
  const manager = new ScreenshotManager(screenshotDir);

  try {
    const screenshots = await manager.getTodayScreenshots();

    if (screenshots.length === 0) {
      console.log('⚠️  没有找到今日截图');
      console.log('   请先添加一些截图文件到 screenshots 目录');
      return;
    }

    console.log(`找到 ${screenshots.length} 张截图\n`);

    // 测试路径格式
    console.log('📸 截图路径格式测试:\n');
    screenshots.forEach((screenshot, index) => {
      const absolutePath = path.resolve(screenshot.path);
      const fileProtocolPath = 'file:///' + absolutePath.replace(/\\/g, '/');
      
      console.log(`${index + 1}. ${screenshot.name}`);
      console.log(`   原始路径: ${screenshot.path}`);
      console.log(`   绝对路径: ${absolutePath}`);
      console.log(`   Markdown路径: ${fileProtocolPath}`);
      console.log(`   Markdown格式: ![测试截图](${fileProtocolPath})`);
      console.log('');
    });

    // 生成示例 Markdown
    console.log('📝 生成的 Markdown 示例:\n');
    const markdown = manager.formatScreenshotsToMarkdown(screenshots);
    console.log(markdown);

    console.log('='.repeat(60));
    console.log('✅ 测试完成');
    console.log('='.repeat(60));
    console.log('');
    console.log('💡 提示:');
    console.log('   - 路径使用 file:/// 协议格式');
    console.log('   - 兼容 VS Code、Typora、Markdown Preview Enhanced 等查看器');
    console.log('   - 如果某些查看器不支持，可以手动修改为绝对路径');

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error(error.stack);
  }
}

testScreenshotPath();


