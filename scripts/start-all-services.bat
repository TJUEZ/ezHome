@echo off
echo Starting all services for Smart Home Realtime Sync...

:: Start STM32 simulator in a new window
start cmd /k "cd %~dp0..\stm32TOappliance_simulator && npm run dev"

:: Start cloud platform in a new window
start cmd /k "cd %~dp0..\cloud-platform && python src/app.py"

:: Start wearable app in a new window
start cmd /k "cd %~dp0..\wearable-app && npm run dev"

echo All services started successfully!