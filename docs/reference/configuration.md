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
    "C:/path/to/repo-root"
  ],
  "reportOutputDir": "./reports",
  "screenshotDir": "./screenshots"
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

- 含义：Git 仓库路径列表
- 支持：
  - 直接配置仓库路径
  - 配置一个根目录，由程序递归发现后代 Git 仓库
- 建议：
  - 只关心少数仓库时，优先直接写仓库路径
  - 根目录过大时，扫描耗时会明显增加

### `reportOutputDir`

- 含义：报告输出根目录
- 默认：`./reports`

### `screenshotDir`

- 含义：截图目录
- 默认：`./screenshots`
- 规则：程序会递归搜索该目录和所有子目录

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
