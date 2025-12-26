const fs = require('fs-extra');
const path = require('path');
const dayjs = require('dayjs');

/**
 * 工具函数集合
 */

/**
 * 格式化日期时间
 */
function formatDateTime(date = new Date(), format = 'YYYY-MM-DD HH:mm:ss') {
  return dayjs(date).format(format);
}

/**
 * 格式化日期
 */
function formatDate(date = new Date(), format = 'YYYY-MM-DD') {
  return dayjs(date).format(format);
}

/**
 * 判断是否在工作时间内
 */
function isWorkingHours(config) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTime = currentHour * 60 + currentMinute;

  const [endHour, endMinute] = config.workEndTime.split(':').map(Number);
  const endTime = endHour * 60 + endMinute;

  return currentTime >= endTime;
}

/**
 * 判断是否是工作日
 */
function isWorkDay(config) {
  const dayOfWeek = new Date().getDay();
  return config.workDays.includes(dayOfWeek);
}

/**
 * 确保目录存在
 */
async function ensureDir(dirPath) {
  await fs.ensureDir(dirPath);
}

/**
 * 读取JSON配置文件
 */
async function readConfig(configPath = './config.json') {
  try {
    const configStr = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(configStr);
  } catch (error) {
    console.error('读取配置文件失败:', error.message);
    throw error;
  }
}

/**
 * 写入文件
 */
async function writeFile(filePath, content) {
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * 获取目录下的所有文件（不递归）
 */
async function getFilesInDir(dirPath, extension = null) {
  try {
    const files = await fs.readdir(dirPath);
    let result = files.map(file => path.join(dirPath, file));

    if (extension) {
      result = result.filter(file => path.extname(file) === extension);
    }

    return result;
  } catch (error) {
    return [];
  }
}

/**
 * 递归获取目录下的所有文件（包括子目录）
 */
async function getFilesInDirRecursive(dirPath, extension = null) {
  const allFiles = [];

  async function scanDirectory(currentPath) {
    try {
      const items = await fs.readdir(currentPath);

      for (const item of items) {
        const itemPath = path.join(currentPath, item);
        const stats = await fs.stat(itemPath);

        if (stats.isDirectory()) {
          // 递归扫描子目录
          await scanDirectory(itemPath);
        } else if (stats.isFile()) {
          // 检查文件扩展名
          if (!extension || path.extname(itemPath) === extension) {
            allFiles.push(itemPath);
          }
        }
      }
    } catch (error) {
      // 忽略无法访问的目录
      console.warn(`无法访问目录: ${currentPath}`, error.message);
    }
  }

  try {
    await scanDirectory(dirPath);
  } catch (error) {
    console.warn(`扫描目录失败: ${dirPath}`, error.message);
  }

  return allFiles;
}

/**
 * 获取今日文件（按修改时间）
 */
function getTodayFiles(files) {
  const today = formatDate();
  const todayFiles = [];

  for (const file of files) {
    try {
      const stats = fs.statSync(file);
      const fileDate = formatDate(stats.mtime);

      if (fileDate === today) {
        todayFiles.push({
          path: file,
          name: path.basename(file),
          mtime: stats.mtime
        });
      }
    } catch (error) {
      // 忽略无法访问的文件
    }
  }

  return todayFiles.sort((a, b) => b.mtime - a.mtime);
}

/**
 * 计算工作时长
 */
function calculateWorkDuration(startTime, endTime, workStartTime = '09:00') {
  const [startHour, startMinute] = workStartTime.split(':').map(Number);
  const start = new Date();
  start.setHours(startHour, startMinute, 0, 0);

  const end = endTime || new Date();
  const duration = end - start;

  const hours = Math.floor(duration / (1000 * 60 * 60));
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));

  return `${hours}小时${minutes}分钟`;
}

/**
 * 计算上班时间和加班时间
 * @param {string} startTime - 上班时间，格式 "HH:mm"
 * @param {string} endTime - 下班时间，格式 "HH:mm"
 * @returns {Object} { morningHours: 上午时间, afternoonHours: 下午时间, workHours: 正常工作时间, overtimeHours: 加班时间, workHoursAll: 总工作时间 }
 */
function calculateWorkAndOvertimeHours(startTime, endTime) {
  // 解析时间字符串
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  // 转换为分钟数
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  // 固定时间点（分钟数）
  const morningEndMinutes = 12 * 60 + 30; // 12:30
  const afternoonStartMinutes = 13 * 60 + 30; // 13:30
  const overtimeStartMinutes = 18 * 60 + 30; // 18:30
  const afternoonMaxMinutes = 17 * 60 + 30; // 17:30（下午最晚4小时）

  // 计算上午时间：如果 endTime 早于 12:30，使用 endTime；否则使用 12:30
  // 先计算分钟差，然后转换为小时（精度0.5小时，使用floor：29分钟=0小时，59分钟=0.5小时）
  const actualMorningEndMinutes = Math.min(morningEndMinutes, endMinutes);
  const morningMinutesDiff = actualMorningEndMinutes - startMinutes;
  const morningHoursCalc = Math.floor(morningMinutesDiff / 30) * 0.5;
  const morningHours = Math.min(4, Math.max(0, morningHoursCalc));

  // 计算下午时间：如果 startTime 晚于 13:30，使用 startTime；否则使用 13:30
  // 先计算分钟差，然后转换为小时（精度0.5小时，使用floor：29分钟=0小时，59分钟=0.5小时）
  const actualAfternoonStartMinutes = Math.max(afternoonStartMinutes, startMinutes);
  const afternoonMinutesDiff = endMinutes - actualAfternoonStartMinutes;
  const afternoonHoursCalc = Math.floor(afternoonMinutesDiff / 30) * 0.5;
  const afternoonHours = Math.min(4, Math.max(0, afternoonHoursCalc));

  // 计算加班时间：max(0, (endTime - 18:30) / 30 * 0.5)
  let overtimeMinutesDiff = endMinutes - overtimeStartMinutes;
  if (overtimeMinutesDiff < 0) {
    overtimeMinutesDiff = 0;
  }
  const overtimeHours = Math.max(0, Math.floor(overtimeMinutesDiff / 30) * 0.5);

  // 正常工作时间 = 上午时间 + 下午时间
  const workHours = morningHours + afternoonHours;

  // 总工作时间 = 正常工作时间 + 加班时间
  const workHoursAll = workHours + overtimeHours;

  return {
    morningHours,
    afternoonHours,
    workHours,
    overtimeHours,
    workHoursAll
  };
}

/**
 * 读取今日添加的文字内容（notes 目录）
 * @param {string} notesDir - 文字保存目录
 * @returns {Array<{time:string, source:string, content:string}>}
 */
async function getTodayNotes(notesDir) {
  const notes = [];
  const today = formatDate();
  const todayDir = path.join(notesDir, today);

  try {
    if (!(await fs.pathExists(todayDir))) {
      return notes;
    }

    const files = await getFilesInDir(todayDir, '.txt');
    files.sort();

    for (const file of files) {
      try {
        const content = await fs.readFile(file, 'utf-8');
        const lines = content.split('\n');
        let time = '';
        let source = '';
        let text = '';
        let started = false;

        for (const line of lines) {
          if (line.startsWith('时间:')) {
            time = line.replace('时间:', '').trim();
          } else if (line.startsWith('来源:')) {
            source = line.replace('来源:', '').trim();
          } else if (line.startsWith('内容:')) {
            const part = line.replace('内容:', '').trim();
            if (part) text = part;
            started = true;
          } else if (started) {
            text += '\n' + line;
          }
        }

        if (text.trim()) {
          notes.push({ time, source, content: text });
        }
      } catch (error) {
        // 忽略单个文件读取失败
      }
    }
  } catch (error) {
    console.warn(`读取文字目录失败: ${notesDir}`, error.message);
  }

  return notes;
}

module.exports = {
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  ensureDir,
  readConfig,
  writeFile,
  getFilesInDir,
  getFilesInDirRecursive,
  getTodayFiles,
  calculateWorkDuration,
  calculateWorkAndOvertimeHours,
  getTodayNotes
};


