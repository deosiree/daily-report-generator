/**
 * 项目数据聚合模块
 * 将所有日报中的项目数据按项目名称聚合，并按首次出现顺序排序
 */

/**
 * 聚合项目数据
 * @param {Array} dailyReports 解析后的日报数据数组
 * @returns {Object} 聚合后的数据结构
 */
function aggregateProjects(dailyReports) {
  const projectMap = new Map(); // 项目名称 -> 项目数据
  const projectFirstAppearance = new Map(); // 项目名称 -> 首次出现的日期索引
  const dailySummaries = [];
  
  // 遍历所有日报
  dailyReports.forEach((report, reportIndex) => {
    // 记录日报总结
    dailySummaries.push({
      date: report.date,
      workStartTime: report.workStartTime,
      workEndTime: report.workEndTime,
      totalWorkHours: report.totalWorkHours,
      screenshots: report.screenshots || [],
      notes: report.notes || []
    });
    
    // 处理每个项目
    report.projects.forEach((project, projectIndex) => {
      const projectName = project.name;
      
      // 记录项目首次出现的位置（按日期顺序，同一日期内按项目顺序）
      if (!projectFirstAppearance.has(projectName)) {
        projectFirstAppearance.set(projectName, {
          reportIndex,
          projectIndex
        });
      }
      
      // 初始化项目数据
      if (!projectMap.has(projectName)) {
        projectMap.set(projectName, {
          name: projectName,
          dates: []
        });
      }
      
      // 添加该日期的项目数据
      const projectData = projectMap.get(projectName);
      projectData.dates.push({
        date: report.date,
        workStartTime: report.workStartTime,
        workEndTime: report.workEndTime,
        totalWorkHours: report.totalWorkHours,
        commits: project.commits || []
      });
    });
  });
  
  // 按首次出现顺序排序项目
  const projects = Array.from(projectMap.values()).sort((a, b) => {
    const aFirst = projectFirstAppearance.get(a.name);
    const bFirst = projectFirstAppearance.get(b.name);
    
    // 先按报告索引排序
    if (aFirst.reportIndex !== bFirst.reportIndex) {
      return aFirst.reportIndex - bFirst.reportIndex;
    }
    
    // 同一报告内按项目索引排序
    return aFirst.projectIndex - bFirst.projectIndex;
  });
  
  // 对每个项目内的日期进行排序
  projects.forEach(project => {
    project.dates.sort((a, b) => a.date.localeCompare(b.date));
  });
  
  return {
    projects,
    dailySummaries
  };
}

module.exports = {
  aggregateProjects
};
