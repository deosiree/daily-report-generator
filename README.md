# 日报自动生成工具

一个自动化工具，可以在下班时（17:30后）自动生成当日工作日报，记录代码提交、测试截图等信息。

## ✨ 功能特性

- ✅ **自动监控系统事件**：监控睡眠、息屏、关机等系统事件
- ✅ **智能时间判断**：仅在17:30后触发，避免误触发
- ✅ **自动Git收集**：扫描配置的Git仓库，自动收集当日提交记录
- ✅ **截图自动整理**：收集当日的测试截图，支持PNG/JPG格式
- ✅ **格式化日报生成**：生成专业的Markdown格式日报
- ✅ **周报聚合生成**：基于已有日报自动生成上一个完整自然周的周报
- ✅ **工作日过滤**：仅在工作日（周一到周五）触发
- ✅ **手动生成支持**：支持手动触发生成日报，方便测试和使用

## 📦 安装

### 前置要求

- Node.js (v14 或更高版本)
- Git (已配置用户信息)
- Windows 操作系统

### 安装步骤

1. **克隆或下载项目**

2. **安装依赖**
   ```bash
   npm install
   ```
   
   或使用提供的安装脚本：
   ```bash
   scripts\install.bat
   ```

3. **配置项目**

   编辑 `config.json` 文件，配置你的工作信息：

   ```json
   {
     "workStartTime": "09:00",
     "workEndTime": "17:30",
     "workDays": [1, 2, 3, 4, 5],
     "gitRepositories": [
       "C:/Users/huiyan/Documents/Repertory/christmas-tree",
       "C:/path/to/your/project2"
     ],
     "reportOutputDir": "./reports",
     "screenshotDir": "./screenshots"
   }
   ```

    **配置说明**：
    - `workStartTime`: 上班时间（例如 "09:00"）
    - `workEndTime`: 下班时间（例如 "17:30"），超过此时间才会触发
    - `fuzzyTime`: 模糊时间（分钟），默认5分钟。允许在实际下班时间之前的几分钟内打卡（详见下方"模糊时间设置"）
    - `workDays`: 工作日数组，1=周一，2=周二，...，5=周五
   - `gitRepositories`: Git仓库路径数组，支持多种配置方式：
     - 可以直接配置某个项目的路径（该路径本身是 Git 仓库）
     - 也可以配置一个**根目录**（程序会递归扫描其后代目录中的 Git 仓库）
   - `gitRepositories`: Git 仓库路径数组，可以是：
     - 单个项目路径，例如：`C:/Users/huiyan/Documents/Repertory/my-project`
     - 一个根目录，例如：`C:/Users/huiyan/Documents/Repertory`（程序会递归扫描该目录下所有后代目录中的 Git 仓库）
     - 如果你只关心少数几个项目，优先直接配置这些项目路径；根目录过大时，扫描耗时会明显增加
     - 程序会自动去重；同一个仓库既被根目录扫描到、又被手动写进数组，也只会统计一次
    - `reportOutputDir`: 日报输出目录（相对路径）
    - `screenshotDir`: 截图保存目录（相对路径）

### 模糊时间设置

模糊时间用于允许在实际下班时间之前的几分钟内打卡。例如：

- **下班时间**: 17:30
- **模糊时间**: 5 分钟
- **实际触发时间**: 17:25 及之后即可触发日报生成

**配置方式**：在 `config.json` 中添加：
```json
{
  "fuzzyTime": 5
}
```

如果未配置，默认使用 5 分钟。

**注意事项**：
- 模糊时间会同时影响"下班打卡"的时间判断 **以及** 工时计算
- 计算工作时长时，使用**应用模糊规则后的下班时间**（即：实际下班时间 + 模糊时间 → 向下取整到 0.5 小时边界 → +1 分钟）
- 日报中展示的“时间区间”结束时间与工时数值保持一致，均基于模糊后的下班时间（与加班申请表规则一致）

## 🚀 使用方法

> 说明：当前版本 **不再使用后台自动监控**，所有日报生成都采用“显式触发”的方式，更稳定、可控。

### 方式一：手动生成日报（最简单）

在项目根目录执行：

```bash
npm start
```

等同于：

```bash
node src/generateReport.js
```

也支持回填历史日报：

```bash
node src/generateReport.js --mockDate 2026-04-24
```

`--mockDate` 会统一驱动日报标题、文件名、Git 提交、截图、文字记录和加班申请表日期，不再只是修改文件名和工时。

回填时的行为说明：

- Git 提交按 `mockDate` 对应的自然日统计，即 `00:00` 到次日 `00:00`
- 截图按文件修改时间 `mtime` 匹配 `mockDate`
- 文字记录按 `notes/YYYY-MM-DD/` 目录读取
- 未显式传 `--mockEnd` 时，历史回填默认使用 `config.json` 中的 `workEndTime`

适用场景：
- 下班时手动生成日报
- 任何时间想临时看一下当日日报
- 回填某一天遗漏或错误的历史日报

### 方式一补充：生成周报

在项目根目录执行：

```bash
npm run weekly
```

等同于：

```bash
node src/generateWeeklyReport.js
```

默认行为：

- 以上海时区计算“上一个完整自然周（周一到周日）”
- 数据来源是该周内已有的 `日报_YYYY-MM-DD.md`
- 输出路径为“当周起始日所在月份”的日报目录
- 文件名格式为 `周报_YYYY-MM-DD_YYYY-MM-DD.md`

示例：

- 若在 `2026-04-27` 运行，则生成 `2026-04-20 ~ 2026-04-26` 的周报
- 输出文件路径为 `reports/2026年/4月/日报/周报_2026-04-20_2026-04-26.md`

### 方式二：自定义“锁屏并生成日报”快捷键（推荐）

如果系统监控方式在你的环境下无法可靠捕捉锁屏事件，可以使用**显式调用脚本**的方式，把“生成日报”和“锁屏”绑在同一个快捷键上，效果更稳定。

1. 使用脚本（已提供）：

```bash
scripts\lock-and-report.bat
```

2. 配置方法：

- 为 `scripts\lock-and-report.bat` 创建桌面快捷方式
- 在快捷方式属性中设置快捷键（如 `Ctrl+Alt+L`）
- 以后按下这个快捷键时，脚本会执行：
  1. `node src/generateReport.js` 先生成当日日报
  2. 调用 `rundll32.exe user32.dll,LockWorkStation` 锁定屏幕

3. 优势：

- ✅ 不依赖复杂的系统事件监听（兼容性更好）
- ✅ 每次你主动锁屏时，都能**确定**触发日报生成
- ✅ 日志输出直接在终端窗口中可见，方便排查问题


### 方式三：运行测试

测试各个模块功能是否正常：

```bash
npm test
```

## 📖 npm 命令说明（学习代码必看）

### 什么是 npm 命令？

所有 `npm run xxx` 命令都定义在 **`package.json`** 文件中。这是 Node.js 项目的配置文件，就像项目的"说明书"。

### 如何查看所有命令？

在项目目录下运行：

```bash
npm run
```

这会列出所有可用的命令。

### 项目中的命令列表

打开 `package.json` 文件，找到 `"scripts"` 部分，就是所有命令的定义：

```json
{
  "scripts": {
    "start": "node src/generateReport.js",           // npm start
    "dev": "nodemon src/generateReport.js",          // npm run dev
    "test": "node src/test.js",                      // npm test
    "setup-sharex": "node scripts/setup-sharex-path.js",  // npm run setup-sharex
    "test-screenshots": "node scripts/test-screenshot-recursive.js",  // npm run test-screenshots
    "test-screenshot-path": "node scripts/test-screenshot-path.js"   // npm run test-screenshot-path
  }
}
```

### 命令详解

| 命令 | 实际执行 | 作用 | 使用场景 |
|------|----------|------|----------|
| `npm start` | `node src/generateReport.js` | 立即生成当日日报 | 下班时手动生成日报 |
| `npm run weekly` | `node src/generateWeeklyReport.js` | 生成上一个完整自然周的周报 | 每周整理日报时使用 |
| `npm run dev` | `nodemon src/generateReport.js` | 开发模式启动 | 调试日报生成逻辑时使用 |
| `npm test` | `node src/test.js` | 运行测试脚本 | 检查各个功能模块是否正常 |
| `npm run setup-sharex` | `node scripts/setup-sharex-path.js` | 显示 ShareX 配置路径 | 配置截图工具时使用 |
| `npm run test-screenshots` | `node scripts/test-screenshot-recursive.js` | 测试截图搜索功能 | 检查截图是否能被正确找到（包括子目录） |
| `npm run test-screenshot-path` | `node scripts/test-screenshot-path.js` | 查看截图路径和 Markdown 格式 | 调试截图显示问题 |

### 命令格式说明

- **格式**：`"命令名": "实际执行的命令"`
- **左边**：你输入的命令（如 `npm start`）
- **右边**：实际执行的命令（如 `node src/index.js`）

### 如何理解这些命令？

1. **`npm start`** - 立即生成日报
   - 执行：`node src/generateReport.js`
   - 作用：读取当日 Git 提交和截图，生成一份 Markdown 日报

2. **`npm run dev`** - 开发模式
   - 执行：`nodemon src/generateReport.js`
   - 作用：在你修改代码时自动重跑生成逻辑，方便调试

3. **`npm run weekly`** - 生成周报
   - 执行：`node src/generateWeeklyReport.js`
   - 作用：读取上一个完整自然周内已有的日报，聚合成一份周报

4. **`npm test`** - 测试
   - 执行：`node src/test.js`
   - 作用：运行测试脚本，检查功能是否正常

5. **`npm run setup-sharex`** - ShareX 配置助手
   - 执行：`node scripts/setup-sharex-path.js`
   - 作用：显示 ShareX 截图工具需要的配置路径

6. **`npm run test-screenshots`** - 测试截图搜索
   - 执行：`node scripts/test-screenshot-recursive.js`
   - 作用：测试是否能正确找到截图文件（包括子目录中的）

### 如何添加新命令？

如果你想添加新命令，只需要在 `package.json` 的 `"scripts"` 部分添加：

```json
{
  "scripts": {
    "start": "node src/index.js",
    "新命令名": "要执行的命令"
  }
}
```

例如，添加一个清理临时文件的命令：

```json
{
  "scripts": {
    "start": "node src/index.js",
    "clean": "rm -rf temp/*"
  }
}
```

然后就可以运行：`npm run clean`

### 常用 npm 命令（不需要定义）

这些是 npm 自带的命令，不需要在 package.json 中定义：

- `npm install` - 安装项目依赖
- `npm install 包名` - 安装新的软件包
- `npm uninstall 包名` - 卸载软件包
- `npm list` - 查看已安装的包
- `npm update` - 更新所有包

### 💡 学习提示

- **查看命令定义**：打开 `package.json` 文件，找到 `"scripts"` 部分
- **理解命令作用**：看右边实际执行的命令，就知道它在做什么
- **修改命令**：直接编辑 `package.json` 文件即可（注意保持 JSON 格式正确）
- **测试命令**：修改后可以直接运行测试，看效果

## 🧪 测试生成功能

### 快速测试

如果你想测试日报生成功能，可以使用以下方法：

#### 方法一：手动生成日报（推荐用于测试）

```bash
node src/generateReport.js
```

这会立即生成当日的日报，不依赖系统事件触发。

**测试步骤**：

1. **运行生成命令**
   ```bash
   node src/generateReport.js
   ```

2. **查看输出信息**
   - 配置加载状态
   - Git提交记录收集情况
   - 截图收集情况
   - 日报保存路径

3. **查看生成的日报**
   - 打开 `reports/日报_YYYY-MM-DD.md` 文件
   - 检查内容是否正确

#### 方法二：运行完整测试

```bash
npm test
```

这会测试所有模块的功能，包括：
- 配置读取
- Git提交收集
- 截图收集
- 日报生成

#### 方法三：添加测试数据后再次测试

1. **添加测试截图**
   - 在 `screenshots` 目录中放入一些图片文件（.png 或 .jpg）
   - 或运行截图脚本：
     ```powershell
     powershell -ExecutionPolicy Bypass -File scripts\screenshot.ps1
     ```

2. **确保Git仓库有提交记录**
   - 检查配置的Git仓库路径是否正确
   - 确认仓库中有今日的提交记录

3. **重新生成日报**
   ```bash
   node src/generateReport.js
   ```

### 测试结果示例

成功运行后，你会看到类似输出：

```
=== 日报自动生成工具 ===

配置加载完成
应用初始化完成

开始生成日报...

正在收集Git提交记录...
收集到 1 个仓库的提交记录

正在收集测试截图...
收集到 2 张截图

正在生成日报内容...
日报已保存: reports\日报_2025-12-21.md

✅ 日报生成完成: reports\日报_2025-12-21.md
```

### 常见测试问题

**Q: Git提交记录为空？**
- 检查 `config.json` 中的 `gitRepositories` 路径是否正确
- 确认路径指向的是Git仓库（包含.git目录）
- 确认今日有提交记录

**Q: 截图未被收集？**
- 确认截图文件在 `screenshots` 目录中
- 确认文件修改时间是今日
- 确认文件格式是 .png 或 .jpg

**Q: 测试时报错？**
- 确认已安装依赖：`npm install`
- 检查Node.js版本：`node --version`（需要v14+）
- 查看错误信息，参考"故障排除"部分

## 📸 截图功能

### 方法一：使用PowerShell脚本（推荐）

运行提供的PowerShell截图脚本：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\screenshot.ps1
```

**设置快捷键**：
1. 创建此脚本的快捷方式
2. 在快捷方式属性中设置快捷键（如 `Ctrl+Shift+S`）
3. 需要截图时按下快捷键即可

### 方法二：Windows自带截图工具

1. 按下 `Win + Shift + S` 打开截图工具
2. 截图后保存到配置的 `screenshotDir` 目录（默认为 `./screenshots`）

### 方法三：使用 ShareX（推荐，功能强大）

ShareX 是一款功能强大的截图和屏幕录制工具，支持自动保存到指定目录。

#### 快速配置

1. **获取配置路径**：
   ```bash
   npm run setup-sharex
   ```
   这会显示需要配置的路径信息。

2. **配置 ShareX**：
   - 打开 ShareX 设置（`Ctrl + ,`）
   - 点击左侧菜单 "路径" (Paths)
   - 在 "截图保存路径" 中填入显示的路径
   - 文件名模式建议：`screenshot_%y-%mo-%d_%h-%mi-%s`
   - 确保勾选 "保存截图到文件"

3. **测试配置**：
   - 使用 `Print Screen` 或 `Ctrl + Shift + S` 截图
   - 检查截图是否保存到项目的 `screenshots` 目录

📖 **详细配置指南**：查看 [SHAREX_SETUP.md](./SHAREX_SETUP.md)

#### ShareX 优势

- ✅ 功能丰富：支持全屏、区域、窗口截图
- ✅ 自动保存：截图后自动保存到指定目录
- ✅ 标注功能：内置编辑器，可添加标注、箭头等
- ✅ 快捷键支持：自定义快捷键，快速截图
- ✅ 批量操作：支持批量截图和上传

### 方法四：其他截图工具

使用任何截图工具，只需确保截图保存到配置的 `screenshotDir` 目录即可。

**注意事项**：
- 截图文件修改时间必须是今日才能被收集
- 支持 `.png`、`.jpg`、`.jpeg` 格式
- **支持子目录**：截图可以保存在子目录中（如 `screenshots/2025-12/`），系统会自动递归搜索
- 截图文件名建议包含时间戳，便于识别
- 推荐使用绝对路径配置截图保存目录

## 📁 项目结构

```
daily-report-generator/
├── src/                      # 源代码目录
│   ├── index.js             # 主程序入口
│   ├── monitor.js           # 系统事件监控模块
│   ├── gitCollector.js      # Git提交记录收集模块
│   ├── screenshot.js        # 截图管理模块
│   ├── reportGenerator.js   # 日报生成器模块
│   ├── utils.js             # 工具函数集合
│   ├── generateReport.js    # 手动生成日报脚本
│   └── test.js              # 测试脚本
├── scripts/                  # 辅助脚本
│   ├── install.bat          # 自动安装脚本
│   └── screenshot.ps1       # PowerShell截图脚本
├── config.json              # 配置文件
├── package.json             # 项目配置文件（包含所有 npm 命令定义）
├── start.bat                # Windows启动脚本
├── README.md                # 本文件
├── USAGE.md                 # 详细使用说明
├── reports/                 # 生成的日报目录（自动创建）
│   └── .gitkeep            # 保留目录结构的占位文件
└── screenshots/             # 截图保存目录（自动创建）
    └── .gitkeep            # 保留目录结构的占位文件
```

**注意**：截图和日报文件不会被提交到 Git，但目录结构会被保留。详见 [GITIGNORE_EXPLANATION.md](./GITIGNORE_EXPLANATION.md)

## 🔧 工作原理

1. **系统监控**
   - 使用PowerShell和WMI事件监控Windows系统事件
   - 监听睡眠、息屏、关机等事件
   - 备用轮询方案：每30秒检查一次屏幕锁定状态

2. **时间判断**
   - 仅在17:30后检测到系统事件时才触发
   - 仅在配置的工作日触发（默认周一到周五）
   - 避免误触发和重复生成

3. **Git收集**
   - 扫描配置的所有Git仓库
   - 支持从根目录递归发现子仓库
   - 对重复配置的仓库自动去重
   - 收集当日（00:00至今）的所有提交记录
   - 包含提交哈希、信息、作者、时间等

4. **截图整理**
   - 递归扫描配置的截图目录及其所有子目录
   - 自动识别子目录中的截图（如 `screenshots/2025-12/`）
   - 筛选出今日创建或修改的图片文件
   - 支持 PNG、JPG、JPEG 格式
   - 按时间排序，最新的在前

5. **日报生成**
   - 生成格式化的Markdown日报文件
   - 包含工作内容、代码提交、测试记录等章节
   - 支持手动编辑补充

## 📝 生成的日报格式

生成的日报为Markdown格式，包含以下部分：

```markdown
# 工作日报 - 2024-12-21

**生成时间**: 2024-12-21 18:30:00
**工作时间**: 09:00 - 18:30

---

## 📋 工作内容
（自动汇总代码提交情况）

## 💻 代码提交
### 代码提交记录
#### 📁 project-name
（详细的提交记录列表）

## 🧪 测试记录
### 测试截图记录
（截图列表和预览）

## ⚠️ 遇到的问题
（可手动补充）

## 📅 明日计划
（可手动补充）
```

日报文件保存在 `reports/` 目录下，文件名格式：`日报_YYYY-MM-DD.md`

### 周报格式

周报同样为 Markdown 格式，章节标题沿用日报结构，但内容会按周级别聚合：

```markdown
# 工作周报 - 2026-04-20 ~ 2026-04-26

## 📋 工作内容
- **microfb**: 5 次提交
- **apex_dev**: 3 次提交

## 💻 代码提交
### 代码提交记录
#### 📁 microfb
- **2026-04-21** - feat: login
- **2026-04-22** - fix: redirect

#### 📁 apex_dev
- **2026-04-23** - feat: dashboard
```

规则说明：

- `代码提交` 会将一周内同一仓库的日报提交记录合并到同一个仓库块下
- `测试记录`、`添加的文字`、`遇到的问题`、`明日计划` 按周顺序汇总
- 周报文件会放在“当周起始日所在月份”的 `日报` 目录中

## 🔄 开机自启动设置（可选）

### 方法一：使用启动文件夹

1. 创建 `start.bat` 文件（已提供）或修改现有文件
2. 按 `Win + R`，输入 `shell:startup`
3. 将 `start.bat` 的快捷方式放入启动文件夹

### 方法二：使用任务计划程序

1. 打开"任务计划程序"（Task Scheduler）
2. 创建基本任务
3. 设置触发器：当计算机启动时
4. 设置操作：
   - 程序：`node.exe`（完整路径）
   - 参数：`C:\path\to\daily-report-generator\src\index.js`
   - 起始于：`C:\path\to\daily-report-generator`
5. 勾选"使用最高权限运行"

## ⚠️ 故障排除

### 1. Git提交记录为空

**可能原因**：
- 配置的仓库路径不正确
- 仓库不是Git仓库（缺少.git目录）
- 今日没有提交记录
- 根目录配置过大，包含大量无关目录，扫描慢或命中过多非目标仓库
- 目标目录本身是未初始化完成的仓库，或当前分支还没有提交记录

**解决方法**：
- 检查 `config.json` 中的路径是否正确
- 确认路径中的仓库确实有Git提交记录
- 如果只需要少数项目，优先在 `gitRepositories` 中直接写项目路径，而不是整块根目录
- 手动运行 `git log --since="today"` 验证
- 回填历史日报时，手动运行 `git log --since="2026-04-24 00:00" --until="2026-04-25 00:00"` 这类命令验证当天是否真的有提交

### 2. 截图未被收集

**可能原因**：
- 截图不在配置的目录或其子目录中
- 截图文件的修改时间不是今日
- 文件格式不支持（仅支持.png、.jpg、.jpeg）

**解决方法**：
- 确认截图保存在 `screenshotDir` 配置的目录或其子目录中
- 系统会自动递归搜索所有子目录（如 `screenshots/2025-12/`）
- 检查文件属性中的"修改日期"
- 确认文件扩展名为 `.png`、`.jpg` 或 `.jpeg`

### 3. 监控未触发

**可能原因**：
- 当前时间未到17:30
- 不是工作日
- 程序未正常运行
- 权限不足

**解决方法**：
- 检查当前时间和配置的 `workEndTime`
- 确认今天是工作日（周一到周五）
- 查看控制台输出是否有错误信息
- 尝试使用管理员权限运行

### 4. PowerShell脚本执行失败

**错误**：禁止执行脚本

**解决方法**：
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 5. 依赖安装失败

**解决方法**：
- 检查Node.js版本（需要v14+）
- 尝试清除缓存：`npm cache clean --force`
- 使用国内镜像：`npm config set registry https://registry.npmmirror.com`

## 💡 使用技巧

1. **手动补充日报内容**
   - 生成日报后，可以手动打开编辑
   - 在"遇到的问题"和"明日计划"部分添加详细内容

2. **多仓库管理**
   - 可以在 `gitRepositories` 中配置多个项目
   - 每个项目的提交会分别列出

3. **截图命名和存储规范**
   - 建议使用包含时间戳的命名：`test_2024-12-21_15-30-00.png`
   - 便于识别和排序
   - **支持子目录存储**：截图可以按月份或日期组织到子目录中（如 `screenshots/2025-12/`），系统会自动识别
   - ShareX 等工具可以配置自动按日期创建子目录

4. **日报归档**
   - 定期备份 `reports/` 目录
   - 可以按月份或项目分类归档

## 🔒 Git 版本控制说明

### .gitignore 配置

项目已配置 `.gitignore`，确保：

- ✅ **保留目录结构**：`screenshots/` 和 `reports/` 目录会被保留
- ❌ **忽略文件内容**：截图和日报文件不会被提交到 Git
- ✅ **保留源代码**：所有源代码文件正常跟踪

**配置详情**：
- 截图文件（`.png`, `.jpg`, `.jpeg` 等）会被忽略
- 日报文件（`.md`）会被忽略
- 目录结构通过 `.gitkeep` 文件保留

📖 **详细说明**：查看 [GITIGNORE_EXPLANATION.md](./GITIGNORE_EXPLANATION.md)

### 首次提交前

如果目录中已有文件，需要清理 Git 跟踪：

```bash
# 移除已跟踪的截图和日报文件（但保留本地文件）
git rm --cached screenshots/**/*.png screenshots/**/*.jpg
git rm --cached reports/**/*.md

# 提交 .gitignore 配置
git add .gitignore screenshots/.gitkeep reports/.gitkeep
git commit -m "配置 .gitignore，忽略截图和日报文件"
```

### Git 提交规范

Git 提交信息（Commit Message）的规范核心是**清晰、简洁、结构化**，目的是提升团队协作效率、便于追溯历史、自动化生成日志（如 CHANGELOG）。目前行业通用标准是 **[Conventional Commits](https://www.conventionalcommits.org/)**（约定式提交），以下是详细规范和实操指南：

#### **一、核心规范：结构化提交信息**

提交信息需包含 **「类型」「描述」**，可选 **「作用域」「正文」「脚注」**，格式如下：

```
<类型>[可选作用域]: <描述>

[可选正文]

[可选脚注]
```

#### **二、各部分详解**

1. **类型（Type）：必填，说明提交性质**

用**小写英文**，代表本次提交的核心变更类型，常用类型如下（按优先级排序）：

| 类型       | 含义                                                    | 示例场景                               |
| ---------- | ------------------------------------------------------- | -------------------------------------- |
| `feat`     | 新增功能（feature）                                     | 添加用户登录模块、新增API接口          |
| `fix`      | 修复 bug（bug fix）                                     | 修复订单支付超时问题、修正表单验证逻辑 |
| `docs`     | 文档更新（documentation）                               | 更新 README、补充 API 注释             |
| `style`    | 代码格式调整（不影响逻辑，如空格、缩进、分号）          | 统一代码缩进为 2 空格、移除多余空行    |
| `refactor` | 重构（既不新增功能也不修复 bug，如代码优化、结构调整）  | 拆分复杂函数、优化循环逻辑             |
| `test`     | 测试相关（添加/修改测试用例）                           | 新增单元测试、修复测试脚本             |
| `chore`    | 构建/工具链相关（不影响业务代码，如依赖更新、配置修改） | 升级 Webpack 版本、修改 ESLint 规则    |
| `perf`     | 性能优化（performance）                                 | 优化图片加载速度、减少数据库查询次数   |
| `ci`       | CI/CD 配置变更（如 GitHub Actions、Jenkins）            | 新增自动部署脚本、修改构建流程         |
| `build`    | 构建系统变更（如 Webpack、Rollup 配置）                 | 调整打包输出目录、新增代码压缩插件     |

2. **作用域（Scope）：可选，说明影响范围**

用**小写英文**，指定变更涉及的模块/组件/功能，增强可读性。例如：

- 前端项目：`auth`（认证模块）、`cart`（购物车）、`ui`（UI组件）
- 后端项目：`user`（用户服务）、`order`（订单服务）、`db`（数据库）

示例：`feat(auth): add social login`（新增社交登录功能，作用于 auth 模块）

3. **描述（Description）：必填，简洁说明变更**

- **用祈使句**（动词原形开头，如“add”“fix”“update”），首字母**小写**，结尾**不加句号**。
- 长度控制在 **50 字符以内**（便于快速浏览）。
- 避免模糊表述（如“update code”“fix bug”），需具体说明做了什么。

✅ 正确示例：`add user profile editing feature`

❌ 错误示例：`updated some code`（模糊）、`Fixed a problem`（不具体）

4. **正文（Body）：可选，详细说明变更**

- 解释**为什么改**（背景）、**改了什么**（细节）、**与之前的区别**（如有）。
- 用空行分隔，每行不超过 72 字符（避免换行混乱）。

示例：

```
feat(order): add order cancellation feature

- Allow users to cancel unpaid orders within 30 minutes
- Add cancellation reason dropdown (5 optional reasons)
- Send notification to admin when order is cancelled
```

5. **脚注（Footer）：可选，关联 Issue/破坏性变更**

- **关联 Issue**：用 `Fixes #123`（修复 Issue #123）、`Closes #456`（关闭 Issue #456）。
- **破坏性变更**：用 `BREAKING CHANGE:`开头，说明变更影响和迁移方案（需大写，后跟冒号）。

示例：

```
fix(api): correct timestamp format in response

BREAKING CHANGE: The `createdAt` field now returns ISO 8601 format (e.g., "2024-05-20T12:34:56Z") instead of Unix timestamp. Update client parsing logic accordingly.

Fixes #789
```

#### **三、完整示例**

1. 简单提交（仅类型和描述）

```
feat: add dark mode toggle
```

2. 带作用域的提交

```
fix(ui): resolve button click event conflict in modal
```

3. 完整提交（含正文和脚注）

```
refactor(user): split user service into auth and profile modules

The original monolithic user service caused tight coupling between authentication and profile management. This refactor separates concerns:
- `auth.service.js`: handles login, logout, token validation
- `profile.service.js`: handles profile CRUD, avatar upload

BREAKING CHANGE: Import paths changed from `import { userService } from '@/services'` to `import { authService, profileService } from '@/services/user'`.

Fixes #234, Closes #567
```

#### **四、避坑指南（常见错误）**

1. **避免模糊描述**：不用“update”“fix”“change”等单独动词，需具体（如“update user avatar upload limit”而非“update user”）。
2. **不用大写开头**：描述首字母小写（如“add”而非“Add”）。
3. **不用句号结尾**：描述结尾不加标点。
4. **不混合多类型**：一次提交只做一件事（如同时修复 bug 和新增功能，拆分为两个提交）。
5. **作用域不滥用**：非必要不使用作用域，避免过度细分（如小项目可省略作用域）。

#### **五、工具推荐（自动规范提交）**

1. **commitlint + husky**：提交前自动检查格式，不符合规范则阻止提交。 安装：`npm install @commitlint/cli @commitlint/config-conventional husky --save-dev` 配置：创建 `commitlint.config.js`继承 Conventional Commits 规范。
2. **Commitizen**：交互式生成提交信息，避免手动编写格式错误。 安装：`npm install commitizen cz-conventional-changelog --save-dev` 使用：运行 `npx git-cz`按提示填写信息。

#### **六、团队适配建议**

- 小型团队：直接使用 Conventional Commits 基础类型（feat/fix/docs/refactor/test/chore）。
- 大型项目：补充团队自定义类型（如 `i18n`国际化、`security`安全修复）。
- 文档同步：在 `CONTRIBUTING.md`中明确规范，新人入职时培训。

**总结**：规范的提交信息是“写给未来的自己和团队看的”，坚持用 **“类型(作用域): 描述”** 结构，配合工具约束，可大幅提升 Git 历史的可维护性。从现在开始，每次推送前花 30 秒规范提交信息，长期收益巨大！



## 📚 更多信息

详细的使用说明和示例，请查看 [USAGE.md](./USAGE.md)

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！


