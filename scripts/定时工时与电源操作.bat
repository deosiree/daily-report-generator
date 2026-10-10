@echo off
chcp 936 >nul
setlocal EnableExtensions EnableDelayedExpansion
title 定时工时与电源操作

cd /d "%~dp0\.."

echo ==========================================
echo       定时工时与电源操作
echo ==========================================
echo.
choice /c YN /n /m "是否计算工时并生成日报？ [Y]是 [N]否："
if errorlevel 2 (
    set "RUN_REPORT=0"
) else (
    set "RUN_REPORT=1"
)

:DurationMenu
echo.
echo 请选择倒计时时长：
echo   1. 1 小时
echo   2. 30 分钟
echo   3. 10 分钟
echo   4. 自定义小时
echo   5. 自定义分钟
echo   6. 立刻
echo   C. 取消
choice /c 123456C /n /m "请输入选项："
if errorlevel 7 goto Cancelled
if errorlevel 6 (
    set "TOTAL_SECONDS=0"
    goto BehaviorMenu
)
if errorlevel 5 goto CustomMinutes
if errorlevel 4 goto CustomHours
if errorlevel 3 (
    set "TOTAL_SECONDS=600"
    goto BehaviorMenu
)
if errorlevel 2 (
    set "TOTAL_SECONDS=1800"
    goto BehaviorMenu
)
set "TOTAL_SECONDS=3600"
goto BehaviorMenu

:CustomHours
set "CUSTOM_VALUE="
set /p "CUSTOM_VALUE=请输入小时数（非负整数）："
call :ParseNonNegativeInteger CUSTOM_VALUE 596523
if errorlevel 1 (
    echo [错误] 请输入 0 到 596523 之间的非负整数。
    goto CustomHours
)
set /a TOTAL_SECONDS=PARSED_VALUE*3600 >nul
goto BehaviorMenu

:CustomMinutes
set "CUSTOM_VALUE="
set /p "CUSTOM_VALUE=请输入分钟数（非负整数）："
call :ParseNonNegativeInteger CUSTOM_VALUE 35791394
if errorlevel 1 (
    echo [错误] 请输入 0 到 35791394 之间的非负整数。
    goto CustomMinutes
)
set /a TOTAL_SECONDS=PARSED_VALUE*60 >nul
goto BehaviorMenu

:BehaviorMenu
echo.
echo 倒计时结束后执行：
echo   1. 锁屏
echo   2. 睡眠
echo   3. 关机
echo   C. 取消
choice /c 123C /n /m "请输入选项："
if errorlevel 4 goto Cancelled
if errorlevel 3 (
    set "END_ACTION=shutdown"
    goto StartCountdown
)
if errorlevel 2 (
    set "END_ACTION=sleep"
    goto StartCountdown
)
set "END_ACTION=lock"

:StartCountdown
if "%RUN_REPORT%"=="1" call :GenerateReport "倒计时前"
echo.
echo 倒计时已开始。按 C 可取消本次待执行动作，按 N 继续等待。
set /a REMAINING=TOTAL_SECONDS
:CountdownLoop
if !REMAINING! LEQ 0 goto CountdownFinished
choice /c CN /n /t 1 /d N >nul
if errorlevel 2 (
    set /a REMAINING-=1
    goto CountdownLoop
)
goto Cancelled

:CountdownFinished
echo.
if "%END_ACTION%"=="lock" (
    echo 正在锁定屏幕...
    rundll32.exe user32.dll,LockWorkStation
    goto Done
)
if "%END_ACTION%"=="sleep" (
    echo 正在进入睡眠...
    rundll32.exe powrprof.dll,SetSuspendState 0,1,0
    if errorlevel 1 echo [错误] 睡眠命令执行失败。
    goto Done
)
echo 正在关机...
shutdown.exe /s /t 0
if errorlevel 1 echo [错误] 关机命令执行失败。
goto Done

:GenerateReport
echo.
echo [日报] %~1：正在生成工作日报...
where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，跳过本次日报生成。
    exit /b 1
)
node src\generateReport.js
if errorlevel 1 (
    echo [错误] 日报生成失败，仍将继续后续流程。
    exit /b 1
)
echo [日报] 生成完成。
exit /b 0

:ParseNonNegativeInteger
setlocal EnableDelayedExpansion
set "VALUE=!%~1!"
if not defined VALUE (
    endlocal
    exit /b 1
)
echo(!VALUE!| findstr /r /x "[0-9][0-9]*" >nul
if errorlevel 1 (
    endlocal
    exit /b 1
)
:StripLeadingZeroes
if "!VALUE!"=="0" goto ParseIntegerValue
if "!VALUE:~0,1!"=="0" (
    set "VALUE=!VALUE:~1!"
    goto StripLeadingZeroes
)
:ParseIntegerValue
set /a NUMBER=VALUE 2>nul
if errorlevel 1 (
    endlocal
    exit /b 1
)
if !NUMBER! LSS 0 (
    endlocal
    exit /b 1
)
if !NUMBER! GTR %~2 (
    endlocal
    exit /b 1
)
endlocal& set "PARSED_VALUE=%NUMBER%"& exit /b 0

:Cancelled
echo.
echo 已取消本次待执行动作。
goto Done

:Done
echo.
echo 脚本结束，按任意键关闭窗口。
pause >nul
exit /b 0
