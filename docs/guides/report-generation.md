# 报告生成指南

适用对象：已经完成安装和配置，需要生成日报、周报、月报的使用者。  
本页聚焦“怎么生成”，命令表和配置字段分别放在参考页。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## 日报

生成当日日报：

```bash
pnpm start
```

等同于：

```bash
node src/generateReport.js
```

支持历史回填：

```bash
node src/generateReport.js --mockDate 2026-04-24
node src/generateReport.js --mockStart 08:30 --mockEnd 18:30 --mockDate 2026-04-24
```

回填时的关键规则：

- Git 提交按 `mockDate` 对应自然日统计
- 截图按文件修改时间 `mtime` 匹配该日期
- 文字记录从 `notes/YYYY-MM-DD/` 读取
- 未显式传 `--mockEnd` 时，使用 `config.json` 中的 `workEndTime`

## 周报

生成周报：

```bash
pnpm weekly
```

等同于：

```bash
node src/generateWeeklyReport.js
```

行为说明：

- 以上海时区计算上一个完整自然周，范围为周一到周日
- 数据来源是该周内已经存在的日报文件
- 输出目录是当周起始日所在月份的 `日报` 目录
- 文件名格式：`周报_YYYY-MM-DD_YYYY-MM-DD.md`

示例：

- 若在 `2026-04-27` 运行，则生成 `2026-04-20 ~ 2026-04-26` 的周报

## 月报

月报采用三阶段流程。

### 阶段 1：生成初始月报和工作内容参考

本月：

```bash
pnpm monthly
```

指定年月：

```bash
node src/generateMonthlyReport.js 2026 2
```

输出：

- `初始月报.md`
- `工作内容参考.xlsx`

### 阶段 2：手动填写工作内容参考

打开 `工作内容参考.xlsx`，重点处理两个工作表：

- `每日执行`
  填写各项目工时，检查日期、起止时间、总工时
- `内容参考`
  填写各项目的工作内容描述

### 阶段 3：生成最终月报

本月：

```bash
pnpm monthly:final
```

指定年月：

```bash
node src/generateMonthlyReport.js 2026 2 --final
```

输出：

- `月报.md`

完整示例：

```bash
node src/generateMonthlyReport.js 2026 2
node src/generateMonthlyReport.js 2026 2 --final
```

## 日维归纳月报

直接基于日报生成按日汇总的月报：

```bash
pnpm monthly:dailySum
```

指定年月：

```bash
node src/generateMonthlyReportByDailySum.js 2026 2
```

输出：

- `DailySum月报.md`

结构说明：

- 第一个一级标题固定为 `工时统计`
- 后续按天生成一级标题，格式为 `YYYY/MM/DD-HH:mm-HH:mm-工时`
- 每天先输出 `当日总结`
- 每个项目为二级标题，包含 `总结` 和过滤后的 commit 列表

LLM 摘要说明：

- 通过根目录 `.env` 中的 `DEEPSEEK_*` 配置启用
- 未配置或调用失败时，月报仍会生成，只跳过摘要内容

## 加班申请表

生成日报时，程序会在对应月份的加班申请单中登记当日工时。

- 模板建议使用 `.xlsx`，能更完整保留样式
- 若目标月份文件不存在，会从模板复制
- 工作日与周末/节假日的加班起始时间可在配置中调整

配置细节见 [配置参考](../reference/configuration.md)，路径格式见 [输出格式与路径](../reference/output-format.md)。
