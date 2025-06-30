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
echo [1/3] 正在快速安装所有依赖...
echo      - 启动并行安装进程...

REM 并行安装Python依赖
start /min "Installing Python Backend" cmd /c "cd python_backend && pip install -r requirements.txt && echo Backend deps installed > ..\backend_done.tmp"
start /min "Installing STM32 Simulator" cmd /c "cd stm32_simulator && pip install -r requirements.txt && echo Simulator deps installed > ..\simulator_done.tmp"

echo      - 安装前端依赖 (npm)...
cd ui
call npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo 错误：安装前端依赖失败
    pause
    exit /b 1
)
cd ..

echo      - 等待Python依赖安装完成...
:wait_python_deps
timeout /t 1 /nobreak > nul
if not exist "backend_done.tmp" goto wait_python_deps
if not exist "simulator_done.tmp" goto wait_python_deps

REM 清理临时文件
del /q backend_done.tmp simulator_done.tmp 2>nul
echo      - 所有依赖安装完成！

echo.
echo [2/3] 正在按顺序启动所有服务...

echo      - 正在启动 Python 后端服务...
start /min "Python Backend" cmd /c "python python_backend/main.py"

echo      - 等待 3 秒, 确保后端服务基本启动...
timeout /t 3 /nobreak > nul

echo      - 正在并行启动 STM32 模拟器和前端服务器...
start /min "STM32 Simulator" cmd /c "cd stm32_simulator && python simulator.py"
cd ui
start /min "Frontend UI" cmd /c "npm run dev"
cd ..

echo      - 等待 2 秒, 让服务完成初始化...
timeout /t 2 /nobreak > nul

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
call enhanced_cleanup.bat
