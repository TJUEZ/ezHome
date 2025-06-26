# STM32硬件接入指南

本文件夹包含将真实STM32硬件接入智能家居系统所需的代码和配置文件。

## 文件结构

- `main.c` - STM32主程序代码
- `mqtt_client.c/h` - MQTT客户端实现
- `device_control.c/h` - 设备控制逻辑
- `wifi_config.c/h` - WiFi连接配置
- `sensors.c/h` - 传感器数据读取
- `platformio.ini` - PlatformIO配置文件
- `lib/` - 第三方库文件夹

## 硬件要求

- STM32开发板（推荐ESP32或STM32F4系列）
- WiFi模块（如果STM32不内置WiFi）
- 继电器模块（用于控制设备开关）
- 温度传感器（如DS18B20或DHT22）
- LED指示灯

## 接入步骤

1. 配置WiFi连接参数
2. 设置MQTT代理地址和端口
3. 定义设备ID和房间ID
4. 编译并烧录代码到STM32
5. 在系统中添加对应的设备配置

## MQTT主题格式

- 状态发布：`smart_home/{room_id}/{device_id}/status`
- 命令接收：`smart_home/{room_id}/{device_id}`

## 支持的命令

- `ON` - 开启设备
- `OFF` - 关闭设备
- `TOGGLE` - 切换设备状态
- `SET_TEMP:温度值` - 设置温度（仅空调设备）