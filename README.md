# 日报自动生成工具

一个用于整理工作日报、周报、月报的 Windows 命令行工具，会汇总 Git 提交、测试截图、文字记录，并同步登记加班申请表。

## 核心能力

- 生成单日日报，支持 `--mockDate`、`--mockStart`、`--mockEnd` 回填历史记录
- 基于已有日报生成上一个完整自然周的周报
- 基于已有日报生成初始月报、工作内容参考和最终月报
- 基于已有日报生成按日归纳的 `DailySum月报.md`
- 递归收集截图目录中的当日图片
- 扫描配置的 Git 仓库或根目录，自动汇总提交
- 按月份维护加班申请单 Excel

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

或使用：

```bash
scripts\install.bat
```

### 2. 配置 `config.json`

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
  "screenshotDir": "./screenshots",
  "monthlyDailySum": {
    "allowedAuthors": ["惠岩", "Deosiree", "deosiree"],
    "defaultSummary": "当日主要完成例行工作推进、沟通与整理。"
  }
}
```

`gitRepositories` 只填要采集的 Git 仓库根目录。本机路径可以放在根目录 `config.local.json` 的同名字段中，整体替换 `config.json` 中的名单；该文件不会提交到 Git。

字段说明见 [配置参考](docs/reference/configuration.md)。

`monthlyDailySum` 说明：

- `allowedAuthors`：作者白名单（字段在此节点下，用于**日报 / 周报 / DailySum 月报 / 初始月报与工作参考 / 汇总月报**等所有「代码提交」相关输出；详见 [配置参考](docs/reference/configuration.md)）。不决定「是否生成当日日报」，只决定哪些提交写入报告
- `defaultSummary` 用于“当天有日报、但没有可保留 commit”时的日级兜底总结
- `DailySum月报.md` 中的摘要不再带 `当日总结：` / `总结：` 前缀

如需启用 LLM 摘要，在根目录创建 `.env`：

```bash
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

### 3. 运行常用命令

| 命令 | 作用 |
|------|------|
| `pnpm start` | 生成当日日报 |
| `pnpm weekly` | 生成上一个完整自然周的周报 |
| `pnpm monthly` | 生成初始月报和 `工作内容参考.xlsx` |
| `pnpm monthly:final` | 生成最终月报 |
| `pnpm monthly:dailySum` | 生成按日归纳的 `DailySum月报.md` |
| `pnpm test` | 运行测试 |

如果要指定月份生成月报，可直接运行：

```bash
node src/generateMonthlyReport.js 2026 2
node src/generateMonthlyReport.js 2026 2 --final
node src/generateMonthlyReportByDailySum.js 2026 2
```

兼容说明：

- 仍可继续使用 `npm run <script>`
- 默认维护的锁文件已切换为 `pnpm-lock.yaml`

## 常见入口

- 首次使用：查看 [快速开始](docs/quick-start.md)
- 生成日报 / 周报 / 月报：查看 [报告生成指南](docs/guides/report-generation.md)
- 配置截图工具：查看 [截图指南](docs/guides/screenshots.md)
- 查看所有命令：查看 [命令参考](docs/reference/commands.md)
- 排查问题：查看 [故障排查](docs/guides/troubleshooting.md)

## 文档导航

完整文档目录见 [docs/README.md](docs/README.md)。

- 指南
  - [快速开始](docs/quick-start.md)
  - [报告生成指南](docs/guides/report-generation.md)
  - [截图指南](docs/guides/screenshots.md)
  - [测试指南](docs/guides/testing.md)
  - [故障排查](docs/guides/troubleshooting.md)
- 参考
  - [命令参考](docs/reference/commands.md)
  - [配置参考](docs/reference/configuration.md)
  - [输出格式与路径](docs/reference/output-format.md)
  - [Git 忽略规则](docs/reference/gitignore.md)

## 贡献与许可证

- 许可证：MIT，见 [LICENSE](LICENSE)
- 问题反馈和改进建议：欢迎提交 Issue 或 Pull Request
