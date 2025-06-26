/**
 * 传感器实现
 */

#include <stdio.h>
#include <string.h>
#include <math.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/gpio.h"
#include "driver/adc.h"
#include "esp_adc_cal.h"
#include "esp_log.h"
#include "sensors.h"

static const char *TAG = "SENSORS";

// 传感器配置
static sensor_config_t sensor_config = {
    .temp_sensor_pin = 4,           // GPIO4 - 温度传感器
    .humidity_sensor_pin = -1,      // 未使用
    .light_sensor_pin = 36,         // GPIO36 - 光照传感器 (ADC1_CH0)
    .motion_sensor_pin = 5,         // GPIO5 - 运动传感器
    .smoke_sensor_pin = 18,         // GPIO18 - 烟雾传感器
    .gas_sensor_pin = 39,           // GPIO39 - 气体传感器 (ADC1_CH3)
    .enable_temperature = true,
    .enable_humidity = false,
    .enable_light = true,
    .enable_motion = true,
    .enable_smoke = true,
    .enable_gas = true
};

// ADC校准句柄
static esp_adc_cal_characteristics_t *adc_chars;

// 传感器数据缓存
static sensor_data_t cached_data = {0};

/**
 * 初始化传感器
 */
void init_sensors(void) {
    ESP_LOGI(TAG, "初始化传感器...");
    
    // 初始化ADC
    adc1_config_width(ADC_WIDTH_BIT_12);
    
    // 配置光照传感器ADC通道
    if (sensor_config.enable_light && sensor_config.light_sensor_pin >= 0) {
        adc1_config_channel_atten(ADC1_CHANNEL_0, ADC_ATTEN_DB_11);
        ESP_LOGI(TAG, "光照传感器已配置 (GPIO%d)", sensor_config.light_sensor_pin);
    }
    
    // 配置气体传感器ADC通道
    if (sensor_config.enable_gas && sensor_config.gas_sensor_pin >= 0) {
        adc1_config_channel_atten(ADC1_CHANNEL_3, ADC_ATTEN_DB_11);
        ESP_LOGI(TAG, "气体传感器已配置 (GPIO%d)", sensor_config.gas_sensor_pin);
    }
    
    // ADC校准
    adc_chars = calloc(1, sizeof(esp_adc_cal_characteristics_t));
    esp_adc_cal_characterize(ADC_UNIT_1, ADC_ATTEN_DB_11, ADC_WIDTH_BIT_12, 1100, adc_chars);
    
    // 配置数字传感器引脚
    if (sensor_config.enable_motion && sensor_config.motion_sensor_pin >= 0) {
        gpio_config_t motion_config = {
            .pin_bit_mask = (1ULL << sensor_config.motion_sensor_pin),
            .mode = GPIO_MODE_INPUT,
            .pull_up_en = GPIO_PULLUP_ENABLE,
            .pull_down_en = GPIO_PULLDOWN_DISABLE,
            .intr_type = GPIO_INTR_DISABLE
        };
        gpio_config(&motion_config);
        ESP_LOGI(TAG, "运动传感器已配置 (GPIO%d)", sensor_config.motion_sensor_pin);
    }
    
    if (sensor_config.enable_smoke && sensor_config.smoke_sensor_pin >= 0) {
        gpio_config_t smoke_config = {
            .pin_bit_mask = (1ULL << sensor_config.smoke_sensor_pin),
            .mode = GPIO_MODE_INPUT,
            .pull_up_en = GPIO_PULLUP_ENABLE,
            .pull_down_en = GPIO_PULLDOWN_DISABLE,
            .intr_type = GPIO_INTR_DISABLE
        };
        gpio_config(&smoke_config);
        ESP_LOGI(TAG, "烟雾传感器已配置 (GPIO%d)", sensor_config.smoke_sensor_pin);
    }
    
    // 初始化缓存数据
    cached_data.temperature = 25.0;
    cached_data.humidity = 50.0;
    cached_data.light_level = 50;
    cached_data.motion_detected = false;
    cached_data.smoke_detected = false;
    cached_data.gas_level = 0;
    cached_data.data_valid = true;
    
    ESP_LOGI(TAG, "传感器初始化完成");
}

/**
 * 传感器配置初始化
 */
void sensors_config_init(sensor_config_t* config) {
    if (config != NULL) {
        memcpy(&sensor_config, config, sizeof(sensor_config_t));
        ESP_LOGI(TAG, "传感器配置已更新");
    }
}

/**
 * 读取温度传感器 (模拟DS18B20)
 */
float read_temperature_sensor(void) {
    if (!sensor_config.enable_temperature) {
        return -999.0; // 表示传感器未启用
    }
    
    // 模拟温度读取 - 实际应用中需要实现具体的传感器协议
    // 这里使用随机值模拟温度变化
    static float base_temp = 25.0;
    static int counter = 0;
    
    counter++;
    float variation = sin(counter * 0.1) * 2.0; // ±2度的正弦波变化
    float temperature = base_temp + variation + ((rand() % 10) - 5) * 0.1; // 添加小幅随机噪声
    
    // 限制温度范围
    if (temperature < -10.0) temperature = -10.0;
    if (temperature > 50.0) temperature = 50.0;
    
    cached_data.temperature = temperature;
    
    ESP_LOGD(TAG, "温度: %.1f°C", temperature);
    return temperature;
}

/**
 * 读取湿度传感器 (模拟DHT22)
 */
float read_humidity_sensor(void) {
    if (!sensor_config.enable_humidity) {
        return -999.0; // 表示传感器未启用
    }
    
    // 模拟湿度读取
    static float base_humidity = 50.0;
    static int counter = 0;
    
    counter++;
    float variation = cos(counter * 0.08) * 10.0; // ±10%的余弦波变化
    float humidity = base_humidity + variation + ((rand() % 10) - 5) * 0.5;
    
    // 限制湿度范围
    if (humidity < 0.0) humidity = 0.0;
    if (humidity > 100.0) humidity = 100.0;
    
    cached_data.humidity = humidity;
    
    ESP_LOGD(TAG, "湿度: %.1f%%", humidity);
    return humidity;
}

/**
 * 读取光照传感器
 */
int read_light_sensor(void) {
    if (!sensor_config.enable_light || sensor_config.light_sensor_pin < 0) {
        return -1; // 表示传感器未启用或配置错误
    }
    
    // 读取ADC值
    uint32_t adc_reading = 0;
    for (int i = 0; i < 64; i++) {
        adc_reading += adc1_get_raw(ADC1_CHANNEL_0);
    }
    adc_reading /= 64;
    
    // 转换为电压
    uint32_t voltage = esp_adc_cal_raw_to_voltage(adc_reading, adc_chars);
    
    // 转换为光照强度 (0-100)
    int light_level = (voltage * 100) / 3300; // 假设3.3V对应100%光照
    if (light_level > 100) light_level = 100;
    
    cached_data.light_level = light_level;
    
    ESP_LOGD(TAG, "光照强度: %d%% (ADC: %d, 电压: %dmV)", light_level, adc_reading, voltage);
    return light_level;
}

/**
 * 读取运动传感器
 */
bool read_motion_sensor(void) {
    if (!sensor_config.enable_motion || sensor_config.motion_sensor_pin < 0) {
        return false;
    }
    
    bool motion = gpio_get_level(sensor_config.motion_sensor_pin) == 1;
    cached_data.motion_detected = motion;
    
    if (motion) {
        ESP_LOGI(TAG, "检测到运动");
    }
    
    return motion;
}

/**
 * 读取烟雾传感器
 */
bool read_smoke_sensor(void) {
    if (!sensor_config.enable_smoke || sensor_config.smoke_sensor_pin < 0) {
        return false;
    }
    
    bool smoke = gpio_get_level(sensor_config.smoke_sensor_pin) == 0; // 低电平触发
    cached_data.smoke_detected = smoke;
    
    if (smoke) {
        ESP_LOGW(TAG, "检测到烟雾！");
    }
    
    return smoke;
}

/**
 * 读取气体传感器
 */
int read_gas_sensor(void) {
    if (!sensor_config.enable_gas || sensor_config.gas_sensor_pin < 0) {
        return -1;
    }
    
    // 读取ADC值
    uint32_t adc_reading = 0;
    for (int i = 0; i < 64; i++) {
        adc_reading += adc1_get_raw(ADC1_CHANNEL_3);
    }
    adc_reading /= 64;
    
    // 转换为电压
    uint32_t voltage = esp_adc_cal_raw_to_voltage(adc_reading, adc_chars);
    
    // 转换为气体浓度 (ppm) - 这里是简化的转换
    int gas_level = (voltage * 1000) / 3300; // 假设线性关系
    
    cached_data.gas_level = gas_level;
    
    ESP_LOGD(TAG, "气体浓度: %d ppm (ADC: %d, 电压: %dmV)", gas_level, adc_reading, voltage);
    return gas_level;
}

/**
 * 读取所有传感器数据
 */
sensor_data_t read_all_sensors(void) {
    sensor_data_t data = {0};
    
    data.temperature = read_temperature_sensor();
    data.humidity = read_humidity_sensor();
    data.light_level = read_light_sensor();
    data.motion_detected = read_motion_sensor();
    data.smoke_detected = read_smoke_sensor();
    data.gas_level = read_gas_sensor();
    data.data_valid = true;
    
    // 更新缓存
    cached_data = data;
    
    return data;
}

/**
 * 传感器校准
 */
void sensors_calibrate(void) {
    ESP_LOGI(TAG, "开始传感器校准...");
    
    // 读取多次数据进行校准
    for (int i = 0; i < 10; i++) {
        read_all_sensors();
        vTaskDelay(100 / portTICK_PERIOD_MS);
    }
    
    ESP_LOGI(TAG, "传感器校准完成");
}

/**
 * 检查传感器是否可用
 */
bool is_sensor_available(sensor_type_t type) {
    switch (type) {
        case SENSOR_TYPE_TEMPERATURE:
            return sensor_config.enable_temperature;
        case SENSOR_TYPE_HUMIDITY:
            return sensor_config.enable_humidity;
        case SENSOR_TYPE_LIGHT:
            return sensor_config.enable_light;
        case SENSOR_TYPE_MOTION:
            return sensor_config.enable_motion;
        case SENSOR_TYPE_SMOKE:
            return sensor_config.enable_smoke;
        case SENSOR_TYPE_GAS:
            return sensor_config.enable_gas;
        default:
            return false;
    }
}

/**
 * 传感器类型转字符串
 */
const char* sensor_type_to_string(sensor_type_t type) {
    switch (type) {
        case SENSOR_TYPE_TEMPERATURE: return "temperature";
        case SENSOR_TYPE_HUMIDITY:    return "humidity";
        case SENSOR_TYPE_LIGHT:       return "light";
        case SENSOR_TYPE_MOTION:      return "motion";
        case SENSOR_TYPE_SMOKE:       return "smoke";
        case SENSOR_TYPE_GAS:         return "gas";
        default:                      return "unknown";
    }
}

/**
 * 打印传感器数据
 */
void print_sensor_data(sensor_data_t* data) {
    if (data == NULL || !data->data_valid) {
        ESP_LOGW(TAG, "传感器数据无效");
        return;
    }
    
    ESP_LOGI(TAG, "=== 传感器数据 ===");
    if (sensor_config.enable_temperature) {
        ESP_LOGI(TAG, "温度: %.1f°C", data->temperature);
    }
    if (sensor_config.enable_humidity) {
        ESP_LOGI(TAG, "湿度: %.1f%%", data->humidity);
    }
    if (sensor_config.enable_light) {
        ESP_LOGI(TAG, "光照: %d%%", data->light_level);
    }
    if (sensor_config.enable_motion) {
        ESP_LOGI(TAG, "运动: %s", data->motion_detected ? "检测到" : "未检测到");
    }
    if (sensor_config.enable_smoke) {
        ESP_LOGI(TAG, "烟雾: %s", data->smoke_detected ? "检测到" : "未检测到");
    }
    if (sensor_config.enable_gas) {
        ESP_LOGI(TAG, "气体: %d ppm", data->gas_level);
    }
    ESP_LOGI(TAG, "=================");
}