# 测试文档

## 目录结构

```
tests/
├── unit/                # 单元测试
│   ├── utils/
│   ├── gitCollector.test.js
│   └── README.md
├── integration/           # 集成测试
│   ├── report-generation.test.js
│   ├── git-collection.test.js
│   └── README.md
├── e2e/                # 端到端测试
│   ├── full-workflow.test.js
│   └── README.md
├── fixtures/            # 测试数据
│   ├── git-commits.json
│   ├── screenshots/
│   └── sample-notes.txt
├── mocks/               # Mock 数据和函数
│   ├── fs-extra.js
│   ├── simple-git.js
│   └── screenshot-desktop.js
├── setup/               # 测试配置
│   └── vitest.setup.js
└── README.md           # 本文档
```

## 运行测试

### 运行所有测试
```bash
npm test
```

### 运行特定类型测试
```bash
# 单元测试
npm run test:unit

# 集成测试
npm run test:integration

# E2E 测试
npm run test:e2e
```

### 监视模式
```bash
npm run test:watch
```

### UI 模式
```bash
npm run test:ui
```

访问 http://localhost:51204/__vitest__/

### 覆盖率报告
```bash
npm run test:coverage
```

查看 `coverage/index.html`

## 测试命名约定

### 单元测试
- 文件名：`[module].test.js`
- 使用 `describe` 分组测试
- 使用 `test` 或 `it` 定义测试
- 使用 `expect` 进行断言

### 集成测试
- 测试多个模块的交互
- 测试实际文件系统操作
- 测试 Git 操作

### E2E 测试
- 测试完整的工作流程
- 从配置读取到报告生成
- 验证最终输出

## Mock 策略

### 外部依赖
- `fs-extra` → 使用 `tests/mocks/fs-extra.js`
- `simple-git` → 使用 `tests/mocks/simple-git.js`
- `screenshot-desktop` → 使用 `tests/mocks/screenshot-desktop.js`

### 日期时间
- 使用 `vi.useFakeTimers()` 模拟时间
- 使用自定义 Date 类模拟特定时间点

## 覆盖率目标

| 类型 | 目标 |
|------|------|
| 行覆盖率（Lines） | 85%+ |
| 函数覆盖率（Functions） | 90%+ |
| 分支覆盖率（Branches） | 80%+ |
| 语句覆盖率（Statements） | 85%+ |

## 故障排除

### 测试失败
1. 检查 Mock 是否正确设置
2. 检查测试数据路径
3. 查看详细错误信息

### 覆盖率不达标
1. 添加缺失的测试用例
2. 增加边界条件测试
3. 增加异常情况测试
