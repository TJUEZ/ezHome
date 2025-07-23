@echo off
echo Smart Home Realtime Sync - Quick Start

:: Install all dependencies
echo Installing dependencies...
call npm run install:all

:: Start all services
echo Starting all services...
call %~dp0\start-all-services.bat

echo Setup complete! The system is now running.