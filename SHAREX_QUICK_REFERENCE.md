# ShareX 快速配置参考

## 🚀 一键获取配置路径

```bash
npm run setup-sharex
```

## 📋 配置清单

### 必需配置

- [ ] **截图保存路径**: `C:\Users\huiyan\Documents\Repertory\daily-report-generator\screenshots`
- [ ] **文件名模式**: `screenshot_%y-%mo-%d_%h-%mi-%s`
- [ ] **保存截图到文件**: ✅ 启用

### 推荐配置

- [ ] **图片格式**: PNG（无损）或 JPG（文件更小）
- [ ] **截图后行为**: 仅保存到文件（不上传）
- [ ] **快捷键**: 
  - 全屏截图: `Print Screen`
  - 区域截图: `Ctrl + Shift + S`
  - 窗口截图: `Alt + Print Screen`

## 🎯 配置步骤（30秒完成）

1. **打开 ShareX 设置**: `Ctrl + ,`
2. **点击 "路径" (Paths)**
3. **填入截图保存路径**: 运行 `npm run setup-sharex` 获取路径
4. **设置文件名模式**: `screenshot_%y-%mo-%d_%h-%mi-%s`
5. **启用保存到文件**: 在 "截图" 设置中勾选
6. **测试**: 按 `Print Screen` 截图，检查文件是否保存

## ✅ 验证配置

截图后检查：
- [ ] 文件出现在 `screenshots` 目录
- [ ] 文件名格式正确（如：`screenshot_2024-12-21_15-30-45.png`）
- [ ] 运行 `npm test` 测试，截图被正确识别

## 📚 详细文档

完整配置指南：查看 [SHAREX_SETUP.md](./SHAREX_SETUP.md)

## 💡 提示

- 使用绝对路径避免路径问题
- 文件名包含时间戳便于排序和识别
- 项目会自动识别当日截图，无需手动整理

