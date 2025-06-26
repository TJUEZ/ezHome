/**
 * 传感器头文件
 */

#ifndef SENSORS_H
#define SENSORS_H

#include <stdbool.h>

// 传感器类型定义
typedef enum {
    SENSOR_TYPE_TEMPERATURE = 0,    // 温度传感器
    SENSOR_TYPE_HUMIDITY,           // 湿度传感器
    SENSOR_TYPE_LIGHT,              // 光照传感器
    SENSOR_TYPE_MOTION,             // 运动传感器
    SENSOR_TYPE_SMOKE,              // 烟雾传感器
    SENSOR_TYPE_GAS,                // 气体传感器
    SENSOR_TYPE_UNKNOWN
} sensor_type_t;

// 传感器数据结构
typedef struct {
    float temperature;              // 温度值 (°C)
    float humidity;                 // 湿度值 (%)
    int light_level;                // 光照强度 (0-100)
    bool motion_detected;           // 运动检测
    bool smoke_detected;            // 烟雾检测
    int gas_level;                  // 气体浓度 (ppm)
    bool data_valid;                // 数据有效性
} sensor_data_t;

// 传感器配置结构
typedef struct {
    int temp_sensor_pin;            // 温度传感器引脚
    int humidity_sensor_pin;        // 湿度传感器引脚
    int light_sensor_pin;           // 光照传感器引脚
    int motion_sensor_pin;          // 运动传感器引脚
    int smoke_sensor_pin;           // 烟雾传感器引脚
    int gas_sensor_pin;             // 气体传感器引脚
    bool enable_temperature;        // 启用温度传感器
    bool enable_humidity;           // 启用湿度传感器
    bool enable_light;              // 启用光照传感器
    bool enable_motion;             // 启用运动传感器
    bool enable_smoke;              // 启用烟雾传感器
    bool enable_gas;                // 启用气体传感器
} sensor_config_t;

// 函数声明
void init_sensors(void);
void sensors_config_init(sensor_config_t* config);
float read_temperature_sensor(void);
float read_humidity_sensor(void);
int read_light_sensor(void);
bool read_motion_sensor(void);
bool read_smoke_sensor(void);
int read_gas_sensor(void);
sensor_data_t read_all_sensors(void);
void sensors_calibrate(void);
bool is_sensor_available(sensor_type_t type);
const char* sensor_type_to_string(sensor_type_t type);
void print_sensor_data(sensor_data_t* data);

#endif // SENSORS_H