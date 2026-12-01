# 故障排查

适用对象：命令执行失败、数据缺失或截图未被识别时的排查。  
本页只保留高频问题，避免和命令/配置页重复。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## Git 提交记录为空

可能原因：

- `gitRepositories` 为空、路径已迁移，或配置项不是仓库根目录
- 目标日期当天没有提交

建议排查：

- 检查 `config.local.json` 中的 `gitRepositories`；没有该文件时检查 `config.json`
- 逐个填写实际仓库根目录；配置仓库所在的父目录不会自动发现子仓库
- 手动执行 `git log` 验证目标日期是否有提交

## 截图未被收集

可能原因：

- 截图不在 `screenshotDir` 或其子目录
- 扩展名不受支持
- 文件修改时间不是目标日期

建议排查：

- 检查目录路径和子目录位置
- 检查扩展名是否为 `png`、`jpg`、`jpeg`
- 检查文件属性中的修改时间

## 月报生成失败

可能原因：

- 当月日报不存在
- `工作内容参考.xlsx` 被占用
- 阶段 3 运行时缺少阶段 1 产物

建议排查：

- 先执行 `pnpm monthly`
- 关闭已打开的 Excel 文件，再执行 `pnpm monthly:final`
- 检查目标月份目录下是否存在 `初始月报.md` 和 `工作内容参考.xlsx`

## 日维归纳月报没有摘要

可能原因：

- 根目录缺少 `.env`
- `DEEPSEEK_API_KEY` / `DEEPSEEK_MODEL` 未配置
- 模型请求失败或超时

建议排查：

- 检查 `.env` 中的 `DEEPSEEK_*` 字段
- 重新执行 `pnpm monthly:dailySum`
- 若仍失败，先确认文档是否已生成且 commit 列表仍存在；这是降级后的正常行为

## PowerShell 脚本无法执行

如果提示脚本被禁止执行：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## 依赖安装失败

建议依次检查：

- `node --version` 是否满足项目要求
- `pnpm install` 是否在项目根目录执行
- 必要时清理缓存：

```bash
pnpm store prune
```

若网络问题明显，可切换镜像：

```bash
pnpm config set registry https://registry.npmjs.org/
```
