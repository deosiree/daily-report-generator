# 测试脚本目录

本目录包含所有功能的单元测试和集成测试脚本。

## 测试文件说明

### 单元测试

- **test-time-calculation.js** - 时间计算功能单元测试
  - 测试 `calculateWorkAndOvertimeHours` 函数
  - 测试工作时间、加班时间的计算逻辑
  - 测试精度计算（Math.floor）
  - 测试午休时间排除逻辑

### 功能测试

- **test-screenshot-path.js** - 截图路径格式测试
  - 测试截图路径的格式化
  - 测试 Markdown 路径格式

- **test-screenshot-recursive.js** - 递归截图搜索功能测试
  - 测试子目录中的截图搜索
  - 测试截图文件的识别和筛选

### 集成测试

- **test-integration.js** - 综合集成测试
  - 测试配置读取
  - 测试 Git 提交收集
  - 测试截图收集
  - 测试日报生成

## 运行测试

在项目根目录运行：

```bash
# 运行时间计算测试
node scripts/test/test-time-calculation.js

# 运行截图路径测试
node scripts/test/test-screenshot-path.js

# 运行递归截图测试
node scripts/test/test-screenshot-recursive.js

# 运行综合集成测试
node scripts/test/test-integration.js
```


