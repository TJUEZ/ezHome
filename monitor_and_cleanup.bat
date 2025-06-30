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

REM 调用增强清理脚本
call "%~dp0enhanced_cleanup.bat"