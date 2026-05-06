# 日报自动生成工具

一个用于整理工作日报、周报、月报的 Windows 命令行工具，会汇总 Git 提交、测试截图、文字记录，并同步登记加班申请表。

## 核心能力

- 生成单日日报，支持 `--mockDate`、`--mockStart`、`--mockEnd` 回填历史记录
- 基于已有日报生成上一个完整自然周的周报
- 基于已有日报生成初始月报、工作内容参考和最终月报
- 递归收集截图目录中的当日图片
- 扫描配置的 Git 仓库或根目录，自动汇总提交
- 按月份维护加班申请单 Excel

## 快速开始

### 1. 安装依赖

```bash
npm install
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
    "C:/path/to/repo-root"
  ],
  "reportOutputDir": "./reports",
  "screenshotDir": "./screenshots"
}
```

字段说明见 [配置参考](docs/reference/configuration.md)。

### 3. 运行常用命令

| 命令 | 作用 |
|------|------|
| `npm start` | 生成当日日报 |
| `npm run weekly` | 生成上一个完整自然周的周报 |
| `npm run monthly` | 生成初始月报和 `工作内容参考.xlsx` |
| `npm run monthly:final` | 生成最终月报 |
| `npm test` | 运行测试 |

如果要指定月份生成月报，可直接运行：

```bash
node src/generateMonthlyReport.js 2026 2
node src/generateMonthlyReport.js 2026 2 --final
```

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
