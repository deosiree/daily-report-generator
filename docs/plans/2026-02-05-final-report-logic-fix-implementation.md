# 最终月报生成逻辑缺陷修复实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 修复最终月报生成的三个逻辑缺陷：工作内容替换逻辑、项目标题工时显示、新项目添加功能。

**Architecture:** 
1. 使用已扩展的数据结构（按项目分组，`readWorkReference.js` 已实现）
2. 修改 `generateFinalReport.js` 以适配新数据结构并修复三个问题
3. 工作内容直接替换，不判断"暂时空着"
4. 项目标题工时支持小数，从新数据结构中读取
5. 添加新项目功能，从新数据结构中直接获取数据

**Tech Stack:** Node.js, ExcelJS, fs-extra, dayjs

---

## 当前状态

- ✅ `readWorkReference.js` 已实现新数据结构（按项目分组）
- ❌ `generateFinalReport.js` 仍使用旧数据结构，需要修复

---

## Task 1: 修复工作内容替换逻辑

**Files:**
- Modify: `src/monthlyReport/generateFinalReport.js:56-72`

**问题：**
- 当前代码只检查"暂时空着"，但初始月报中工作内容部分是空的
- 需要直接替换 `### 工作内容` 下的所有内容，直到下一个标题行

**实现步骤：**

**Step 1: 修改工作内容替换逻辑**

在 `generateFinalReport.js` 中，将第 56-72 行的代码替换为：

```javascript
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
```

**Step 2: 测试工作内容替换**

运行命令测试：
```bash
node src/generateMonthlyReport.js 2026 2 --final
```

检查生成的 `月报.md` 中：
- 有工作内容的项目：工作内容已正确替换
- 无工作内容的项目：保持空行

**Step 3: 提交**

```bash
git add src/monthlyReport/generateFinalReport.js
git commit -m "fix: 修复工作内容替换逻辑，直接替换不判断'暂时空着'"
```

---

## Task 2: 修复项目标题工时显示（支持小数 + 使用新数据结构）

**Files:**
- Modify: `src/monthlyReport/generateFinalReport.js:37-54`

**问题：**
1. 正则表达式只支持整数工时，不支持小数
2. 仍使用旧数据结构 `dailyExecution[date][currentProject]`
3. 需要改为使用新数据结构 `dailyExecution[currentProject]`

**实现步骤：**

**Step 1: 修改正则表达式支持小数**

将第 38 行的正则表达式从：
```javascript
const dateMatch = line.match(/^##\s+(\d{4}\/\d{2}\/\d{2})-(\d{2}:\d{2})-(\d{2}:\d{2})-(\d+)$/);
```

改为：
```javascript
const dateMatch = line.match(/^##\s+(\d{4}\/\d{2}\/\d{2})-(\d{2}:\d{2})-(\d{2}:\d{2})-(\d+(?:\.\d+)?)$/);
```

**Step 2: 修改工时查找逻辑使用新数据结构**

将第 45-49 行的代码从：
```javascript
// 查找该日期该项目的工时
let newHours = oldHours;
if (dailyExecution[date] && dailyExecution[date][currentProject] !== undefined) {
  newHours = dailyExecution[date][currentProject].toString();
}
```

改为：
```javascript
// 查找该日期该项目的工时（从新数据结构中查找）
let newHours = oldHours; // 默认使用总工时
if (dailyExecution[currentProject]) {
  const projectData = dailyExecution[currentProject].find(item => item.date === date);
  if (projectData && projectData.hours !== null && projectData.hours !== undefined) {
    newHours = projectData.hours.toString();
  }
}
```

**Step 3: 测试工时显示**

运行命令测试：
```bash
node src/generateMonthlyReport.js 2026 2 --final
```

检查生成的 `月报.md` 中：
- 项目标题中的工时支持小数（如 8.5）
- 有工时的项目：显示工作工时
- 无工时的项目：显示总工时

**Step 4: 提交**

```bash
git add src/monthlyReport/generateFinalReport.js
git commit -m "fix: 修复项目标题工时显示，支持小数并使用新数据结构"
```

---

## Task 3: 添加新项目功能

**Files:**
- Modify: `src/monthlyReport/generateFinalReport.js:15-88`

**问题：**
- 当前只处理初始月报中已有的项目
- 需要添加新项目（在 Excel 中有但初始月报中没有的项目）

**实现步骤：**

**Step 1: 在解析初始月报时记录所有项目**

在 `generateFinalReport` 函数开始处（第 24 行后）添加：
```javascript
const existingProjects = new Set();
```

在检测项目标题时（第 30-35 行），添加：
```javascript
const projectMatch = line.match(/^#\s+([^#\n]+)$/);
if (projectMatch) {
  currentProject = projectMatch[1].trim();
  // 排除特殊标题
  if (currentProject !== '工时统计' && currentProject !== '日报总结') {
    existingProjects.add(currentProject);
  }
  result.push(line);
  continue;
}
```

**Step 2: 在处理完初始月报后添加新项目**

在 `generateFinalReport` 函数中，在 `break;` 之前（第 75 行前）添加新项目处理逻辑：

```javascript
// 检测是否到达"# 日报总结"，如果是则停止处理
if (line.trim() === '# 日报总结') {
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
  
  break;
}
```

**Step 3: 测试新项目添加**

运行命令测试：
```bash
node src/generateMonthlyReport.js 2026 2 --final
```

检查生成的 `月报.md` 中：
- 新项目已添加到最终月报
- 新项目的日期、起止时间、工时正确
- 新项目的工作内容从"内容参考"中读取

**Step 4: 提交**

```bash
git add src/monthlyReport/generateFinalReport.js
git commit -m "feat: 添加新项目功能，支持从 Excel 中添加初始月报中没有的项目"
```

---

## Task 4: 验证完整流程

**Files:**
- Test: 完整月报生成流程

**步骤：**

**Step 1: 生成初始月报**

```bash
node src/generateMonthlyReport.js 2026 2
```

**Step 2: 编辑工作内容参考.xlsx**

手动填写：
- "每日执行"工作表中的"工作任务x(工时)"列
- "内容参考"工作表中的"工作内容"列
- 可选：添加新项目的工时和工作内容

**Step 3: 生成最终月报**

```bash
node src/generateMonthlyReport.js 2026 2 --final
```

**Step 4: 验证最终月报**

检查 `reports/月报/2026年/2月/月报.md`：
- ✅ 工作内容已正确替换（不判断"暂时空着"）
- ✅ 项目标题工时支持小数，且使用工作工时
- ✅ 新项目已添加（如果有）
- ✅ 所有项目的日期、起止时间、工时正确
- ✅ "# 日报总结"部分已删除

**Step 5: 提交**

```bash
git add reports/月报/
git commit -m "test: 验证最终月报生成完整流程"
```

---

## 总结

**完成的任务：**
1. ✅ 修复工作内容替换逻辑
2. ✅ 修复项目标题工时显示（支持小数 + 使用新数据结构）
3. ✅ 添加新项目功能
4. ✅ 验证完整流程

**关键修改：**
- `generateFinalReport.js` 适配新数据结构
- 工作内容直接替换，不判断"暂时空着"
- 项目标题工时支持小数，从新数据结构中读取
- 新项目从新数据结构中直接获取，无需多次遍历

**测试要点：**
- 工作内容替换（有/无内容）
- 工时显示（整数/小数，有/无工时）
- 新项目添加（有/无工作内容，多个日期）

---

**计划完成日期**：2026-02-05  
**计划者**：AI Assistant  
**预计完成时间**：一次对话（4 个任务，每个任务 2-5 分钟）
