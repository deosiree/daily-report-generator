/**
 * 用过滤后的 projects 重写日报中的「代码提交」区块（保持其余 Markdown 不变）
 */

function renderCodeSubmitSectionFromProjects(projects) {
  if (!projects || projects.length === 0) {
    return '## 💻 代码提交\n\n**今日无代码提交**\n\n';
  }

  let md = '## 💻 代码提交\n\n### 代码提交记录\n\n';
  for (const p of projects) {
    const repoPath = typeof p.path === 'string' && p.path ? p.path : p.name;
    md += `#### 📁 ${p.name}\n\n`;
    md += `**路径**: \`${repoPath}\`\n\n`;

    for (const c of p.commits || []) {
      const hash = c.hash != null && String(c.hash).trim() ? String(c.hash).trim() : '-------';
      md += `- **${hash}** - ${c.message || ''}\n`;
      if (c.author) {
        md += `  - 作者: ${c.author}\n`;
      }
      if (c.date) {
        md += `  - 时间: ${c.date}\n`;
      }
      md += '\n';
    }
  }
  return md;
}

/**
 * 替换日报 Markdown 中的代码提交部分
 * 
 * @param {string} markdown - 原始的日报 Markdown 字符串
 * @param {Array} projects - 项目列表，用于生成新的代码提交内容
 * @returns {string} 替换后的 Markdown 字符串。如果未找到代码提交部分，则返回原始字符串
 */
function replaceDailyReportCodeSection(markdown, projects) {
  // 生成新的代码提交部分内容，并确保末尾只有一个换行符
  const replacement = `${renderCodeSubmitSectionFromProjects(projects).trimEnd()}\n`;

  // 匹配“## 💻 代码提交”章节，直到下一个二级标题（##）之前
  const withNextSection = /##\s*💻\s*代码提交[\s\S]*?(?=\n##\s)/;
  if (withNextSection.test(markdown)) {
    return markdown.replace(withNextSection, replacement);
  }

  // 匹配“## 💻 代码提交”章节直到文本末尾（即后面没有其他二级标题）
  const toEnd = /##\s*💻\s*代码提交[\s\S]*$/;
  if (toEnd.test(markdown)) {
    return markdown.replace(toEnd, replacement.trimEnd());
  }

  // 如果未找到任何匹配的代码提交部分，返回原始 Markdown
  return markdown;
}

module.exports = {
  renderCodeSubmitSectionFromProjects,
  replaceDailyReportCodeSection
};
