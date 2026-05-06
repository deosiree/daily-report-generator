# 测试指南

适用对象：需要验证安装、命令或改动是否正常的使用者。  
本页讲“怎么运行测试”；测试目录结构和命名约定仍见 `tests/README.md`。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## 常用命令

```bash
npm test
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:coverage
npm run test:watch
npm run test:ui
```

## 建议的检查顺序

### 1. 先验证命令入口

```bash
npm run
```

确认 `monthly`、`monthly:final`、`weekly` 等脚本都已出现。

### 2. 跑完整测试

```bash
npm test
```

### 3. 只验证某一类问题

- 单元测试：`npm run test:unit`
- 集成测试：`npm run test:integration`
- E2E：`npm run test:e2e`

### 4. 看覆盖率或交互界面

- 覆盖率：`npm run test:coverage`
- UI：`npm run test:ui`

## 手动验证建议

除了自动化测试，建议至少做一次手动检查：

- 执行 `npm start`，确认日报能生成
- 执行 `npm run weekly`，确认周报能生成
- 执行 `npm run monthly`，确认初始月报和 `工作内容参考.xlsx` 能生成
- 执行 `npm run monthly:final`，确认最终月报能生成

## 相关文档

- 测试目录说明：[../../tests/README.md](../../tests/README.md)
- 命令参考：[../reference/commands.md](../reference/commands.md)
- 故障排查：[troubleshooting.md](troubleshooting.md)
