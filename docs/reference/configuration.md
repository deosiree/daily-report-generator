# 配置参考

适用对象：需要调整 `config.json`、工时规则或加班申请表行为的使用者。  
本页记录字段含义和默认行为，不展开使用流程。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## 最小配置示例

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

## 核心字段

### `workStartTime`

- 含义：默认上班时间
- 示例：`"09:00"`

### `workEndTime`

- 含义：默认下班时间
- 示例：`"17:30"`

### `fuzzyTime`

- 含义：下班模糊时间，单位分钟
- 默认：`5`
- 影响：
  - 允许在正式下班时间前几分钟打卡
  - 同时影响工时计算和日报展示的结束时间

### `workDays`

- 含义：工作日数组，`1=周一` 到 `7=周日`
- 常见值：`[1, 2, 3, 4, 5]`

### `gitRepositories`

- 含义：日报和周报实时读取的 Git 仓库根目录名单。每个仓库单独列出，不递归发现子仓库，也不会从仓库内的普通子目录读取上级仓库。
- 无效或无法访问的路径会告警并跳过；同一目录只采集一次；空名单不查 Git。
- 本机专用路径可写在同级、已被 Git 忽略的 `config.local.json` 中。该文件只读取 `gitRepositories`，并整体替换 `config.json` 的名单，`[]` 也会覆盖原值。

`config.local.json` 示例：

```json
{
  "gitRepositories": ["C:/path/to/project-a", "C:/path/to/project-b"]
}
```

### `reportOutputDir`

- 含义：报告输出根目录
- 默认：`./reports`

### `screenshotDir`

- 含义：截图目录
- 默认：`./screenshots`
- 规则：程序会递归搜索该目录和所有子目录

### `monthlyDailySum.allowedAuthors`

- 含义：Git 提交作者白名单（配置项挂在 `monthlyDailySum` 下，但**同时作用于**所有会从 Git/日报里展示「代码提交」的流程）
- 默认：`["惠岩", "Deosiree", "deosiree"]`
- 规则：
  - 匹配时对作者名做 trim，比较时**不区分大小写**
  - 日报：`pnpm start` 收集到的提交在写入「代码提交」前按白名单过滤；无作者信息的提交不会保留
  - 周报：`pnpm weekly` 从已保存的日报解析出的提交再按同一白名单过滤；重新生成周报即可反映规则，无需逐日重跑日报
  - `DailySum月报.md`（`pnpm monthly:dailySum`）：只有作者在白名单中的 commit 会进入日维归纳；过滤后无 commit 的项目不会输出
  - 初始月报与工作内容参考（`pnpm monthly` 阶段 1）：解析当月日报后、聚合项目前按同一白名单过滤提交，再生成 `初始月报.md` 与 `工作内容参考.xlsx` 中的任务列关联
  - 汇总月报（`src/monthReport.js` 的 `generateMonthlyReport`，若单独调用）：在拼接当月日报正文前重写各日「代码提交」区块，仅保留白名单提交
  - 过滤结果不再决定某一天是否输出；只要当日存在日报，该日期就会保留（适用于 DailySum 月报维度）

### `monthlyDailySum.defaultSummary`

- 含义：`DailySum月报.md` 中“有日报但没有可保留 commit”时的日级默认总结
- 默认：空字符串
- 规则：
  - 仅用于日级摘要兜底，不会自动生成项目级二级标题
  - 当天已有 LLM 生成的日摘要时，优先使用 LLM 摘要
  - 未配置 `.env`、LLM 调用失败，或该日无项目可归纳时，可用该字段补齐当天总结

## `.env` 配置

如需启用按日归纳月报中的 LLM 摘要，可在根目录创建 `.env`：

```bash
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

字段说明：

- `DEEPSEEK_API_KEY`：DeepSeek API Key
- `DEEPSEEK_BASE_URL`：兼容 OpenAI 协议的接口地址，缺省为 `https://api.deepseek.com`
- `DEEPSEEK_MODEL`：调用的模型名，例如 `deepseek-chat`

若未配置 `.env` 或模型调用失败，`pnpm monthly:dailySum` 仍会生成文档，但会跳过摘要内容。

## 加班相关配置

### `overtimeStartWorkday`

- 含义：工作日加班开始时间
- 默认：`"18:30"`

### `overtimeStartWeekend`

- 含义：周末或法定节假日加班开始时间
- 默认：`"11:00"`

### `overtimeForm`

用于控制加班申请表的模板和表结构。

常用字段：

- `templateDir`：模板目录
- `templateFileName`：模板文件名
- `sheetName`：工作表名，默认 `加班申请单`
- `dateCol`：日期列索引
- `startColPredict` / `endColPredict`：预定起止列
- `startColActual` / `endColActual`：实际起止列
- `dataStartRow`：数据起始行

说明：

- 模板建议使用 `.xlsx`
- 当月文件不存在时，程序会先从模板复制
- 若模板为 `.xls`，程序会尝试转换，但样式保留不如 `.xlsx`

## 相关页面

- 命令参考：[commands.md](commands.md)
- 输出格式与路径：[output-format.md](output-format.md)
- 报告生成指南：[../guides/report-generation.md](../guides/report-generation.md)
