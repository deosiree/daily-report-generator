# 工时计算逻辑抽象重构实现计划

**日期**：2026-02-06  
**状态**：待执行  
**目标**：抽象出统一的工时计算逻辑，供加班申请表、日报、初始月报、月报复用

---

## 背景

当前工时计算逻辑分散在多个模块中，且与加班申请表的正确逻辑不一致。需要：
1. 创建统一的工时计算函数
2. 实现加班申请表的正确逻辑规则
3. 迁移所有调用点
4. 删除旧函数

---

## 核心业务规则

### 日期类型判断
- 使用中国日历判断工作日/周末/节假日
- 工作日：正常工作日
- 周末/节假日：周末或法定节假日

### 上班时间规则
- **工作日**：8:30 开始
- **周末/节假日**：11:00 开始
- 支持通过 `mockStartTime` 参数覆盖

### 加班开始时间规则
- **工作日**：18:30 开始
- **周末/节假日**：11:00 开始（与上班时间相同）

### 工时计算规则

#### 上午工时（仅工作日）
- 公式：`min(下班时间, 12:30) - 上班时间`
- 限制：最少 0 小时，最多 4 小时
- 周末/节假日：0 小时

#### 下午工时（仅工作日）
- 公式：`min(下班时间, 17:30) - 13:30`
- 限制：最少 0 小时，最多 4 小时
- 周末/节假日：0 小时

#### 加班工时
- **工作日**：`max(0, 下班时间 - 18:30)`
- **周末/节假日**：`max(0, 下班时间 - 11:00)`
- 最少 0 小时

#### 总工时
- **工作日**：正常工作时间（上午+下午）+ 加班时间
- **周末/节假日**：加班时间（因为正常工作时间 = 0）

### 时间处理规则
1. **模糊时间**：下班时间 + 模糊时间（默认 5 分钟）
2. **向下取整**：所有工时向下取整到 0.5 小时（30 分钟粒度）
3. **+1 分钟**：模糊时间处理后，向下取整到 0.5h 边界，然后 +1 分钟

---

## 实现任务

### 任务 1：更新常量定义
**文件**：`src/constants/index.js`

**步骤**：
1. 添加工作日上班时间常量：`WORK_START_WORKDAY = '08:30'`
2. 添加周末/节假日上班时间常量：`WORK_START_WEEKEND = '11:00'`
3. 添加对应的分钟数常量：`WORK_START_WORKDAY_MINUTES = 510`，`WORK_START_WEEKEND_MINUTES = 660`
4. 导出新常量

**验证**：
- 运行 `node -e "const c = require('./src/constants'); console.log(c.WORK_START_WORKDAY)"` 确认常量存在

---

### 任务 2：创建时间配置函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 创建 `getTimeConfiguration(date, options)` 函数
2. 判断日期类型（工作日/周末/节假日）
3. 确定上班时间（支持 `mockStartTime` 覆盖）
4. 确定加班开始时间
5. 返回配置对象

**函数签名**：
```javascript
function getTimeConfiguration(date, options = {}) {
  // 返回：{ dateType, workStartTime, workStartMinutes, overtimeStartTime, overtimeStartMinutes, isWeekendOrHoliday }
}
```

**验证**：
- 测试工作日返回 8:30
- 测试周末返回 11:00
- 测试 `mockStartTime` 覆盖功能

---

### 任务 3：创建上午工时计算函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 创建 `calculateMorningHours(workStartMinutes, endMinutes, isWorkday)` 函数
2. 实现工作日计算逻辑：`min(endMinutes, 12:30) - workStartMinutes`
3. 应用 0.5h 粒度向下取整
4. 限制最多 4 小时
5. 周末/节假日返回 0

**验证**：
- 测试工作日正常情况
- 测试早于 12:30 下班
- 测试超过 4 小时限制
- 测试周末返回 0

---

### 任务 4：创建下午工时计算函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 创建 `calculateAfternoonHours(workStartMinutes, endMinutes, isWorkday)` 函数
2. 实现工作日计算逻辑：`min(endMinutes, 17:30) - 13:30`
3. 应用 0.5h 粒度向下取整
4. 限制最多 4 小时
5. 周末/节假日返回 0

**验证**：
- 测试工作日正常情况
- 测试早于 13:30 下班
- 测试超过 4 小时限制
- 测试周末返回 0

---

### 任务 5：创建加班工时计算函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 创建 `calculateOvertimeHours(endMinutes, overtimeStartMinutes)` 函数
2. 实现计算逻辑：`max(0, endMinutes - overtimeStartMinutes)`
3. 应用 0.5h 粒度向下取整
4. 确保最少 0 小时

**验证**：
- 测试工作日加班情况
- 测试周末/节假日加班情况
- 测试早于加班开始时间返回 0

---

### 任务 6：创建核心工时计算函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 创建 `calculateWorkHours(endTime, options)` 主函数
2. 集成模糊时间处理（调用 `applyFuzzyTimePlus1`）
3. 调用时间配置函数获取配置
4. 调用各子计算函数计算各部分工时
5. 计算正常工时和总工时（区分工作日和周末/节假日）
6. 返回完整结果对象

**函数签名**：
```javascript
function calculateWorkHours(endTime, options = {}) {
  // options: { date, mockStartTime, config: { fuzzyTime, overtimeStartWorkday, overtimeStartWeekend }, applyFuzzyTime }
  // 返回：{ morningHours, afternoonHours, workHours, overtimeHours, workHoursAll, workStartTime, overtimeStartTime, isWeekendOrHoliday, dateType, processedEndTime, originalEndTime, fuzzyTimeApplied, fuzzyTimeMinutes, ... }
}
```

**验证**：
- 测试工作日完整流程
- 测试周末/节假日完整流程
- 测试模糊时间处理
- 测试 `mockStartTime` 参数
- 测试时间精度（0.5h 粒度）

---

### 任务 7：导出新函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 在 `module.exports` 中添加 `calculateWorkHours`
2. 添加辅助函数导出（如需要）：`getTimeConfiguration`, `calculateMorningHours`, `calculateAfternoonHours`, `calculateOvertimeHours`
3. 保持 `calculateWorkAndOvertimeHours` 暂时不删除（向后兼容）

**验证**：
- 检查 `src/utils/index.js` 是否需要更新导出

---

### 任务 8：迁移 reportGenerator.js
**文件**：`src/reportGenerator.js`

**步骤**：
1. 更新导入语句：添加 `calculateWorkHours`
2. 修改 `generateReport` 方法中的工时计算调用
3. 使用新函数替换 `calculateWorkAndOvertimeHours`
4. 保持返回值使用方式不变（解构赋值）

**验证**：
- 运行日报生成测试
- 检查生成的日报工时数据是否正确

---

### 任务 9：迁移 generateInitialReport.js
**文件**：`src/monthlyReport/generateInitialReport.js`

**步骤**：
1. 更新导入语句：添加 `calculateWorkHours`
2. 修改工时计算调用（两处：工时统计部分和项目部分）
3. 使用新函数替换 `calculateWorkAndOvertimeHours`
4. 保持逻辑不变（方案A和方案B的对比）

**验证**：
- 运行初始月报生成测试
- 检查工时计算结果是否正确

---

### 任务 10：更新 overtimeForm.js（如需要）
**文件**：`src/overtimeForm.js`

**步骤**：
1. 检查是否需要使用新函数计算工时（当前只填写时间，不计算工时）
2. 如果需要，添加导入和调用
3. 使用 `result.overtimeStartTime` 填写"起"列

**验证**：
- 运行加班申请表填写测试
- 检查填写的时间是否正确

---

### 任务 11：删除旧函数
**文件**：`src/utils/dateUtils.js`

**步骤**：
1. 确认所有调用点已迁移
2. 删除 `calculateWorkAndOvertimeHours` 函数
3. 从 `module.exports` 中移除导出
4. 更新 `src/utils/index.js`（如果导出了该函数）

**验证**：
- 搜索代码库确认没有遗留调用
- 运行所有测试确保无错误

---

### 任务 12：编写单元测试
**文件**：`tests/unit/utils/dateUtils.test.js`（或新建）

**步骤**：
1. 为 `calculateWorkHours` 编写测试用例
2. 测试工作日各种场景
3. 测试周末/节假日场景
4. 测试边界情况
5. 测试模糊时间处理
6. 测试时间精度（0.5h 粒度）

**验证**：
- 运行测试：`npm test` 或 `jest tests/unit/utils/dateUtils.test.js`

---

## 注意事项

1. **时间格式**：统一使用 "HH:mm" 或 "HH:mm:ss"，内部转换为分钟数计算
2. **时间精度**：所有工时计算使用 0.5h 粒度（30 分钟），向下取整
3. **模糊时间**：默认应用，可通过 `applyFuzzyTime: false` 禁用
4. **向后兼容**：过渡期保持 `calculateWorkAndOvertimeHours`，迁移完成后再删除
5. **错误处理**：无效时间格式、无效日期等边界情况需要处理

---

## 验收标准

1. ✅ 所有模块使用统一的工时计算逻辑
2. ✅ 计算结果与加班申请表逻辑一致
3. ✅ 支持工作日和周末/节假日两种场景
4. ✅ 正确处理模糊时间和时间精度
5. ✅ 所有调用点已迁移
6. ✅ 旧函数已删除
7. ✅ 单元测试覆盖主要场景
