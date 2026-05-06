# 截图指南

适用对象：需要把截图纳入日报的使用者。  
本页合并了原 ShareX 详细配置和快速参考。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## 基本规则

- 截图目录由 `config.json` 的 `screenshotDir` 决定
- 程序会递归扫描该目录及其子目录
- 支持 `png`、`jpg`、`jpeg`
- 只有目标日期当天的截图会被纳入日报

## 方式一：直接使用系统或其他截图工具

任意截图工具都可以，只要最终把文件保存到 `screenshotDir` 指向的目录。

建议：

- 文件名包含时间戳，便于排序和识别
- 优先使用绝对路径配置截图目录
- 可以按月份放入子目录，程序会自动递归识别

## 方式二：使用项目脚本

```powershell
powershell -ExecutionPolicy Bypass -File scripts\screenshot.ps1
```

适合手动触发截图，或绑定到自己的快捷方式。

## 方式三：使用 ShareX

### 快速配置

先获取推荐路径：

```bash
npm run setup-sharex
```

然后在 ShareX 中设置：

- 截图保存路径：填入上一步输出的目录
- 文件名模式：`screenshot_%y-%mo-%d_%h-%mi-%s`
- 保存截图到文件：启用
- 图片格式：PNG 或 JPG

推荐快捷键：

- 全屏截图：`Print Screen`
- 区域截图：`Ctrl + Shift + S`
- 窗口截图：`Alt + Print Screen`

### 验证

完成截图后检查：

- 文件是否出现在 `screenshots` 目录或其子目录
- 文件名是否符合预期
- 重新生成日报后，截图是否被收集

## 常见问题

### 截图没有被收集

- 检查是否保存到了 `screenshotDir` 或其子目录
- 检查文件扩展名是否为 `png`、`jpg`、`jpeg`
- 检查文件修改时间是否落在目标日期

### ShareX 保存路径不对

- 尽量使用绝对路径
- 确认 ShareX 中启用了“保存截图到文件”

更多排障见 [故障排查](troubleshooting.md)。
