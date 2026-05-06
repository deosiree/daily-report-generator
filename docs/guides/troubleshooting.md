# 故障排查

适用对象：命令执行失败、数据缺失或截图未被识别时的排查。  
本页只保留高频问题，避免和命令/配置页重复。

- 返回项目首页：[../../README.md](../../README.md)
- 返回文档首页：[../README.md](../README.md)

## Git 提交记录为空

可能原因：

- `gitRepositories` 路径配置错误
- 配置路径不是 Git 仓库，或根目录过大
- 目标日期当天没有提交

建议排查：

- 检查 `config.json` 中的 `gitRepositories`
- 优先直接配置具体仓库路径，而不是过大的根目录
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

- 先执行 `npm run monthly`
- 关闭已打开的 Excel 文件，再执行 `npm run monthly:final`
- 检查目标月份目录下是否存在 `初始月报.md` 和 `工作内容参考.xlsx`

## PowerShell 脚本无法执行

如果提示脚本被禁止执行：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## 依赖安装失败

建议依次检查：

- `node --version` 是否满足项目要求
- `npm install` 是否在项目根目录执行
- 必要时清理缓存：

```bash
npm cache clean --force
```

若网络问题明显，可切换镜像：

```bash
npm config set registry https://registry.npmmirror.com
```
