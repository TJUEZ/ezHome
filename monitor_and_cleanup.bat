@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo 智能家居系统监控器已启动...
echo 提示：当您想要停止所有服务时，请按任意键。
echo 或者您可以直接运行 stop_all.bat 来停止服务。
echo.

REM 等待用户按键或者检测服务状态
echo 按任意键停止所有服务...
pause >nul

echo.
echo 正在停止所有服务...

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

echo [3/3] 清理完成。
echo.
echo 所有智能家居控制系统服务已停止。
echo 窗口将在3秒后自动关闭...
timeout /t 3 /nobreak > nul
exit