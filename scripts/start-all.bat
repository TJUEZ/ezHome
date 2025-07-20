@echo off
echo ===================================
echo Smart Home Multimodal Control System
echo Starting All Services v2.0
echo ===================================

:: 设置环境变量
set PYTHONPATH=%CD%
set NODE_ENV=development

:: 创建日志目录
if not exist "logs" mkdir logs
if not exist "data" mkdir data

echo.
echo [1/3] Starting Cloud Platform (Backend)...
start "Cloud Platform" cmd /k "cd cloud-platform && python src/main.py"

:: 等待后端启动
timeout /t 3 /nobreak > nul

echo.
echo [2/3] Starting STM32 Simulator...
start "STM32 Simulator" cmd /k "cd stm32-simulator && python src/main.py"

:: 等待模拟器启动
timeout /t 2 /nobreak > nul

echo.
echo [3/3] Starting Wearable App (UI)...
start "Wearable App" cmd /k "cd wearable-app && npm run dev"

echo.
echo ===================================
echo All services are starting...
echo.
echo Services:
echo - Cloud Platform: http://localhost:5000
echo - STM32 Simulator: http://localhost:8080
echo - Wearable App: http://localhost:3000
echo.
echo Press any key to stop all services...
echo ===================================

pause > nul

echo.
echo Stopping all services...
taskkill /f /im python.exe 2>nul
taskkill /f /im node.exe 2>nul
taskkill /f /im cmd.exe /fi "WINDOWTITLE eq Cloud Platform*" 2>nul
taskkill /f /im cmd.exe /fi "WINDOWTITLE eq STM32 Simulator*" 2>nul
taskkill /f /im cmd.exe /fi "WINDOWTITLE eq Wearable App*" 2>nul

echo All services stopped.
pause