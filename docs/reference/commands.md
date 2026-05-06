# 命令参考

适用对象：需要快速查命令、参数和直连入口的使用者。  
本页不解释 npm 基础概念，只记录项目实际可执行命令。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## 核心命令

| 命令 | 实际执行 | 作用 |
|------|----------|------|
| `npm start` | `node src/generateReport.js` | 生成当日日报 |
| `npm run weekly` | `node src/generateWeeklyReport.js` | 生成周报 |
| `npm run monthly` | `node src/generateMonthlyReport.js` | 生成初始月报和工作内容参考 |
| `npm run monthly:final` | `node src/generateMonthlyReport.js --final` | 生成最终月报 |
| `npm test` | `vitest run` | 运行全部测试 |

## 其他脚本

| 命令 | 实际执行 | 作用 |
|------|----------|------|
| `npm run dev` | `nodemon src/generateReport.js` | 开发模式运行日报入口 |
| `npm run test:ui` | `vitest --ui` | 打开 Vitest UI |
| `npm run test:watch` | `vitest --watch` | 监视模式测试 |
| `npm run test:coverage` | `vitest --coverage` | 生成覆盖率 |
| `npm run test:unit` | `vitest run tests/unit` | 只跑单元测试 |
| `npm run test:integration` | `vitest run tests/integration` | 只跑集成测试 |
| `npm run test:e2e` | `vitest run tests/e2e` | 只跑 E2E |
| `npm run clipboard:once` | `node scripts/clipboard-once.js` | 读取一次剪贴板内容 |
| `npm run setup-sharex` | `node scripts/setup-sharex-path.js` | 输出 ShareX 推荐配置路径 |
| `npm run test-screenshots` | `node scripts/test-screenshot-recursive.js` | 测试截图递归搜索 |
| `npm run test-screenshot-path` | `node scripts/test-screenshot-path.js` | 检查截图路径和 Markdown 格式 |

## 直接运行入口

### 日报

```bash
node src/generateReport.js
node src/generateReport.js --mockDate 2026-04-24
node src/generateReport.js --mockStart 08:30 --mockEnd 18:30 --mockDate 2026-04-24
```

### 周报

```bash
node src/generateWeeklyReport.js
```

### 月报

```bash
node src/generateMonthlyReport.js
node src/generateMonthlyReport.js 2026 2
node src/generateMonthlyReport.js --final
node src/generateMonthlyReport.js 2026 2 --final
```

## 查看所有脚本

```bash
npm run
```
