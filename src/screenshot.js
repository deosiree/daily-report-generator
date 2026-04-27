const screenshot = require('screenshot-desktop');
const fs = require('fs-extra');
const path = require('path');
const { formatDateTime, ensureDir, getFilesInDirRecursive, getTodayFiles } = require('./utils');
const { IMAGE_EXTENSIONS, FILE_PROTOCOL_PREFIX } = require('./constants');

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
        filename = `screenshot_${formatDateTime(new Date(), 'YYYY-MM-DD_HH-mm-ss')}${IMAGE_EXTENSIONS[0]}`;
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
   * 获取今日的所有截图（支持子目录）
   */
  async getTodayScreenshots(targetDate = new Date()) {
    try {
      await this.init();
      
      // 递归搜索所有子目录中的图片文件
      const pngFiles = await getFilesInDirRecursive(this.screenshotDir, IMAGE_EXTENSIONS[0]);
      const jpgFiles = await getFilesInDirRecursive(this.screenshotDir, IMAGE_EXTENSIONS[1]);
      const jpegFiles = await getFilesInDirRecursive(this.screenshotDir, IMAGE_EXTENSIONS[2]);
      const allImages = [...pngFiles, ...jpgFiles, ...jpegFiles];
      
      // 过滤出今日的截图
      const todayScreenshots = getTodayFiles(allImages, targetDate);
      
      if (todayScreenshots.length > 0) {
        console.log(`找到 ${todayScreenshots.length} 张今日截图（包括子目录）`);
      }
      
      return todayScreenshots;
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
      // 使用绝对路径，确保在任何位置打开 Markdown 文件都能正确显示
      const absolutePath = path.resolve(screenshot.path);
      // 将 Windows 路径转换为文件协议格式，兼容各种 Markdown 查看器
      const fileProtocolPath = FILE_PROTOCOL_PREFIX + absolutePath.replace(/\\/g, '/');
      const timestamp = formatDateTime(screenshot.mtime, 'HH:mm:ss');
      
      markdown += `- **${screenshot.name}** (${timestamp})\n`;
      markdown += `  ![测试截图](${fileProtocolPath})\n\n`;
    }

    return markdown;
  }
}

module.exports = ScreenshotManager;















