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
  calculateWorkDuration
};


