@echo off
chcp 65001 >nul
echo 正在停止智能家居控制系统的所有服务...
echo.

REM 停止Python进程（后端和模拟器）
echo [1/3] 停止Python后端服务和STM32模拟器...
taskkill /f /im python.exe 2>nul
if %errorlevel% equ 0 (
    echo      ✓ Python服务已停止
) else (
    echo      - 没有发现运行中的Python服务
)

REM 停止Node.js进程（前端）
echo [2/3] 停止前端开发服务器...
taskkill /f /im node.exe 2>nul
if %errorlevel% equ 0 (
    echo      ✓ Node.js服务已停止
) else (
    echo      - 没有发现运行中的Node.js服务
)

REM 停止可能的npm进程
taskkill /f /im npm.cmd 2>nul

REM 关闭特定标题的窗口
echo [3/3] 关闭相关窗口...
taskkill /f /fi "WINDOWTITLE:Frontend UI*" 2>nul
taskkill /f /fi "WINDOWTITLE:Service Monitor*" 2>nul
taskkill /f /fi "WINDOWTITLE:STM32 Simulator*" 2>nul
taskkill /f /fi "WINDOWTITLE:Python Backend*" 2>nul
echo      ✓ 相关窗口已关闭

echo [4/4] 清理完成。
echo.
echo 所有智能家居控制系统服务已停止。
echo.
echo 按任意键退出...
pause >nul