/**
 * 手动抓取当前剪贴板文字并保存到 notes
 * 过滤条件：
 * 1. 不是超链接/文件路径/图片数据
 * 2. 长度 <= 100 字符
 * 3. 去掉富文本超链接 [abc]{http://xxx} -> abc
 * 4. 完全重复的文字不再记录
 *
 * 用法：node scripts/clipboard-once.js
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs-extra');
const path = require('path');
const { readConfig, formatDate, formatDateTime, getFilesInDir } = require('../src/utils');

const execAsync = promisify(exec);

// 去掉富文本超链接，只保留可见文字
function stripRichLinks(text) {
  if (!text) return text;
  return text.replace(/\[([^\]]+)\]\{\s*[^}]+\s*\}/g, '$1');
}

// 过滤：链接/文件路径/图片/超长/空
function isValidText(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (trimmed.length > 100) return false;

  const urlPattern = /^(https?|ftp):\/\/|www\.|mailto:|file:\/\/|tel:/i;
  if (urlPattern.test(trimmed)) return false;

  const windowsPathPattern = /^[A-Za-z]:\\|^\\\\|.*\\[^\\]+\.([A-Za-z0-9]+)$/;
  const unixPathPattern = /^\/[^\/]+/;
  if (windowsPathPattern.test(trimmed) || unixPathPattern.test(trimmed)) return false;

  // base64 图片或超长纯 base64
  if (/^data:image\//.test(trimmed)) return false;
  if (trimmed.length > 1000 && /^[A-Za-z0-9+/=\s]+$/.test(trimmed)) return false;

  return true;
}

function normalize(text) {
  return text.trim().replace(/\s+/g, ' ');
}

async function loadTodayNotes(todayDir) {
  const seen = new Set();
  if (!(await fs.pathExists(todayDir))) return seen;
  const files = await getFilesInDir(todayDir, '.txt');
  for (const file of files) {
    try {
      const content = await fs.readFile(file, 'utf-8');
      const lines = content.split('\n');
      let text = '';
      let started = false;
      for (const line of lines) {
        if (line.startsWith('内容:')) {
          const part = line.replace('内容:', '').trim();
          if (part) text = part;
          started = true;
        } else if (started) {
          text += '\n' + line;
        }
      }
      if (text.trim()) seen.add(normalize(text));
    } catch (e) {
      // ignore single file
    }
  }
  return seen;
}

async function main() {
  console.log('=== 手动抓取剪贴板文字 ===');
  try {
    const config = await readConfig();
    const projectRoot = process.cwd();
    const notesDir = path.join(projectRoot, 'notes');
    const today = formatDate();
    const todayDir = path.join(notesDir, today);
    await fs.ensureDir(todayDir);

    // 获取剪贴板文本（强制 PowerShell 以 UTF-8 输出）
    let { stdout } = await execAsync(
      'powershell -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-Clipboard -Format Text"',
      { encoding: 'utf-8', timeout: 2000 }
    );
    let text = stdout || '';
    text = stripRichLinks(text).replace(/\r\n/g, '\n').trim();

    if (!isValidText(text)) {
      console.log('⚠️ 剪贴板内容不符合条件（为空/超长/链接/路径/图片）');
      return;
    }

    // 去重
    const seen = await loadTodayNotes(todayDir);
    const key = normalize(text);
    if (seen.has(key)) {
      console.log('ℹ️ 此文本已记录过，跳过。');
      return;
    }

    // 保存
    const filename = `clipboard_${Date.now()}.txt`;
    const filePath = path.join(todayDir, filename);
    const content = `时间: ${formatDateTime()}\n来源: 剪贴板\n内容: ${text}`;
    await fs.writeFile(filePath, content, 'utf-8');

    console.log(`✅ 已保存到: ${filePath}`);
  } catch (error) {
    console.error('❌ 执行失败:', error.message);
    process.exit(1);
  }
}

main();

