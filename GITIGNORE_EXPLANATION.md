# .gitignore 配置说明

## 📋 配置目的

`.gitignore` 文件用于告诉 Git 哪些文件和目录不需要版本控制。本项目配置的目的是：

- ✅ **保留目录结构**：截图目录和日报目录的结构会被保留
- ❌ **忽略文件内容**：目录中的实际文件（截图、日报等）不会被上传到 Git
- 📁 **保留源代码**：所有源代码文件都会被正常跟踪

## 🎯 配置的目录

### 1. 截图目录 (`screenshots/`)

**忽略的文件类型**：
- `.png` - PNG 格式截图
- `.jpg` / `.jpeg` - JPEG 格式截图
- `.gif` - GIF 格式图片
- `.bmp` - BMP 格式图片

**保留的内容**：
- 目录结构（包括子目录，如 `screenshots/2025-12/`）
- `.gitkeep` 文件（用于保留空目录）

**示例结构**：
```
screenshots/
├── .gitkeep                    # ✅ 会被提交
├── 2025-12/                    # ✅ 目录会被保留
│   └── .gitkeep                # ✅ 会被提交
└── screenshot.png              # ❌ 不会被提交
```

### 2. 日报目录 (`reports/`)

**忽略的文件类型**：
- `.md` - Markdown 格式日报
- `.txt` - 文本格式文件

**保留的内容**：
- 目录结构
- `.gitkeep` 文件

**示例结构**：
```
reports/
├── .gitkeep                    # ✅ 会被提交
└── 日报_2025-12-21.md          # ❌ 不会被提交
```

### 3. 其他忽略的内容

- `node_modules/` - Node.js 依赖包（不需要版本控制）
- `*.log` - 日志文件
- `.DS_Store` - macOS 系统文件
- `Thumbs.db` - Windows 缩略图文件
- 临时文件和缓存文件

## 🔍 .gitignore 规则说明

### 基本语法

- `目录名/` - 忽略整个目录
- `*.扩展名` - 忽略所有该扩展名的文件
- `目录/**/*` - 忽略目录下所有文件（包括子目录）
- `!规则` - 不忽略（例外规则）

### 本项目使用的规则

```gitignore
# 忽略所有截图文件
screenshots/**/*.png
screenshots/**/*.jpg

# 但保留目录结构
!screenshots/
!screenshots/**/
!screenshots/**/.gitkeep
```

**解释**：
1. `screenshots/**/*.png` - 忽略所有 PNG 文件（包括子目录中的）
2. `!screenshots/` - 不忽略 screenshots 目录本身
3. `!screenshots/**/` - 不忽略所有子目录
4. `!screenshots/**/.gitkeep` - 不忽略 .gitkeep 文件

## 📝 .gitkeep 文件的作用

Git 不会跟踪空目录。为了保留目录结构，我们使用 `.gitkeep` 文件：

- `.gitkeep` 是一个空文件（或包含注释）
- 它本身没有特殊含义，只是约定俗成的文件名
- 通过不忽略这个文件，Git 会保留目录结构

## ✅ 验证配置

### 检查哪些文件会被忽略

```bash
git status --ignored
```

### 检查特定文件是否被忽略

```bash
git check-ignore -v screenshots/2025-12/screenshot.png
```

### 查看 .gitignore 规则

```bash
git check-ignore -v screenshots/**/*
```

## 🚀 使用建议

### 1. 首次提交

如果目录中已经有文件，需要先清理：

```bash
# 查看会被忽略的文件
git status --ignored

# 如果之前已经提交了这些文件，需要移除跟踪
git rm --cached screenshots/**/*.png
git rm --cached reports/**/*.md

# 提交更改
git add .gitignore
git add screenshots/.gitkeep
git add reports/.gitkeep
git commit -m "配置 .gitignore，忽略截图和日报文件"
```

### 2. 日常使用

- 截图和日报文件会自动被忽略
- 目录结构会被保留
- 不需要手动操作

### 3. 如果需要临时提交某个文件

如果某个截图或日报需要提交（例如作为示例），可以：

```bash
# 方法1: 使用 -f 强制添加
git add -f screenshots/example.png

# 方法2: 修改 .gitignore，添加例外规则
# 在 .gitignore 中添加: !screenshots/example.png
```

## 🔧 常见问题

### Q: 为什么目录结构被保留了，但文件没有？

**A**: 这是预期的行为。`.gitignore` 配置为：
- 忽略目录中的文件（截图、日报等）
- 保留目录结构（通过 `.gitkeep` 文件）

### Q: 子目录会被保留吗？

**A**: 会的。`!screenshots/**/` 规则确保所有子目录都会被保留。

### Q: 如何添加新的忽略规则？

**A**: 编辑 `.gitignore` 文件，添加新的规则。例如：
```gitignore
# 忽略新的文件类型
*.bak
temp/
```

### Q: 如果误提交了应该忽略的文件怎么办？

**A**: 
```bash
# 移除跟踪（但保留本地文件）
git rm --cached 文件路径

# 提交更改
git commit -m "移除误提交的文件"
```

## 📚 参考

- [Git 官方文档 - gitignore](https://git-scm.com/docs/gitignore)
- [GitHub .gitignore 模板](https://github.com/github/gitignore)

