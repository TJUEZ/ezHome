@echo off
echo Stopping all services for Smart Home Realtime Sync...

:: Kill Node.js processes (for STM32 simulator and wearable app)
taskkill /F /IM node.exe

:: Kill Python processes (for cloud platform)
taskkill /F /IM python.exe

echo All services stopped successfully!