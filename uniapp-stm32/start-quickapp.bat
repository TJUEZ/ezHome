@echo off
echo 🚀 正在启动快应用开发环境...
echo.

REM 检查是否安装了依赖
if not exist node_modules (
    echo 📦 正在安装依赖...
    npm install
    echo.
)

echo 🔧 启动快应用开发服务器...
npm run dev:quickapp

pause