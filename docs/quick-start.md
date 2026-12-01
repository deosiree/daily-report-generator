# 快速开始

适用对象：第一次运行本项目的使用者。  
本页覆盖安装、最小配置和首次生成日报，不展开月报细节和排障细节。

- 返回项目首页：[../README.md](../README.md)
- 返回文档首页：[README.md](README.md)

## 1. 安装

```bash
pnpm install
```

或：

```bash
scripts\install.bat
```

环境要求：

- Windows
- Node.js 14+
- Git 已安装并配置用户信息

## 2. 配置

编辑根目录 `config.json`：

```json
{
  "workStartTime": "09:00",
  "workEndTime": "17:30",
  "workDays": [1, 2, 3, 4, 5],
  "gitRepositories": [
    "C:/path/to/project-a",
    "C:/path/to/project-b"
  ],
  "reportOutputDir": "./reports",
  "screenshotDir": "./screenshots"
}
```

最关键的字段：

- `gitRepositories`：逐项填写 Git 仓库根目录，日报和周报只采集这些仓库。不公开本机路径时，在同级 `config.local.json` 中填写完整的 `gitRepositories` 名单
- `reportOutputDir`：报告输出根目录
- `screenshotDir`：截图目录，支持递归扫描子目录

完整字段见 [配置参考](reference/configuration.md)。

## 3. 首次运行

生成当日日报：

```bash
pnpm start
```

等同于：

```bash
node src/generateReport.js
```

如果要回填历史某天：

```bash
node src/generateReport.js --mockDate 2026-04-24
```

也可以同时指定上下班时间：

```bash
node src/generateReport.js --mockStart 08:30 --mockEnd 18:30 --mockDate 2026-04-24
```

## 4. 常用下一步

- 生成周报：`pnpm weekly`
- 生成初始月报：`pnpm monthly`
- 生成最终月报：`pnpm monthly:final`
- 生成日维归纳月报：`pnpm monthly:dailySum`
- 跑测试：`pnpm test`

按任务查看：

- [报告生成指南](guides/report-generation.md)
- [截图指南](guides/screenshots.md)
- [故障排查](guides/troubleshooting.md)
