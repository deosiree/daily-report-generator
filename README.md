# 日报自动生成工具

一个自动化工具，可以在下班时（17:30后）自动生成当日工作日报，记录代码提交、测试截图等信息。

## ✨ 功能特性

- ✅ **自动监控系统事件**：监控睡眠、息屏、关机等系统事件
- ✅ **智能时间判断**：仅在17:30后触发，避免误触发
- ✅ **自动Git收集**：扫描配置的Git仓库，自动收集当日提交记录
- ✅ **截图自动整理**：收集当日的测试截图，支持PNG/JPG格式
- ✅ **格式化日报生成**：生成专业的Markdown格式日报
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
   - `workDays`: 工作日数组，1=周一，2=周二，...，5=周五
   - `gitRepositories`: Git仓库路径数组，支持多个仓库
   - `reportOutputDir`: 日报输出目录（相对路径）
   - `screenshotDir`: 截图保存目录（相对路径）

## 🚀 使用方法

### 方式一：自动监控模式（推荐）

**启动监控服务**：

```bash
npm start
```

或双击 `start.bat` 文件

程序会持续运行在后台，监控系统事件。当满足以下条件时会自动生成日报：
- ✅ 当前时间 >= 17:30
- ✅ 是工作日（周一到周五）
- ✅ 检测到系统事件（睡眠/息屏/关机）

### 方式二：手动生成日报

如果需要在非下班时间测试或手动生成日报：

```bash
node src/generateReport.js
```

或

```bash
npm start -- --generate
```

### 方式三：运行测试

测试各个模块功能是否正常：

```bash
npm test
```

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

### 方法三：其他截图工具

使用任何截图工具，只需确保截图保存到配置的 `screenshotDir` 目录即可。

**注意事项**：
- 截图文件修改时间必须是今日才能被收集
- 支持 `.png` 和 `.jpg` 格式
- 截图文件名建议包含时间戳，便于识别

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
├── package.json             # 项目配置文件
├── start.bat                # Windows启动脚本
├── README.md                # 本文件
├── USAGE.md                 # 详细使用说明
├── reports/                 # 生成的日报目录（自动创建）
└── screenshots/             # 截图保存目录（自动创建）
```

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
   - 收集当日（00:00至今）的所有提交记录
   - 包含提交哈希、信息、作者、时间等

4. **截图整理**
   - 扫描配置的截图目录
   - 筛选出今日创建或修改的图片文件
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

**解决方法**：
- 检查 `config.json` 中的路径是否正确
- 确认路径中的仓库确实有Git提交记录
- 手动运行 `git log --since="today"` 验证

### 2. 截图未被收集

**可能原因**：
- 截图不在配置的目录中
- 截图文件的修改时间不是今日
- 文件格式不支持（仅支持.png和.jpg）

**解决方法**：
- 确认截图保存在 `screenshotDir` 配置的目录
- 检查文件属性中的"修改日期"
- 确认文件扩展名为 `.png` 或 `.jpg`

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

3. **截图命名规范**
   - 建议使用包含时间戳的命名：`test_2024-12-21_15-30-00.png`
   - 便于识别和排序

4. **日报归档**
   - 定期备份 `reports/` 目录
   - 可以按月份或项目分类归档

## 📚 更多信息

详细的使用说明和示例，请查看 [USAGE.md](./USAGE.md)

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！


