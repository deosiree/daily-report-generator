# npm 命令说明文档

## 📋 什么是 package.json？

`package.json` 是 Node.js 项目的**配置文件**，就像项目的"身份证"和"说明书"。

在这个文件中，你可以找到：
- 项目名称和版本
- 项目依赖（需要安装的软件包）
- **npm 命令**（`npm run xxx` 这些命令）

## 🎯 npm 命令在哪里定义？

所有 `npm run xxx` 命令都定义在 **`package.json`** 文件的 `"scripts"` 部分。

### 文件位置

```
daily-report-generator/
└── package.json  ← 就是这个文件！
```

## 📖 如何查看命令？

### 方法一：打开文件查看

1. 用记事本或任何文本编辑器打开 `package.json`
2. 找到 `"scripts"` 这一部分
3. 里面就是所有可用的命令

### 方法二：命令行查看

在项目目录下运行：

```bash
npm run
```

这会列出所有可用的命令。

## 🔍 当前项目的命令列表

根据 `package.json`，你的项目有以下命令：

### 1. `npm start`
```bash
npm start
```
**作用**：启动主程序（监控系统事件，自动生成日报）  
**实际执行**：`node src/index.js`

---

### 2. `npm run dev`
```bash
npm run dev
```
**作用**：开发模式启动（代码修改后自动重启）  
**实际执行**：`nodemon src/index.js`  
**说明**：适合开发时使用，修改代码后会自动重启程序

---

### 3. `npm test`
```bash
npm test
```
**作用**：运行测试脚本  
**实际执行**：`node src/test.js`  
**说明**：测试各个功能模块是否正常工作

---

### 4. `npm run setup-sharex`
```bash
npm run setup-sharex
```
**作用**：显示 ShareX 配置路径信息  
**实际执行**：`node scripts/setup-sharex-path.js`  
**说明**：帮助配置 ShareX 截图工具的保存路径

---

### 5. `npm run test-screenshots`
```bash
npm run test-screenshots
```
**作用**：测试截图搜索功能  
**实际执行**：`node scripts/test-screenshot-recursive.js`  
**说明**：检查是否能正确找到截图文件（包括子目录中的）

---

## 📝 package.json 文件结构说明

```json
{
  "name": "daily-report-generator",     // 项目名称
  "version": "1.0.0",                    // 版本号
  "description": "...",                   // 项目描述
  
  "scripts": {                            // ← 命令定义在这里！
    "start": "node src/index.js",         // npm start 执行的命令
    "dev": "nodemon src/index.js",        // npm run dev 执行的命令
    "test": "node src/test.js",           // npm test 执行的命令
    "setup-sharex": "...",                 // npm run setup-sharex 执行的命令
    "test-screenshots": "..."             // npm run test-screenshots 执行的命令
  },
  
  "dependencies": {                       // 项目依赖（运行时需要）
    "chalk": "^4.1.2",
    "dayjs": "^1.11.10",
    ...
  },
  
  "devDependencies": {                    // 开发依赖（开发时需要）
    "nodemon": "^3.0.2"
  }
}
```

## 💡 如何添加新命令？

如果你想添加新的命令，只需要在 `package.json` 的 `"scripts"` 部分添加：

```json
{
  "scripts": {
    "start": "node src/index.js",
    "新命令名": "要执行的命令"
  }
}
```

例如，添加一个清理临时文件的命令：

```json
{
  "scripts": {
    "start": "node src/index.js",
    "clean": "rm -rf temp/*"
  }
}
```

然后就可以运行：
```bash
npm run clean
```

## 🎓 常用 npm 命令（不定义在 package.json 中）

这些是 npm 自带的命令，不需要在 package.json 中定义：

- `npm install` - 安装项目依赖
- `npm install 包名` - 安装新的软件包
- `npm uninstall 包名` - 卸载软件包
- `npm list` - 查看已安装的包
- `npm update` - 更新所有包
- `npm run` - 查看所有自定义命令

## 📚 快速参考

| 命令 | 作用 | 使用场景 |
|------|------|----------|
| `npm start` | 启动主程序 | 日常使用，启动监控服务 |
| `npm run dev` | 开发模式启动 | 修改代码时使用 |
| `npm test` | 运行测试 | 检查功能是否正常 |
| `npm run setup-sharex` | 显示 ShareX 配置 | 配置截图工具时使用 |
| `npm run test-screenshots` | 测试截图搜索 | 检查截图是否能被找到 |

## ❓ 常见问题

### Q: 为什么有些命令用 `npm start`，有些用 `npm run xxx`？

**A**: 
- `npm start` 是特殊命令，可以直接运行
- 其他自定义命令需要用 `npm run 命令名`
- `npm test` 也是特殊命令，可以直接运行

### Q: 命令执行失败怎么办？

**A**: 
1. 检查命令拼写是否正确
2. 确认在项目根目录下运行（有 package.json 的目录）
3. 查看错误信息，通常是文件路径或依赖问题
4. 确保已安装依赖：`npm install`

### Q: 如何查看命令实际执行了什么？

**A**: 
- 打开 `package.json` 文件
- 找到 `"scripts"` 部分
- 查看对应命令的值（等号右边的内容）

### Q: 可以修改命令吗？

**A**: 
- 可以！直接编辑 `package.json` 文件
- 修改后保存即可
- 注意：不要破坏 JSON 格式（逗号、引号等）

## 🎯 总结

- ✅ 所有 `npm run xxx` 命令都在 **`package.json`** 文件中
- ✅ 在 `"scripts"` 部分定义
- ✅ 格式：`"命令名": "实际执行的命令"`
- ✅ 可以用任何文本编辑器查看和编辑

记住：**package.json = 项目的配置文件 = 命令的定义文件**

