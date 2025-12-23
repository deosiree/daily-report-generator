@echo off
chcp 65001 >nul
title 抓取剪贴板文字到日报 notes

REM 切换到脚本所在目录（这里是 scripts 目录）
cd /d "%~dp0/.."

REM 检查 Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)

echo ===========================================
echo   正在抓取当前剪贴板中的文字...
echo ===========================================
echo.

REM 调用同目录下的脚本
node "%~dp0clipboard-once.js"

echo.
echo 操作完成，按任意键关闭窗口...
pause >nul