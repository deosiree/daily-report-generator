@echo off
chcp 65001 >nul
title 日报自动生成工具

echo ========================================
echo    日报自动生成工具
echo ========================================
echo.

cd /d "%~dp0"

REM 检查Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [错误] 未检测到Node.js，请先安装Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

REM 检查是否已安装依赖
if not exist "node_modules" (
    echo [提示] 首次运行，正在安装依赖...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
    echo.
)

REM 运行程序
echo [信息] 正在启动监控服务...
echo.
node src/index.js

pause















