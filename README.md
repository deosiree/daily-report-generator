# 日报自动生成工具

一个自动化工具，可以在下班时（17:30后）自动生成当日工作日报，记录代码提交、测试截图等信息。

## 功能特性

- ✅ 自动监控系统事件（睡眠、息屏、关机）
- ✅ 记录下班时间
- ✅ 自动收集当日Git提交记录
- ✅ 支持测试截图记录
- ✅ 生成格式化的Markdown日报
- ✅ 仅在17:30后触发

## 安装

```bash
npm install
```

## 配置

编辑 `config.json` 文件，配置以下参数：

```json
{
  "workStartTime": "09:00",
  "workEndTime": "17:30",
  "gitRepositories": [
    "C:/path/to/your/project1",
    "C:/path/to/your/project2"
  ],
  "reportOutputDir": "./reports",
  "screenshotDir": "./screenshots"
}
```

## 使用方法

### 1. 启动监控服务

```bash
npm start
```

程序会持续运行，监控系统事件。

### 2. 手动生成日报

如果需要在非下班时间测试，可以运行：

```bash
node src/generateReport.js
```

### 3. 手动截图

在测试过程中，可以按快捷键 `Ctrl+Shift+S` 进行截图（需要设置快捷键，见下文）。

## 项目结构

```
daily-report-generator/
├── src/
│   ├── index.js              # 主程序入口
│   ├── monitor.js            # 系统事件监控
│   ├── gitCollector.js       # Git提交记录收集
│   ├── screenshot.js         # 截图功能
│   ├── reportGenerator.js    # 日报生成
│   └── utils.js              # 工具函数
├── config.json               # 配置文件
├── reports/                  # 生成的日报目录
├── screenshots/              # 截图保存目录
└── package.json
```

## 工作原理

1. **系统监控**：使用PowerShell监控Windows系统事件
2. **时间判断**：仅在17:30后检测到睡眠/息屏/关机时才触发
3. **Git收集**：扫描配置的Git仓库，收集当日的提交记录
4. **截图整理**：收集当日的测试截图
5. **日报生成**：生成格式化的Markdown日报文件

## 设置开机自启（可选）

可以使用任务计划程序或将其添加为Windows服务，实现开机自启。

## 注意事项

- 确保已安装Git并配置好用户信息
- 截图需要手动保存到指定目录或使用快捷键
- 程序需要在后台持续运行
- 建议使用管理员权限运行以获得完整系统事件监控

## 许可证

MIT


