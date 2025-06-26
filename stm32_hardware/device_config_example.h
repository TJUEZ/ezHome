/**
 * 设备配置示例
 * 根据实际硬件情况修改这些配置
 */

#ifndef DEVICE_CONFIG_EXAMPLE_H
#define DEVICE_CONFIG_EXAMPLE_H

#include "device_control.h"
#include "sensors.h"

// =============================================================================
// 设备配置示例 - 请根据实际情况修改
// =============================================================================

// 示例1: 客厅主灯配置
#define LIVING_ROOM_LIGHT_CONFIG {\
    .device_id = "light1",\
    .room_id = "living_room",\
    .device_name = "客厅主灯",\
    .type = DEVICE_TYPE_LIGHT,\
    .state = {.is_on = false, .brightness = 100},\
    .relay_pin = 2,\
    .status_led_pin = 5\
}

// 示例2: 客厅空调配置
#define LIVING_ROOM_AC_CONFIG {\
    .device_id = "ac1",\
    .room_id = "living_room",\
    .device_name = "客厅空调",\
    .type = DEVICE_TYPE_AC,\
    .state = {.is_on = false, .temperature = 26.0},\
    .relay_pin = 4,\
    .status_led_pin = 16\
}

// 示例3: 卧室风扇配置
#define BEDROOM_FAN_CONFIG {\
    .device_id = "fan1",\
    .room_id = "bedroom",\
    .device_name = "卧室风扇",\
    .type = DEVICE_TYPE_FAN,\
    .state = {.is_on = false, .speed = 1},\
    .relay_pin = 17,\
    .status_led_pin = 18\
}

// 示例4: 客厅窗帘配置
#define LIVING_ROOM_CURTAIN_CONFIG {\
    .device_id = "curtain1",\
    .room_id = "living_room",\
    .device_name = "客厅窗帘",\
    .type = DEVICE_TYPE_CURTAIN,\
    .state = {.is_on = false, .position = 0},\
    .relay_pin = 19,\
    .status_led_pin = 21\
}

// 示例5: 厨房插座配置
#define KITCHEN_SOCKET_CONFIG {\
    .device_id = "socket1",\
    .room_id = "kitchen",\
    .device_name = "厨房插座",\
    .type = DEVICE_TYPE_SOCKET,\
    .state = {.is_on = false},\
    .relay_pin = 22,\
    .status_led_pin = 23\
}

// =============================================================================
// 传感器配置示例
// =============================================================================

// 完整传感器配置
#define FULL_SENSOR_CONFIG {\
    .temp_sensor_pin = 4,\
    .humidity_sensor_pin = -1,\
    .light_sensor_pin = 36,\
    .motion_sensor_pin = 5,\
    .smoke_sensor_pin = 18,\
    .gas_sensor_pin = 39,\
    .enable_temperature = true,\
    .enable_humidity = false,\
    .enable_light = true,\
    .enable_motion = true,\
    .enable_smoke = true,\
    .enable_gas = true\
}

// 基础传感器配置（仅温度和运动）
#define BASIC_SENSOR_CONFIG {\
    .temp_sensor_pin = 4,\
    .humidity_sensor_pin = -1,\
    .light_sensor_pin = -1,\
    .motion_sensor_pin = 5,\
    .smoke_sensor_pin = -1,\
    .gas_sensor_pin = -1,\
    .enable_temperature = true,\
    .enable_humidity = false,\
    .enable_light = false,\
    .enable_motion = true,\
    .enable_smoke = false,\
    .enable_gas = false\
}

// =============================================================================
// GPIO引脚分配参考
// =============================================================================

/*
ESP32 GPIO引脚分配建议：

输出引脚（继电器控制）：
- GPIO2  : 继电器1 (内置LED)
- GPIO4  : 继电器2
- GPIO16 : 继电器3
- GPIO17 : 继电器4
- GPIO19 : 继电器5
- GPIO21 : 继电器6
- GPIO22 : 继电器7
- GPIO23 : 继电器8

输入引脚（传感器）：
- GPIO5  : 运动传感器
- GPIO18 : 烟雾传感器
- GPIO25 : 按键输入
- GPIO26 : 按键输入
- GPIO27 : 按键输入

ADC引脚（模拟传感器）：
- GPIO36 (ADC1_CH0) : 光照传感器
- GPIO39 (ADC1_CH3) : 气体传感器
- GPIO34 (ADC1_CH6) : 电压检测
- GPIO35 (ADC1_CH7) : 备用模拟输入

状态指示LED：
- GPIO12 : 状态LED1
- GPIO13 : 状态LED2
- GPIO14 : 状态LED3
- GPIO15 : 状态LED4

通信接口：
- GPIO1  (TX0) : 串口调试
- GPIO3  (RX0) : 串口调试
- GPIO21 (SDA) : I2C数据线
- GPIO22 (SCL) : I2C时钟线

注意事项：
1. GPIO0, GPIO2, GPIO5, GPIO12, GPIO15 在启动时有特殊功能，使用时需注意
2. GPIO6-11 连接到内置Flash，不建议使用
3. GPIO34-39 仅支持输入模式
4. 使用继电器时建议添加光耦隔离
5. 传感器供电建议使用3.3V
*/

// =============================================================================
// 网络配置示例
// =============================================================================

// WiFi配置 - 在wifi_config.h中修改
#define EXAMPLE_WIFI_CONFIGS {\
    /* 家庭网络 */\
    {"Home_WiFi", "your_password"},\
    /* 办公网络 */\
    {"Office_WiFi", "office_password"},\
    /* 移动热点 */\
    {"Mobile_Hotspot", "hotspot_password"}\
}

// MQTT配置示例
#define MQTT_CONFIG_EXAMPLES {\
    /* 公共MQTT代理 */\
    {"broker.emqx.io", 1883, "", ""},\
    /* 本地MQTT代理 */\
    {"192.168.1.100", 1883, "username", "password"},\
    /* 云端MQTT代理 */\
    {"your-mqtt-broker.com", 1883, "device_user", "device_pass"}\
}

#endif // DEVICE_CONFIG_EXAMPLE_H