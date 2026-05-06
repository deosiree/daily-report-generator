# Git 忽略规则

适用对象：需要理解为什么截图、日报文件不入库的维护者。  
本页只说明项目规则，不展开 Git 教学。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## 目标

项目的 `.gitignore` 设计目标是：

- 保留 `screenshots/` 和 `reports/` 的目录结构
- 忽略截图、日报等运行产物
- 保留源代码和配置文件

## 当前约定

### `screenshots/`

- 图片文件会被忽略
- 目录结构和 `.gitkeep` 会被保留
- 子目录同样适用

### `reports/`

- 报告类 Markdown 文件默认不入库
- 目录结构和 `.gitkeep` 会被保留

## 为什么需要 `.gitkeep`

Git 不跟踪空目录。  
为了保留目录结构，项目使用 `.gitkeep` 作为占位文件。

## 常用检查命令

查看哪些文件被忽略：

```bash
git status --ignored
```

检查某个文件被哪条规则命中：

```bash
git check-ignore -v screenshots/2025-12/example.png
```

## 首次整理已跟踪产物

如果运行产物已经被 Git 跟踪，可执行：

```bash
git rm --cached reports/**/*.md
git rm --cached screenshots/**/*.png screenshots/**/*.jpg
git add .gitignore reports/.gitkeep screenshots/.gitkeep
git commit -m "chore: ignore generated reports and screenshots"
```
