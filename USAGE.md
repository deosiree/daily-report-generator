# 使用说明

## 快速开始

### 1. 安装依赖

```bash
npm install
```

或使用提供的安装脚本：

```bash
scripts\install.bat
```

### 2. 配置

编辑 `config.json` 文件，配置你的工作信息：

```json
{
  "workStartTime": "09:00",
  "workEndTime": "17:30",
  "workDays": [1, 2, 3, 4, 5],
  "gitRepositories": [
    "C:/Users/huiyan/Documents/Repertory/christmas-tree",
    "C:/path/to/other/project"
  ],
  "reportOutputDir": "./reports",
  "screenshotDir": "./screenshots"
}
```

**配置说明**（关键字段）：
- `workStartTime`: 上班时间（如 "08:30"）
- `workEndTime`: 下班时间（超过此时间才会触发）
- `fuzzyTime`: 模糊时间（分钟），下班前该分钟内即可触发，默认 5
- `workDays`: 工作日数组，1=周一，2=周二，...，5=周五
- `overtimeStartWorkday`: 工作日加班开始时间，默认 "18:30"
- `overtimeStartWeekend`: 周末/法定节假日加班开始时间，默认 "11:00"
- `overtimeForm`: 加班申请表配置
  - `monthReportDir`: 月报目录，默认 "./reports/月报"
  - `templateFileName`: 模板文件名（如 "1月加班申请单.xls"）
  - `sheetName`: 工作表名，默认 "加班申请单"
  - `dateCol`: 日期列索引（0-based，B=1）
  - `startColPredict`/`endColPredict`: 预定起/止列
  - `startColActual`/`endColActual`: 实际起/止列
  - `dataStartRow`: 数据起始行（0-based）
- `gitRepositories`: Git仓库路径数组
- `reportOutputDir`: 报告基础目录，默认 `./reports`
  - 日报：`reports/日报/[年]年/[月]月/日报_YYYY-MM-DD.md`
  - 月报：`reports/月报/[年]年/月报_YYYY-MM.md`
- `screenshotDir`: 截图保存目录

### 3. 运行

#### 方式一：自动监控模式

```bash
npm start
```

程序会持续运行，监控系统事件（睡眠、息屏、关机），在17:30后检测到这些事件时自动生成日报。

#### 方式二：手动生成日报

```bash
node src/generateReport.js
```

支持 mock 当日上下班时间和日期，方便测试周末/节假日等场景：

```bash
# 模拟 2026-02-20 这一天，上班 08:00，下班 18:56
node src/generateReport.js --mockStart 08:00 --mockEnd 18:56 --mockDate 2026.02.20
```

带 `-lastmonth` 时，填完当月报表后，会额外清理上月报表中的上上月工时记录：

```bash
node src/generateReport.js -lastmonth
```

#### 方式三：手动生成月报（汇总当月所有日报）

```bash
# 生成本月月报
node src/generateMonthlyReport.js

# 或指定年月（例如：生成 2026-02 的月报）
node src/generateMonthlyReport.js 2026 2
```

## 功能说明

### 自动监控

程序会监控以下系统事件：
- 系统睡眠
- 屏幕锁定/息屏
- 系统关机

**触发条件**：
- 当前时间 >= 17:30
- 是工作日（周一到周五）
- 检测到系统事件

### Git提交记录

程序会自动扫描配置的Git仓库，收集当日（00:00至今）的所有提交记录，包括：
- 提交哈希
- 提交信息
- 作者
- 提交时间

### 测试截图

程序会自动收集 `screenshotDir` 目录下今日的所有截图文件（.png, .jpg）。

**如何截图**：
1. 使用 Windows 自带的截图工具（Win + Shift + S）
2. 保存到 `screenshots` 目录
3. 或使用提供的 PowerShell 脚本（见下文）

### 加班申请表

生成日报时，会自动在当月加班申请单中登记当日工时：
- **路径**：`reports/月报/{本月}月加班申请单.xlsx`
- **创建规则**：若当月加班申请表不存在，则从模板复制。**为保留样式**（合并单元格、加粗、居中、日期时间格式等），请将模板保存为 `.xlsx` 格式；若模板为 `1月加班申请单.xls`，可在同目录放置 `1月加班申请单.xlsx`，程序会优先使用
- **日期**：本日
- **起**：工作日 18:30，周末/法定节假日 11:00（可配置）
- **止**：实际下班时间 + 模糊时间（5 分钟）后向下取整到 0.5h 边界 +1 分钟

周末与法定节假日按整天加班计算，以 `overtimeStartWeekend` 为起点。

### 日报格式

生成的日报为 Markdown 格式，包含以下部分：
- 工作内容
- 代码提交记录
- 测试截图记录
- 遇到的问题
- 明日计划

## 快捷键截图设置

### 方法一：使用PowerShell脚本

1. 创建一个快捷方式指向 `scripts\screenshot.ps1`
2. 在任务计划程序中设置快捷键绑定
3. 或者手动运行：`powershell -ExecutionPolicy Bypass -File scripts\screenshot.ps1`

### 方法二：使用Windows截图工具

使用 Windows 自带的截图工具（Win + Shift + S），然后将截图保存到 `screenshots` 目录。

### 方法三：第三方截图工具

使用任何截图工具，只需确保截图保存到配置的 `screenshotDir` 目录即可。

## 开机自启动（可选）

### 方法一：任务计划程序

1. 打开"任务计划程序"
2. 创建基本任务
3. 触发器：当计算机启动时
4. 操作：启动程序
   - 程序：`node.exe`
   - 参数：`C:\path\to\daily-report-generator\src\index.js`
   - 起始于：`C:\path\to\daily-report-generator`

### 方法二：使用快捷方式

1. 创建 `start.bat` 文件：
```batch
@echo off
cd /d "C:\path\to\daily-report-generator"
start /min node src/index.js
```

2. 将 `start.bat` 放入启动文件夹：
   - Win + R
   - 输入 `shell:startup`
   - 将 `start.bat` 复制到此文件夹

## 故障排除

### 1. Git提交记录为空

- 检查配置的仓库路径是否正确
- 确认仓库是Git仓库（有.git目录）
- 确认今日有提交记录

### 2. 截图未被收集

- 确认截图保存在正确的目录
- 确认截图文件格式为 .png 或 .jpg
- 确认文件修改时间是今日

### 3. 监控未触发

- 确认当前时间 >= 17:30
- 确认是工作日
- 确认程序正在运行
- 查看控制台输出

### 4. PowerShell脚本执行失败

如果提示"禁止执行脚本"，运行：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## 示例

### 生成的日报示例

```markdown
# 工作日报 - 2024-12-21

**生成时间**: 2024-12-21 18:30:00
**工作时间**: 09:00 - 18:30

---

## 📋 工作内容

今日主要完成了以下工作：

- **christmas-tree**: 3 次提交

## 💻 代码提交

### 代码提交记录

#### 📁 christmas-tree

**路径**: `C:/Users/huiyan/Documents/Repertory/christmas-tree`

- **a1b2c3d** - 优化动画管理器
  - 作者: Your Name
  - 时间: 2024-12-21 14:30:00

## 🧪 测试记录

### 测试截图记录

共 2 张截图

- **screenshot_2024-12-21_15-30-00.png** (15:30:00)
  ![测试截图](./screenshots/screenshot_2024-12-21_15-30-00.png)

## ⚠️ 遇到的问题

（无）

## 📅 明日计划

- [ ] 完善手势识别功能
- [ ] 添加更多动画效果
```

## 注意事项

1. 程序需要在后台持续运行才能监控系统事件
2. 建议使用管理员权限运行以获得完整系统监控能力
3. 截图需要手动保存或使用快捷键，程序不会自动截图
4. 日报生成后可以手动编辑补充内容















