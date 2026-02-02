# 测试规范指南

本文档介绍软件测试的各个层次和类型，帮助你建立完整的测试意识。

## 目录

1. [单元测试 (Unit Tests)](#单元测试-unit-tests)
2. [集成测试 (Integration Tests)](#集成测试-integration-tests)
3. [端到端测试 (End-to-End Tests)](#端到端测试-end-to-end-tests)
4. [功能测试 (Functional Tests)](#功能测试-functional-tests)
5. [性能测试 (Performance Tests)](#性能测试-performance-tests)
6. [安全测试 (Security Tests)](#安全测试-security-tests)
7. [用户验收测试 (UAT)](#用户验收测试-uat)
8. [回归测试 (Regression Tests)](#回归测试-regression-tests)

---

## 单元测试 (Unit Tests)

**难度级别**: ⭐ (最基础)

### 什么是单元测试？

单元测试是对软件中最小可测试单元（通常是函数、方法或类）的测试。它隔离测试代码的各个部分，确保每个部分都能独立正常工作。

### 测试对象

- 单个函数
- 单个方法
- 单个类
- 单个组件

### 何时使用

- 开发新功能时
- 重构代码时
- 修复bug时
- Code Review前

### 示例

```javascript
// 被测试的函数
function add(a, b) {
  return a + b;
}

// 单元测试
test('add函数应该正确相加两个数字', () => {
  expect(add(1, 2)).toBe(3);
  expect(add(-1, 1)).toBe(0);
});
```

### 优势

- 快速定位问题
- 执行速度快
- 易于编写和维护
- 充当代码文档

### 注意事项

- 避免依赖外部服务（数据库、API等）
- 使用mock隔离外部依赖
- 测试覆盖率要达到70%以上

---

## 集成测试 (Integration Tests)

**难度级别**: ⭐⭐

### 什么是集成测试？

集成测试验证多个单元或模块组合在一起时的交互是否正常工作。它检查组件之间的接口和数据流。

### 测试对象

- 模块间的交互
- API端点
- 数据库连接
- 第三方服务集成

### 何时使用

- 单元测试通过后
- 确认模块间的数据传递
- 验证外部依赖集成

### 示例

```javascript
// 测试API端点
test('创建用户API应该正确保存用户到数据库', async () => {
  const response = await request(app)
    .post('/api/users')
    .send({ name: '张三', email: 'zhang@example.com' });
  
  expect(response.status).toBe(201);
  expect(response.body.name).toBe('张三');
  
  // 验证数据库中确实保存了
  const user = await db.users.findOne({ email: 'zhang@example.com' });
  expect(user).toBeTruthy();
});
```

### 优势

- 发现模块间的不兼容问题
- 验证接口契约
- 测试真实环境下的交互

### 注意事项

- 需要测试环境或模拟环境
- 执行速度比单元测试慢
- 可能需要外部依赖

---

## 端到端测试 (End-to-End Tests)

**难度级别**: ⭐⭐⭐

### 什么是端到端测试？

E2E测试模拟真实用户的完整操作流程，从开始到结束验证整个应用的功能。它在真实或接近真实的环境中运行测试。

### 测试对象

- 完整的用户场景
- 跨页面流程
- 真实浏览器或设备
- 完整的业务流程

### 何时使用

- 发布前
- 验证关键用户路径
- 回归测试核心功能

### 示例

```javascript
// 使用Cypress进行E2E测试
describe('用户登录流程', () => {
  it('用户应该能够成功登录并查看仪表板', () => {
    cy.visit('/login');
    cy.get('#email').type('user@example.com');
    cy.get('#password').type('password123');
    cy.get('button[type="submit"]').click();
    
    cy.url().should('include', '/dashboard');
    cy.contains('欢迎回来').should('be.visible');
  });
});
```

### 优势

- 测试真实用户场景
- 发现集成问题和UI问题
- 提高对应用的信心

### 注意事项

- 执行速度慢
- 维护成本高
- 可能不稳定（flaky tests）
- 需要完整的测试环境

---

## 功能测试 (Functional Tests)

**难度级别**: ⭐⭐⭐

### 什么是功能测试？

功能测试验证应用是否按照需求规格说明正确工作。它基于用户需求和功能规格进行测试。

### 测试对象

- 业务需求
- 功能规格
- 用户故事
- 验收标准

### 何时使用

- 功能开发完成后
- 验证需求实现
- 用户验收前

### 示例

```javascript
describe('购物车功能测试', () => {
  test('用户应该能够添加商品到购物车', () => {
    // 打开商品页面
    // 点击添加到购物车
    // 验证购物车显示该商品
    // 验证数量增加
  });
  
  test('用户应该能够删除购物车中的商品', () => {
    // 打开购物车
    // 点击删除按钮
    // 验证商品被移除
    // 验证总价更新
  });
});
```

### 常见测试类型

- 正向测试：验证功能按预期工作
- 负向测试：验证错误处理
- 边界测试：测试边界条件
- 验证测试：验证业务规则

### 优势

- 确保符合业务需求
- 发现功能缺陷
- 验证用户场景

---

## 性能测试 (Performance Tests)

**难度级别**: ⭐⭐⭐⭐

### 什么是性能测试？

性能测试评估应用在不同条件下的响应时间、吞吐量、资源使用率等性能指标。

### 测试类型

#### 1. 负载测试 (Load Testing)
在预期负载下测试系统性能
```javascript
// 模拟100个并发用户
test('100个并发用户访问首页', async () => {
  const promises = Array(100).fill().map(() => 
    fetch('https://example.com')
  );
  const results = await Promise.all(promises);
  results.forEach(response => {
    expect(response.status).toBe(200);
  });
});
```

#### 2. 压力测试 (Stress Testing)
测试系统在超出预期负载时的表现
```javascript
// 模拟10000个并发用户
test('极端压力测试 - 10000个并发用户', async () => {
  // 测试系统是否崩溃或降级
});
```

#### 3. 耐久测试 (Endurance Testing)
长时间运行测试，检查内存泄漏等问题

### 关键指标

- 响应时间 (Response Time)
- 吞吐量 (Throughput)
- 并发用户数 (Concurrent Users)
- CPU使用率
- 内存使用率
- 错误率

### 工具

- JMeter
- k6
- Gatling
- Lighthouse (Web性能)

### 何时使用

- 性能优化后
- 上线前
- 定期性能监控

---

## 安全测试 (Security Tests)

**难度级别**: ⭐⭐⭐⭐

### 什么是安全测试？

安全测试识别应用中的安全漏洞和风险，保护应用免受攻击。

### 常见安全测试

#### 1. 认证和授权测试
```javascript
test('未登录用户应该无法访问受保护路由', async () => {
  const response = await request(app).get('/admin/dashboard');
  expect(response.status).toBe(401);
});

test('普通用户应该无法访问管理员功能', async () => {
  const token = loginAsUser('user@example.com', 'password');
  const response = await request(app)
    .get('/admin/users')
    .set('Authorization', `Bearer ${token}`);
  expect(response.status).toBe(403);
});
```

#### 2. 输入验证测试
```javascript
test('应该防止SQL注入攻击', async () => {
  const maliciousInput = "'; DROP TABLE users; --";
  const response = await request(app)
    .get(`/search?q=${maliciousInput}`);
  expect(response.status).not.toBe(500);
});
```

#### 3. XSS攻击测试
```javascript
test('应该防止XSS攻击', async () => {
  const xssPayload = '<script>alert("XSS")</script>';
  const response = await request(app)
    .post('/comments')
    .send({ content: xssPayload });
  
  expect(response.body.content).not.toContain('<script>');
});
```

### 常见安全问题

- SQL注入
- XSS跨站脚本
- CSRF跨站请求伪造
- 敏感数据泄露
- 认证绕过
- 权限提升

### 工具

- OWASP ZAP
- Burp Suite
- SonarQube
- Snyk

### 何时使用

- 开发阶段（代码审查）
- 测试阶段（渗透测试）
- 上线前（安全审计）
- 定期安全扫描

---

## 用户验收测试 (UAT)

**难度级别**: ⭐⭐⭐⭐⭐

### 什么是UAT？

用户验收测试是最终用户在实际或接近实际的环境中，验证应用是否满足业务需求和用户期望的测试。

### 测试重点

- 业务流程完整性
- 用户界面友好性
- 功能符合需求
- 用户体验流畅

### 测试场景

```gherkin
# 用户故事格式
Feature: 用户购买商品

  Scenario: 用户成功购买商品
    Given 用户登录了账户
    And 用户浏览了商品页面
    When 用户将商品添加到购物车
    And 用户完成支付
    Then 用户应该收到订单确认邮件
    And 库存应该相应减少
```

### 参与者

- 产品经理
- 真实用户
- 业务分析师
- QA团队

### 何时使用

- 发布前
- Beta版本测试
- 客户验收

### 成功标准

- 所有关键场景通过
- 用户满意度达标
- 没有阻塞性bug
- 性能满足要求

---

## 回归测试 (Regression Tests)

**难度级别**: ⭐⭐⭐

### 什么是回归测试？

回归测试确保代码修改后，原有的功能没有被破坏。它包括重新运行之前的测试用例。

### 回归测试类型

#### 1. 完全回归测试
重新运行所有测试用例（适用于重大更新）

#### 2. 部分回归测试
只运行与修改相关的测试（适用于小改动）

#### 3. 自动化回归测试
使用自动化工具定期运行测试

```javascript
// 回归测试示例
describe('回归测试套件', () => {
  // 所有核心功能的测试
  test('用户注册功能仍然正常工作', () => {});
  test('用户登录功能仍然正常工作', () => {});
  test('商品搜索功能仍然正常工作', () => {});
  test('购物车功能仍然正常工作', () => {});
  test('支付流程仍然正常工作', () => {});
});
```

### 何时执行

- 每次代码修改后
- 每次bug修复后
- 每次新功能添加后
- 定期（如每天、每周）

### 最佳实践

- 自动化所有回归测试
- 建立稳定的测试套件
- 持续集成中包含回归测试
- 维护测试用例库

---

## 测试金字塔

```
        /\
       /E2E\      - 少量
      /------\
     / 集成  \    - 适量
    /----------\
   /   单元    \  - 大量
  /____________\
```

- **单元测试**: 底层，最多，快速
- **集成测试**: 中层，适中
- **E2E测试**: 顶层，最少，慢

---

## 最佳实践

### 1. 测试命名规范
```javascript
// 好的命名
test('当用户输入无效邮箱时，应该显示错误信息', () => {});

// 不好的命名
test('测试邮箱', () => {});
```

### 2. 测试组织
- 按功能模块组织
- 使用describe分组
- 保持测试独立性

### 3. 测试数据
- 使用固定的测试数据
- 在beforeEach中重置状态
- 避免依赖测试顺序

### 4. 测试覆盖率
- 单元测试: > 70%
- 关键路径: 100%
- 整体代码: > 80%

### 5. 持续集成
- 每次提交运行测试
- PR必须通过测试
- 测试失败阻止合并

---

## 常用测试工具

### JavaScript/TypeScript
- **Jest**: 单元测试框架
- **Vitest**: 快速单元测试框架
- **Mocha**: 灵活的测试框架
- **Cypress**: E2E测试框架
- **Playwright**: 现代E2E测试
- **Supertest**: API测试

### Python
- **Pytest**: 单元测试框架
- **unittest**: 标准库
- **Selenium**: E2E测试
- **Locust**: 性能测试

### Java
- **JUnit**: 单元测试
- **TestNG**: 测试框架
- **Selenium**: E2E测试
- **JMeter**: 性能测试

---

## 总结

| 测试类型 | 难度 | 速度 | 成本 | 执行频率 |
|---------|------|------|------|---------|
| 单元测试 | ⭐ | ⚡ 快 | 💰 低 | 每次提交 |
| 集成测试 | ⭐⭐ | 🚶 中等 | 💰💰 中 | 每日 |
| 功能测试 | ⭐⭐⭐ | 🚶 中等 | 💰💰 中 | 每个迭代 |
| E2E测试 | ⭐⭐⭐ | 🐢 慢 | 💰💰💰 高 | 每周 |
| 性能测试 | ⭐⭐⭐⭐ | 🐢 慢 | 💰💰💰 高 | 每月 |
| 安全测试 | ⭐⭐⭐⭐ | 🐢 慢 | 💰💰💰💰 很高 | 每季度 |
| UAT | ⭐⭐⭐⭐⭐ | 🐢 慢 | 💰💰💰💰 很高 | 发布前 |
| 回归测试 | ⭐⭐⭐ | 🚶 中等 | 💰💰💰 高 | 每次更新 |

---

## 学习路径

1. **入门阶段** (1-2周)
   - 学习单元测试基础
   - 掌握测试框架使用
   - 编写第一个测试

2. **进阶阶段** (2-4周)
   - 学习集成测试
   - 掌握mock和stub
   - 理解测试覆盖率

3. **高级阶段** (1-2个月)
   - 学习E2E测试
   - 掌握性能测试
   - 理解测试金字塔

4. **专家阶段** (持续)
   - 掌握安全测试
   - 优化测试策略
   - 建立测试文化

---

## 参考资源

- [Jest文档](https://jestjs.io/)
- [Vitest文档](https://vitest.dev/)
- [Cypress文档](https://docs.cypress.io/)
- [Testing Library](https://testing-library.com/)
- [OWASP安全指南](https://owasp.org/)
