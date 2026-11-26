const { readConfig, ensureDir, formatDateTime, formatDate, getTodayNotes } = require('./utils');
const { filterCommitsByRepo, DEFAULT_ALLOWED_AUTHORS } = require('./utils/authorFilter');
const gitCollector = require('./gitCollector');
const ScreenshotManager = require('./screenshot');
const ReportGenerator = require('./reportGenerator');
const { fillOvertimeForm, clearLastMonthReportOfOlderRecords } = require('./overtimeForm');
const path = require('path');
const { DIR_NOTES } = require('./constants');

/**
 * 主程序入口
 */
class DailyReportApp {
  constructor() {
    this.config = null;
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
   * 生成并保存日报及有加班时对应的申请记录。
   * @param {Object} options - 日期与时间模拟选项
   * @returns {Promise<string>} 已保存的日报路径
   */
  async generateReport(options = {}) {
    console.log('开始生成日报...\n');

    // 处理 mock 参数
    let targetDate = new Date();
    if (options.mockDate) {
      const normalized = String(options.mockDate).replace(/[./]/g, '-');
      const parsed = new Date(`${normalized}T00:00:00`);
      if (!isNaN(parsed.getTime())) {
        targetDate = parsed;
      }
    }

    // 只有在明确传入 mockStart 时才使用，否则让 calculateWorkHours 根据日期类型自动确定
    const workStartTime = options.mockStart || undefined;
    const workEndTime = options.mockEnd || (options.mockDate ? this.config.workEndTime : formatDateTime(targetDate, 'HH:mm'));
    const generatedAt = options.mockDate
      ? `${formatDate(targetDate, 'YYYY-MM-DD')} ${String(workEndTime).slice(0, 5)}:00`
      : formatDateTime(targetDate);

    // 收集Git提交记录
    console.log('正在收集Git提交记录...');
    const rawCommitsByRepo = await gitCollector.collectAllRepos(this.config.gitRepositories, targetDate);
    const allowedAuthors = this.config.monthlyDailySum?.allowedAuthors || DEFAULT_ALLOWED_AUTHORS;
    const commitsByRepo = filterCommitsByRepo(rawCommitsByRepo, allowedAuthors);
    console.log(`收集到 ${rawCommitsByRepo.length} 个仓库的原始提交，白名单过滤后 ${commitsByRepo.length} 个仓库有待写入日报\n`);

    // 收集截图
    console.log('正在收集测试截图...');
    const screenshots = await this.screenshotManager.getTodayScreenshots(targetDate);
    console.log(`收集到 ${screenshots.length} 张截图\n`);

    // 收集文字内容
    const notesDir = path.join(process.cwd(), DIR_NOTES);
    const notes = await getTodayNotes(notesDir, targetDate);

    // 生成日报内容
    console.log('正在生成日报内容...');
    const reportContent = this.reportGenerator.generateReport({
      workStartTime,
      workEndTime,
      commitsByRepo,
      screenshots,
      notes,
      targetDate,
      reportDate: formatDate(targetDate, 'YYYY-MM-DD'),
      generatedAt
    });

    // 保存日报
    const reportPath = await this.reportGenerator.saveReport(reportContent, null, targetDate);
    console.log(`\n✅ 日报生成完成: ${reportPath}\n`);

    // 填写加班申请表
    try {
      const overtimePath = await fillOvertimeForm(this.config, workEndTime, targetDate);
      if (overtimePath) {
        console.log(`✅ 加班申请表已更新: ${overtimePath}\n`);
      } else {
        console.log('今日无加班，未新增加班申请记录\n');
      }

      if (process.argv.includes('-lastmonth')) {
        await clearLastMonthReportOfOlderRecords(this.config);
      }
    } catch (err) {
      console.warn('⚠️ 加班申请表填写失败:', err.message);
    }

    this.reportGenerated = true;
    return reportPath;
  }
}

module.exports = DailyReportApp;















