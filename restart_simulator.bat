@echo off
echo 正在启动修复后的WebSocket服务器...
cd /d "%~dp0stm32_simulator"
python simulator.py
pause