/**
 * 清理提交信息中的终端控制字符（如 bracketed paste 的 ESC[200~）
 * @param {string} message 原始提交信息
 * @returns {string} 清理后的提交信息
 */
function sanitizeCommitMessage(message) {
  if (!message) {
    return '';
  }

  return String(message)
    .replace(/\u001b\[[0-9;]*[~a-zA-Z]/g, '')
    .replace(/\[[0-9]+~/g, '')
    .replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, '')
    .replace(/\u001b[PX^_][^\u001b]*/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim();
}

/**
 * 去除 UTF-8 BOM，便于读取带 BOM 的文件
 * @param {string} content 原始文本
 * @returns {string} 去除 BOM 后的文本
 */
function stripBom(content) {
  if (!content) {
    return '';
  }
  return content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;
}

module.exports = {
  sanitizeCommitMessage,
  stripBom
};
