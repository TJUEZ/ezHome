@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo 增强清理工具 - 正在彻底关闭所有服务和窗口...
echo.

REM 第一步：优雅关闭
echo [1/5] 尝试优雅关闭进程...
echo      - 发送SIGTERM信号给Node.js进程
taskkill /im node.exe 2>nul
echo      - 发送SIGTERM信号给Python进程
taskkill /im python.exe 2>nul
echo      - 等待进程响应...
timeout /t 2 /nobreak > nul

REM 第二步：强制关闭进程
echo [2/5] 强制关闭残留进程...
taskkill /f /im python.exe 2>nul
taskkill /f /im node.exe 2>nul
taskkill /f /im npm.cmd 2>nul
taskkill /f /im npm.exe 2>nul
echo      ✓ 所有进程已停止

REM 第三步：关闭特定标题的窗口
echo [3/5] 关闭命名窗口...
taskkill /f /fi "WINDOWTITLE:Frontend UI*" 2>nul
taskkill /f /fi "WINDOWTITLE:Service Monitor*" 2>nul
taskkill /f /fi "WINDOWTITLE:STM32 Simulator*" 2>nul
taskkill /f /fi "WINDOWTITLE:Python Backend*" 2>nul
taskkill /f /fi "WINDOWTITLE:Installing*" 2>nul
echo      ✓ 命名窗口已关闭

REM 第四步：使用PowerShell精确关闭
echo [4/5] 使用PowerShell精确清理...
powershell -WindowStyle Hidden -Command "& {
    try {
        Get-Process | Where-Object {
            $_.ProcessName -eq 'node' -or 
            $_.ProcessName -eq 'python' -or
            ($_.ProcessName -eq 'cmd' -and (
                $_.MainWindowTitle -like '*Frontend UI*' -or
                $_.MainWindowTitle -like '*Service Monitor*' -or
                $_.MainWindowTitle -like '*STM32 Simulator*' -or
                $_.MainWindowTitle -like '*Python Backend*' -or
                $_.MainWindowTitle -like '*Installing*'
            ))
        } | Stop-Process -Force -ErrorAction SilentlyContinue
    } catch {
        # 忽略错误
    }
}" 2>nul
echo      ✓ PowerShell清理完成

REM 第五步：清理端口占用
echo [5/5] 清理端口占用...
for %%p in (3000 5000 8000 8080) do (
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%%p') do (
        taskkill /f /pid %%a 2>nul
    )
)
echo      ✓ 端口清理完成

echo.
echo ✅ 所有服务、窗口和端口已彻底清理！
echo.
echo 系统已恢复到启动前状态。
echo 窗口将在1秒后自动关闭...
timeout /t 1 /nobreak > nul
exit