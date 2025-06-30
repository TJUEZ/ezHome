@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo 智能清理工具 - 正在关闭所有相关服务和窗口...
echo.

REM 首先尝试优雅地关闭进程
echo [1/4] 发送关闭信号给Node.js进程...
for /f "tokens=2" %%i in ('tasklist /fi "imagename eq node.exe" /fo csv ^| find "node.exe"') do (
    echo      正在关闭 Node.js 进程 %%i
    taskkill /pid %%i 2>nul
)

echo [2/4] 发送关闭信号给Python进程...
for /f "tokens=2" %%i in ('tasklist /fi "imagename eq python.exe" /fo csv ^| find "python.exe"') do (
    echo      正在关闭 Python 进程 %%i
    taskkill /pid %%i 2>nul
)

REM 等待进程自然关闭
echo      等待进程自然关闭...
timeout /t 3 /nobreak > nul

REM 强制关闭残留进程
echo [3/4] 强制关闭残留进程...
taskkill /f /im python.exe 2>nul
taskkill /f /im node.exe 2>nul
taskkill /f /im npm.cmd 2>nul
echo      ✓ 所有进程已停止

REM 关闭特定标题的命令行窗口
echo [4/4] 关闭相关窗口...
REM 使用wmic来查找并关闭特定标题的窗口
for /f "tokens=2 delims=," %%i in ('wmic process where "name='cmd.exe'" get processid /format:csv ^| find /v "Node" ^| find /v "ProcessId"') do (
    if not "%%i"=="" (
        taskkill /f /pid %%i 2>nul
    )
)

REM 使用PowerShell关闭特定标题的窗口（更精确）
powershell -Command "Get-Process | Where-Object {$_.MainWindowTitle -like '*Frontend UI*' -or $_.MainWindowTitle -like '*Service Monitor*' -or $_.MainWindowTitle -like '*STM32 Simulator*' -or $_.MainWindowTitle -like '*Python Backend*'} | Stop-Process -Force" 2>nul

echo      ✓ 相关窗口已关闭
echo.
echo 清理完成！所有服务和窗口已关闭。
echo.
echo 窗口将在2秒后自动关闭...
timeout /t 2 /nobreak > nul
exit