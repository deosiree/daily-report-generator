const { readConfig, ensureDir, formatDateTime, isWorkingHours, isWorkDay } = require('./utils');
const SystemMonitor = require('./monitor');
const gitCollector = require('./gitCollector');
const ScreenshotManager = require('./screenshot');
const ReportGenerator = require('./reportGenerator');

/**
 * 主程序入口
 */
class DailyReportApp {
  constructor() {
    this.config = null;
    this.monitor = null;
    this.reportGenerated = false;
  }

  /**
   * 初始化应用
   */
  async init() {
    console.log('=== 日报自动生成工具 ===\n');
    
    // 读取配置
    this.config = await readConfig();
    console.log('配置加载完成');

    // 确保目录存在
    await ensureDir(this.config.reportOutputDir);
    await ensureDir(this.config.screenshotDir);

    // 初始化截图管理器
    this.screenshotManager = new ScreenshotManager(this.config.screenshotDir);
    await this.screenshotManager.init();

    // 初始化日报生成器
    this.reportGenerator = new ReportGenerator(this.config);

    console.log('应用初始化完成\n');
  }

  /**
   * 生成日报
   */
  async generateReport() {
    console.log('开始生成日报...\n');

    const now = new Date();
    const workStartTime = this.config.workStartTime;
    const workEndTime = formatDateTime(now, 'HH:mm');

    // 收集Git提交记录
    console.log('正在收集Git提交记录...');
    const commitsByRepo = await gitCollector.collectAllRepos(this.config.gitRepositories);
    console.log(`收集到 ${commitsByRepo.length} 个仓库的提交记录\n`);

    // 收集截图
    console.log('正在收集测试截图...');
    const screenshots = await this.screenshotManager.getTodayScreenshots();
    console.log(`收集到 ${screenshots.length} 张截图\n`);

    // 生成日报内容
    console.log('正在生成日报内容...');
    const reportContent = this.reportGenerator.generateReport({
      workStartTime,
      workEndTime,
      commitsByRepo,
      screenshots
    });

    // 保存日报
    const reportPath = await this.reportGenerator.saveReport(reportContent);
    console.log(`\n✅ 日报生成完成: ${reportPath}\n`);

    this.reportGenerated = true;
    return reportPath;
  }

  /**
   * 启动监控
   */
  startMonitoring() {
    console.log('启动系统监控...\n');
    console.log(`监控时间: 17:30 之后`);
    console.log(`工作目录: ${process.cwd()}`);
    console.log(`日报输出: ${this.config.reportOutputDir}`);
    console.log(`截图目录: ${this.config.screenshotDir}`);
    console.log('\n程序正在运行，等待触发条件...\n');
    console.log('提示: 可以按 Ctrl+C 退出\n');

    this.monitor = new SystemMonitor(async () => {
      await this.generateReport();
    });

    this.monitor.start(this.config);

    // 优雅退出
    process.on('SIGINT', () => {
      console.log('\n\n正在退出...');
      if (this.monitor) {
        this.monitor.stop();
      }
      process.exit(0);
    });
  }

  /**
   * 运行应用
   */
  async run() {
    try {
      await this.init();
      
      // 检查是否应该立即生成（用于测试）
      const args = process.argv.slice(2);
      if (args.includes('--generate') || args.includes('-g')) {
        await this.generateReport();
        return;
      }

      // 启动监控
      this.startMonitoring();
    } catch (error) {
      console.error('应用运行错误:', error);
      process.exit(1);
    }
  }
}

// 运行应用
if (require.main === module) {
  const app = new DailyReportApp();
  app.run();
}

module.exports = DailyReportApp;

