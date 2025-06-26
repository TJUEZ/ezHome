/**
 * 设备控制头文件
 */

#ifndef DEVICE_CONTROL_H
#define DEVICE_CONTROL_H

#include <stdbool.h>

// 设备类型定义
typedef enum {
    DEVICE_TYPE_LIGHT = 0,      // 灯光
    DEVICE_TYPE_FAN,            // 风扇
    DEVICE_TYPE_AC,             // 空调
    DEVICE_TYPE_CURTAIN,        // 窗帘
    DEVICE_TYPE_SOCKET,         // 插座
    DEVICE_TYPE_UNKNOWN
} device_type_t;

// 设备状态结构
typedef struct {
    bool is_on;                 // 开关状态
    float temperature;          // 温度值（适用于空调等）
    int brightness;             // 亮度值（适用于灯光）
    int speed;                  // 速度值（适用于风扇）
    int position;               // 位置值（适用于窗帘）
} device_state_t;

// 设备信息结构
typedef struct {
    char device_id[32];         // 设备ID
    char room_id[32];           // 房间ID
    char device_name[64];       // 设备名称
    device_type_t type;         // 设备类型
    device_state_t state;       // 设备状态
    int relay_pin;              // 继电器控制引脚
    int status_led_pin;         // 状态指示LED引脚
} device_info_t;

// 函数声明
void device_control_init(device_info_t* device);
void device_turn_on(device_info_t* device);
void device_turn_off(device_info_t* device);
void device_toggle(device_info_t* device);
void device_set_temperature(device_info_t* device, float temperature);
void device_set_brightness(device_info_t* device, int brightness);
void device_set_speed(device_info_t* device, int speed);
void device_set_position(device_info_t* device, int position);
bool device_get_status(device_info_t* device);
device_state_t device_get_state(device_info_t* device);
void device_update_status_led(device_info_t* device);
const char* device_type_to_string(device_type_t type);
device_type_t string_to_device_type(const char* type_str);

#endif // DEVICE_CONTROL_H