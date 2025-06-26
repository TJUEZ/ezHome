@echo off
chcp 65001 >nul
echo ========================================
echo STM32智能家居设备编译和烧录脚本
echo ========================================
echo.

:: 检查PlatformIO是否安装
echo [1/6] 检查PlatformIO安装...
pio --version >nul 2>&1
if errorlevel 1 (
    echo 错误: PlatformIO未安装或未添加到PATH
    echo 请先安装PlatformIO: https://platformio.org/install
    pause
    exit /b 1
)
echo ✓ PlatformIO已安装
echo.

:: 检查配置文件
echo [2/6] 检查配置文件...
if not exist "platformio.ini" (
    echo 错误: platformio.ini文件不存在
    pause
    exit /b 1
)
if not exist "main.c" (
    echo 错误: main.c文件不存在
    pause
    exit /b 1
)
echo ✓ 配置文件检查完成
echo.

:: 提示用户配置WiFi和设备信息
echo [3/6] 配置检查...
echo 请确保已在以下文件中配置了正确的参数：
echo - wifi_config.h: WiFi网络名称和密码
echo - main.c: 设备ID、房间ID、设备类型
echo - platformio.ini: 编译选项和依赖库
echo.
set /p continue="是否继续编译? (y/n): "
if /i not "%continue%"=="y" (
    echo 编译已取消
    pause
    exit /b 0
)
echo.

:: 清理之前的编译文件
echo [4/6] 清理编译缓存...
pio run --target clean
if errorlevel 1 (
    echo 警告: 清理缓存失败，继续编译...
)
echo ✓ 编译缓存已清理
echo.

:: 编译项目
echo [5/6] 编译项目...
echo 正在编译ESP32固件，请稍候...
pio run
if errorlevel 1 (
    echo 错误: 编译失败
    echo 请检查代码错误并重试
    pause
    exit /b 1
)
echo ✓ 编译成功
echo.

:: 烧录到设备
echo [6/6] 烧录固件...
echo 请确保ESP32设备已连接到电脑
echo 如果设备未自动检测，请按住BOOT按钮并重启设备
echo.
set /p flash="是否立即烧录到设备? (y/n): "
if /i not "%flash%"=="y" (
    echo 烧录已跳过
    echo 编译完成的固件位于: .pio\build\esp32dev\firmware.bin
    goto :end
)

echo 正在烧录固件...
pio run --target upload
if errorlevel 1 (
    echo 错误: 烧录失败
    echo 请检查设备连接和驱动程序
    pause
    exit /b 1
)
echo ✓ 烧录成功
echo.

:: 可选：打开串口监视器
set /p monitor="是否打开串口监视器查看设备日志? (y/n): "
if /i "%monitor%"=="y" (
    echo 正在打开串口监视器...
    echo 按 Ctrl+C 退出监视器
    pio device monitor
)

:end
echo.
echo ========================================
echo 部署完成！
echo ========================================
echo.
echo 设备信息:
echo - 设备将自动连接到配置的WiFi网络
echo - MQTT代理: broker.emqx.io:1883
echo - 设备状态可通过智能家居系统查看
echo.
echo 故障排除:
echo - 如果设备无法连接WiFi，请检查wifi_config.h中的配置
echo - 如果MQTT连接失败，请检查网络连接和代理地址
echo - 查看串口输出获取详细的调试信息
echo.
pause