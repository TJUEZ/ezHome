@echo off
chcp 65001 >nul
echo 正在启动智能家居控制系统...

REM 检查是否已安装必要的工具
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo 错误：未安装 Node.js/npm，请先安装 Node.js
    pause
    exit /b 1
)

where python >nul 2>nul
if %errorlevel% neq 0 (
    echo 错误：未安装 Python，请先安装 Python
    pause
    exit /b 1
)

echo.
echo [1/3] 正在安装所有依赖...
echo      - 前端 (ui)
cd ui
call npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo 错误：安装前端依赖失败
    pause
    exit /b 1
)
cd ..

echo      - 模拟器 (stm32_simulator)
cd stm32_simulator
call pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo 错误：安装模拟器依赖失败
    pause
    exit /b 1
)
cd ..

echo      - 后端 (python_backend)
cd python_backend
call pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo 错误：安装后端依赖失败
    pause
    exit /b 1
)
cd ..

echo.
echo [2/3] 正在按顺序启动所有服务...

echo      - 正在启动 Python 后端服务...
start /min "Python Backend" cmd /c "python python_backend/main.py"

echo      - 等待 10 秒, 确保后端服务已完全启动...
timeout /t 10 /nobreak > nul

echo      - 正在启动 STM32 模拟器...
start /min "STM32 Simulator" cmd /c "cd stm32_simulator && python simulator.py"

echo      - 正在启动前端开发服务器 (Vite)...
cd ui
start /min "Frontend UI" cmd /k "npm run dev"
cd ..

echo.
echo [3/3] 正在打开浏览器界面和监控服务...
echo      - 打开 STM32 模拟器监控页面 (新标签页)...
start "" "%CD%\stm32_simulator\index.html"
echo      - 主控制界面 (遥控器) 将在 Vite 编译完成后在另一个标签页中自动打开 (通常是 http://localhost:3000，如端口被占用会自动选择其他端口)。
echo      - 启动服务监控器 (自动清理)...
start /min "Service Monitor" cmd /c "%CD%\monitor_and_cleanup.bat"

echo.
echo 所有服务已启动。

echo.
echo 所有服务已在后台启动（终端窗口已最小化到任务栏）：
echo   - STM32 Simulator
echo   - Python Backend  
echo   - Frontend UI (Vite)
echo   - Service Monitor
echo.
echo 前端应用应该很快就可以在 http://localhost:3000/ (或类似地址，如端口被占用会自动选择其他端口) 上访问。
echo 如需查看服务运行状态，请点击任务栏中对应的最小化窗口。
echo.
echo 提示：
echo   - 要停止所有服务，请运行 stop_all.bat
echo   - 或者按 Ctrl+C 然后运行 stop_all.bat
echo   - 调试页面：file:///d:/Downloads/miha/project2721707-303809/debug.html
echo.
echo 按任意键停止所有服务并退出...
pause >nul

REM 用户按键后停止所有服务
echo.
echo 正在停止所有服务...
call stop_all.bat
