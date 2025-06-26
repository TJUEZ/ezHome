@echo off
chcp 65001 >nul
echo 启动WebSocket服务器...
cd /d "%~dp0stm32_simulator"
python simulator.py
pause