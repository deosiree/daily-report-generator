const fs = require('fs-extra');
const path = require('path');
const {
  FILE_ENCODING,
  TEXT_EXTENSIONS
} = require('../constants');
const { stripBom } = require('./textUtils');

/**
 * 确保目录存在
 */
async function ensureDir(dirPath) {
  await fs.ensureDir(dirPath);
}

/**
 * 读取JSON配置文件
 * @param {string} [configPath='./config.json'] 配置文件路径
 * @returns {Promise<Object>} 解析后的配置对象
 */
async function readConfig(configPath = './config.json') {
  try {
    const configStr = stripBom(await fs.readFile(configPath, FILE_ENCODING));
    const config = JSON.parse(configStr);
    const localConfigPath = path.join(path.dirname(configPath), 'config.local.json');
    const localConfig = await fs.readJson(localConfigPath).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });

    if (localConfig === undefined) return config;
    if (!Array.isArray(localConfig?.gitRepositories)) {
      throw new TypeError(`${localConfigPath} 的 gitRepositories 必须是数组`);
    }

    return { ...config, gitRepositories: localConfig.gitRepositories };
  } catch (error) {
    console.error('读取配置文件失败:', error.message);
    throw error;
  }
}

/**
 * 写入文件
 * @param {string} filePath 输出文件路径
 * @param {string} content 写入内容
 * @returns {Promise<void>} 文件写入完成
 */
async function writeFile(filePath, content) {
  await fs.ensureDir(path.dirname(filePath));
  const bom = '\uFEFF';
  const output = content.startsWith(bom) ? content : `${bom}${content}`;
  await fs.writeFile(filePath, output, FILE_ENCODING);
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
          await scanDirectory(itemPath);
        } else if (stats.isFile()) {
          if (!extension || path.extname(itemPath) === extension) {
            allFiles.push(itemPath);
          }
        }
      }
    } catch (error) {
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
function getTodayFiles(files, targetDate = new Date()) {
  const dayjs = require('dayjs');
  const today = dayjs(targetDate).format('YYYY-MM-DD');
  const todayFiles = [];

  for (const file of files) {
    try {
      const stats = fs.statSync(file);
      const fileDate = dayjs(stats.mtime).format('YYYY-MM-DD');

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
 * 读取今日添加的文字内容
 */
async function getTodayNotes(notesDir, targetDate = new Date()) {
  const notes = [];
  const dayjs = require('dayjs');
  const today = dayjs(targetDate).format('YYYY-MM-DD');
  const todayDir = path.join(notesDir, today);

  try {
    if (!(await fs.pathExists(todayDir))) {
      return notes;
    }

    const files = await getFilesInDir(todayDir, TEXT_EXTENSIONS[0]);
    files.sort();

    for (const file of files) {
      try {
        const content = await fs.readFile(file, FILE_ENCODING);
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
  ensureDir,
  readConfig,
  writeFile,
  getFilesInDir,
  getFilesInDirRecursive,
  getTodayFiles,
  getTodayNotes
};
