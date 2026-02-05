/**
 * 最终月报生成模块
 * 基于初始月报和 Excel 数据生成最终月报
 */

const fs = require('fs-extra');

/**
 * 生成最终月报
 * @param {string} initialReportPath 初始月报文件路径
 * @param {Object} workReferenceData 工作内容参考数据
 * @param {string} outputPath 输出文件路径
 * @returns {Promise<string>} 生成的最终月报文件路径
 */
async function generateFinalReport(initialReportPath, workReferenceData, outputPath) {
  // 读取初始月报内容
  let finalContent = await fs.readFile(initialReportPath, 'utf-8');
  
  const { dailyExecution, contentReference } = workReferenceData;
  
  // 按行处理，更精确地匹配和替换
  const lines = finalContent.split('\n');
  const result = [];
  let currentProject = null;
  const existingProjects = new Set();
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // 检测项目标题：以 # 开头，但不是 ## 或 ###
    const projectMatch = line.match(/^#\s+([^#\n]+)$/);
    if (projectMatch) {
      currentProject = projectMatch[1].trim();
      // 如果检测到"# 日报总结"，停止处理
      if (currentProject === '日报总结') {
        // 在处理完初始月报后，添加新项目
        // 收集所有项目（排除"工时统计"）
        const allProjects = new Set();
        Object.keys(dailyExecution).forEach(projectName => {
          if (projectName !== "工时统计") {
            allProjects.add(projectName);
          }
        });
        Object.keys(contentReference).forEach(projectName => {
          allProjects.add(projectName);
        });
        
        // 找出新项目
        const newProjects = Array.from(allProjects).filter(project => !existingProjects.has(project));
        
        // 为新项目生成内容
        newProjects.forEach(projectName => {
          // 直接使用 dailyExecution[projectName]，已经按日期组织好
          const projectDates = dailyExecution[projectName] || [];
          
          if (projectDates.length === 0) {
            return; // 如果没有日期数据，跳过
          }
          
          // 生成项目内容
          result.push(`# ${projectName}\n\n`);
          
          projectDates.forEach(dateData => {
            const dateFormatted = dateData.date.replace(/-/g, '/');
            // 使用工作工时，如果不存在则使用总工时（从"工时统计"中查找）
            let hours = dateData.hours;
            if (hours === null || hours === undefined) {
              const totalHoursData = dailyExecution["工时统计"].find(item => item.date === dateData.date);
              hours = totalHoursData ? totalHoursData.totalHours : 0;
            }
            
            result.push(`## ${dateFormatted}-${dateData.startTime}-${dateData.endTime}-${hours}\n\n`);
            result.push(`### 推送\n\n`);
            result.push(`### 工作内容\n`);
            if (contentReference[projectName]) {
              result.push(`${contentReference[projectName]}\n`);
            }
            result.push(`\n`);
          });
        });
        
        break; // 不添加"# 日报总结"这一行，直接退出
      }
      // 排除特殊标题
      if (currentProject !== '工时统计') {
        existingProjects.add(currentProject);
      }
      result.push(line);
      continue;
    }
    
    // 检测日期标题：## 2026/02/03-08:30-20:30-10 或 8.5
    const dateMatch = line.match(/^##\s+(\d{4}\/\d{2}\/\d{2})-(\d{2}:\d{2})-(\d{2}:\d{2})-(\d+(?:\.\d+)?)$/);
    if (dateMatch && currentProject) {
      const date = dateMatch[1].replace(/\//g, '-'); // 转换为 YYYY-MM-DD
      const startTime = dateMatch[2];
      const endTime = dateMatch[3];
      const oldHours = dateMatch[4]; // 总工时（从初始月报中读取）
      
      // 查找该日期该项目的工时（从新数据结构中查找）
      let newHours = oldHours; // 默认使用总工时
      if (dailyExecution[currentProject]) {
        const projectData = dailyExecution[currentProject].find(item => item.date === date);
        if (projectData && projectData.hours !== null && projectData.hours !== undefined) {
          newHours = projectData.hours.toString();
        }
      }
      
      // 更新日期标题
      result.push(`## ${dateMatch[1]}-${startTime}-${endTime}-${newHours}`);
      continue;
    }
    
    // 检测工作内容部分
    if (line.trim() === '### 工作内容' && currentProject) {
      result.push(line);
      
      // 查找下一个标题行（###、## 或 #）
      let nextTitleIndex = i + 1;
      while (nextTitleIndex < lines.length) {
        const nextLine = lines[nextTitleIndex];
        if (nextLine.match(/^#{1,3}\s+/)) {
          break;
        }
        nextTitleIndex++;
      }
      
      // 如果有工作内容，替换；否则保持原样
      if (contentReference[currentProject]) {
        result.push(contentReference[currentProject]);
        // 跳过原来的内容（从 i+1 到 nextTitleIndex-1）
        i = nextTitleIndex - 1;
      } else {
        // 保持原样，继续处理下一行
      }
      continue;
    }
    
    // 其他行直接添加
    result.push(line);
  }
  
  finalContent = result.join('\n');
  
  // 保存最终月报
  await fs.writeFile(outputPath, finalContent, 'utf-8');
  
  return outputPath;
}

module.exports = {
  generateFinalReport
};
