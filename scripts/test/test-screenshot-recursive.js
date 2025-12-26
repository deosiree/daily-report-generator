/**
 * 测试递归截图搜索功能
 */

const ScreenshotManager = require('../../src/screenshot');
const path = require('path');
const fs = require('fs-extra');

async function testRecursiveScreenshot() {
  console.log('='.repeat(60));
  console.log('测试递归截图搜索功能');
  console.log('='.repeat(60));
  console.log('');

  const screenshotDir = path.resolve('./screenshots');
  const manager = new ScreenshotManager(screenshotDir);

  try {
    // 检查目录是否存在
    const dirExists = await fs.pathExists(screenshotDir);
    if (!dirExists) {
      console.log(`⚠️  截图目录不存在: ${screenshotDir}`);
      console.log('   创建目录中...');
      await fs.ensureDir(screenshotDir);
    }

    console.log(`📁 扫描目录: ${screenshotDir}`);
    console.log('');

    // 获取今日截图
    const screenshots = await manager.getTodayScreenshots();

    console.log(`✅ 找到 ${screenshots.length} 张今日截图`);
    console.log('');

    if (screenshots.length > 0) {
      console.log('📸 截图列表:');
      screenshots.forEach((screenshot, index) => {
        const relativePath = path.relative(process.cwd(), screenshot.path);
        console.log(`   ${index + 1}. ${screenshot.name}`);
        console.log(`      路径: ${relativePath}`);
        console.log(`      时间: ${screenshot.mtime.toLocaleString()}`);
        console.log('');
      });
    } else {
      console.log('💡 提示:');
      console.log('   - 确保截图保存在 screenshots 目录或其子目录中');
      console.log('   - 支持子目录结构（如 screenshots/2025-12/）');
      console.log('   - 截图文件的修改时间必须是今日');
      console.log('   - 支持格式: .png, .jpg, .jpeg');
      console.log('');
    }

    // 检查子目录
    console.log('🔍 检查子目录结构:');
    const subdirs = await fs.readdir(screenshotDir).catch(() => []);
    const subdirInfo = [];
    
    for (const item of subdirs) {
      const itemPath = path.join(screenshotDir, item);
      const stats = await fs.stat(itemPath).catch(() => null);
      if (stats && stats.isDirectory()) {
        const files = await fs.readdir(itemPath).catch(() => []);
        const imageFiles = files.filter(f => 
          ['.png', '.jpg', '.jpeg'].includes(path.extname(f).toLowerCase())
        );
        subdirInfo.push({
          name: item,
          imageCount: imageFiles.length
        });
      }
    }

    if (subdirInfo.length > 0) {
      subdirInfo.forEach(info => {
        console.log(`   📂 ${info.name}/ - ${info.imageCount} 张图片`);
      });
    } else {
      console.log('   （无子目录）');
    }

    console.log('');
    console.log('='.repeat(60));
    console.log('✅ 测试完成');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error(error.stack);
  }
}

// 运行测试
testRecursiveScreenshot();


