const screenshot = require('screenshot-desktop');
const fs = require('fs-extra');
const path = require('path');
const { formatDateTime, ensureDir, getFilesInDir, getTodayFiles } = require('./utils');

/**
 * 截图功能模块
 */
class ScreenshotManager {
  constructor(screenshotDir) {
    this.screenshotDir = screenshotDir;
  }

  /**
   * 初始化截图目录
   */
  async init() {
    await ensureDir(this.screenshotDir);
  }

  /**
   * 截取当前屏幕
   */
  async captureScreen(filename = null) {
    try {
      await this.init();

      if (!filename) {
        filename = `screenshot_${formatDateTime(new Date(), 'YYYY-MM-DD_HH-mm-ss')}.png`;
      }

      const filePath = path.join(this.screenshotDir, filename);

      // 截取屏幕
      const imgBuffer = await screenshot();

      // 保存截图
      await fs.writeFile(filePath, imgBuffer);

      console.log(`截图已保存: ${filePath}`);
      return filePath;
    } catch (error) {
      console.error('截图失败:', error.message);
      throw error;
    }
  }

  /**
   * 获取今日的所有截图
   */
  async getTodayScreenshots() {
    try {
      await this.init();
      const allFiles = await getFilesInDir(this.screenshotDir, '.png');
      const jpgFiles = await getFilesInDir(this.screenshotDir, '.jpg');
      const allImages = [...allFiles, ...jpgFiles];
      
      return getTodayFiles(allImages);
    } catch (error) {
      console.error('获取截图列表失败:', error.message);
      return [];
    }
  }

  /**
   * 格式化截图列表为Markdown
   */
  formatScreenshotsToMarkdown(screenshots) {
    if (screenshots.length === 0) {
      return '**今日无测试截图**\n';
    }

    let markdown = '### 测试截图记录\n\n';
    markdown += `共 ${screenshots.length} 张截图\n\n`;

    for (const screenshot of screenshots) {
      const relativePath = path.relative(process.cwd(), screenshot.path);
      const timestamp = formatDateTime(screenshot.mtime, 'HH:mm:ss');
      
      markdown += `- **${screenshot.name}** (${timestamp})\n`;
      markdown += `  ![测试截图](${relativePath})\n\n`;
    }

    return markdown;
  }
}

module.exports = ScreenshotManager;

