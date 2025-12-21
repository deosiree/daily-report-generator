const { exec } = require('child_process');
const { promisify } = require('util');
const { isWorkingHours, isWorkDay } = require('./utils');

const execAsync = promisify(exec);

/**
 * Windows系统事件监控器
 */
class SystemMonitor {
  constructor(onSystemEvent) {
    this.onSystemEvent = onSystemEvent;
    this.isMonitoring = false;
    this.checkInterval = null;
  }

  /**
   * 启动监控
   */
  start(config) {
    if (this.isMonitoring) {
      console.log('监控已在运行中');
      return;
    }

    this.isMonitoring = true;
    console.log('系统监控已启动...');

    // 监听PowerShell事件
    this.monitorWithPowerShell(config);
    
    // 备用方案：轮询检查
    this.startPolling(config);
  }

  /**
   * 使用PowerShell监控系统事件
   */
  monitorWithPowerShell(config) {
    // PowerShell脚本监控系统事件
    const psScript = `
      Register-WmiEvent -Query "SELECT * FROM Win32_PowerManagementEvent" -Action {
        $eventType = $Event.SourceEventArgs.NewEvent.EventType
        Write-Host "SystemEvent:$eventType"
      }
      
      Register-WmiEvent -Query "SELECT * FROM Win32_ComputerShutdownEvent" -Action {
        Write-Host "SystemEvent:Shutdown"
      }
      
      Register-WmiEvent -Query "SELECT * FROM Win32_ComputerSystemEvent WHERE EventType = 4" -Action {
        Write-Host "SystemEvent:Sleep"
      }
      
      # 保持脚本运行
      while ($true) {
        Start-Sleep -Seconds 10
      }
    `;

    const ps = exec(`powershell -Command "${psScript}"`, (error, stdout, stderr) => {
      if (error) {
        console.error('PowerShell监控错误:', error.message);
      }
    });

    ps.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes('SystemEvent:')) {
        const eventType = output.split('SystemEvent:')[1]?.trim();
        this.handleSystemEvent(eventType, config);
      }
    });

    ps.stderr.on('data', (data) => {
      console.error('PowerShell错误:', data.toString());
    });

    this.psProcess = ps;
  }

  /**
   * 轮询检查（备用方案）
   */
  startPolling(config) {
    // 每30秒检查一次系统状态
    this.checkInterval = setInterval(() => {
      this.checkSystemState(config);
    }, 30000);
  }

  /**
   * 检查系统状态
   */
  async checkSystemState(config) {
    try {
      // 检查是否应该触发日报生成
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      // 只在17:30之后检查
      if (currentHour < 17 || (currentHour === 17 && currentMinute < 30)) {
        return;
      }

      // 检查是否是工作日
      if (!isWorkDay(config)) {
        return;
      }

      // 检查屏幕是否锁定（通过检查锁屏进程）
      const isLocked = await this.checkScreenLocked();
      
      if (isLocked) {
        console.log('检测到屏幕锁定，准备生成日报...');
        await this.triggerReport(config);
      }
    } catch (error) {
      console.error('检查系统状态失败:', error.message);
    }
  }

  /**
   * 检查屏幕是否锁定
   */
  async checkScreenLocked() {
    try {
      // 在Windows上，可以通过检查logonui.exe进程来判断
      const { stdout } = await execAsync('tasklist /FI "IMAGENAME eq logonui.exe"');
      return stdout.includes('logonui.exe');
    } catch (error) {
      return false;
    }
  }

  /**
   * 处理系统事件
   */
  handleSystemEvent(eventType, config) {
    console.log(`检测到系统事件: ${eventType}`);

    // 检查是否在工作时间之后
    if (!isWorkingHours(config)) {
      console.log('未到下班时间，跳过日报生成');
      return;
    }

    // 检查是否是工作日
    if (!isWorkDay(config)) {
      console.log('非工作日，跳过日报生成');
      return;
    }

    // 触发日报生成
    this.triggerReport(config);
  }

  /**
   * 触发日报生成
   */
  async triggerReport(config) {
    if (this.reportGenerated) {
      console.log('今日日报已生成，跳过');
      return;
    }

    this.reportGenerated = true;
    console.log('开始生成日报...');

    if (this.onSystemEvent) {
      await this.onSystemEvent();
    }
  }

  /**
   * 停止监控
   */
  stop() {
    this.isMonitoring = false;
    
    if (this.psProcess) {
      this.psProcess.kill();
    }

    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    console.log('系统监控已停止');
  }
}

module.exports = SystemMonitor;

