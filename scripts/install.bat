@echo off
echo 正在安装日报自动生成工具...
echo.

REM 检查Node.js是否安装
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo 错误: 未检测到Node.js，请先安装Node.js
    pause
    exit /b 1
)

REM 检查 pnpm 是否安装
where pnpm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo 错误: 未检测到 pnpm，请先安装 pnpm
    echo 可执行: corepack enable ^&^& corepack prepare pnpm@10.11.0 --activate
    pause
    exit /b 1
)

REM 安装依赖
echo 正在安装依赖包...
call pnpm install

if %ERRORLEVEL% NEQ 0 (
    echo 依赖安装失败
    pause
    exit /b 1
)

echo.
echo 安装完成！
echo.
echo 使用说明:
echo 1. 编辑 config.json 配置文件
echo 2. 运行 pnpm start 启动监控服务
echo 3. 或运行 node src/generateReport.js 手动生成日报
echo.
pause















