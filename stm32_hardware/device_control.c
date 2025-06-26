/**
 * 设备控制实现
 */

#include <stdio.h>
#include <string.h>
#include "driver/gpio.h"
#include "esp_log.h"
#include "device_control.h"

static const char *TAG = "DEVICE_CONTROL";

/**
 * 初始化设备控制
 */
void device_control_init(device_info_t* device) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    // 配置继电器控制引脚
    if (device->relay_pin >= 0) {
        gpio_config_t relay_config = {
            .pin_bit_mask = (1ULL << device->relay_pin),
            .mode = GPIO_MODE_OUTPUT,
            .pull_up_en = GPIO_PULLUP_DISABLE,
            .pull_down_en = GPIO_PULLDOWN_DISABLE,
            .intr_type = GPIO_INTR_DISABLE
        };
        gpio_config(&relay_config);
        gpio_set_level(device->relay_pin, 0); // 初始状态为关闭
    }
    
    // 配置状态LED引脚
    if (device->status_led_pin >= 0) {
        gpio_config_t led_config = {
            .pin_bit_mask = (1ULL << device->status_led_pin),
            .mode = GPIO_MODE_OUTPUT,
            .pull_up_en = GPIO_PULLUP_DISABLE,
            .pull_down_en = GPIO_PULLDOWN_DISABLE,
            .intr_type = GPIO_INTR_DISABLE
        };
        gpio_config(&led_config);
        gpio_set_level(device->status_led_pin, 0); // 初始状态为关闭
    }
    
    // 初始化设备状态
    device->state.is_on = false;
    device->state.temperature = 26.0; // 默认温度
    device->state.brightness = 100;   // 默认亮度
    device->state.speed = 1;          // 默认速度
    device->state.position = 0;       // 默认位置
    
    ESP_LOGI(TAG, "设备初始化完成: %s (类型: %s)", 
             device->device_name, device_type_to_string(device->type));
}

/**
 * 开启设备
 */
void device_turn_on(device_info_t* device) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    device->state.is_on = true;
    
    // 控制继电器
    if (device->relay_pin >= 0) {
        gpio_set_level(device->relay_pin, 1);
    }
    
    // 更新状态LED
    device_update_status_led(device);
    
    ESP_LOGI(TAG, "设备已开启: %s", device->device_name);
}

/**
 * 关闭设备
 */
void device_turn_off(device_info_t* device) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    device->state.is_on = false;
    
    // 控制继电器
    if (device->relay_pin >= 0) {
        gpio_set_level(device->relay_pin, 0);
    }
    
    // 更新状态LED
    device_update_status_led(device);
    
    ESP_LOGI(TAG, "设备已关闭: %s", device->device_name);
}

/**
 * 切换设备状态
 */
void device_toggle(device_info_t* device) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    if (device->state.is_on) {
        device_turn_off(device);
    } else {
        device_turn_on(device);
    }
}

/**
 * 设置温度（适用于空调）
 */
void device_set_temperature(device_info_t* device, float temperature) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    if (device->type != DEVICE_TYPE_AC) {
        ESP_LOGW(TAG, "设备类型不支持温度设置: %s", device->device_name);
        return;
    }
    
    // 温度范围检查
    if (temperature < 16.0 || temperature > 30.0) {
        ESP_LOGW(TAG, "温度超出范围 (16-30°C): %.1f", temperature);
        return;
    }
    
    device->state.temperature = temperature;
    ESP_LOGI(TAG, "设备温度已设置: %s -> %.1f°C", device->device_name, temperature);
}

/**
 * 设置亮度（适用于灯光）
 */
void device_set_brightness(device_info_t* device, int brightness) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    if (device->type != DEVICE_TYPE_LIGHT) {
        ESP_LOGW(TAG, "设备类型不支持亮度设置: %s", device->device_name);
        return;
    }
    
    // 亮度范围检查
    if (brightness < 0 || brightness > 100) {
        ESP_LOGW(TAG, "亮度超出范围 (0-100): %d", brightness);
        return;
    }
    
    device->state.brightness = brightness;
    ESP_LOGI(TAG, "设备亮度已设置: %s -> %d%%", device->device_name, brightness);
}

/**
 * 设置速度（适用于风扇）
 */
void device_set_speed(device_info_t* device, int speed) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    if (device->type != DEVICE_TYPE_FAN) {
        ESP_LOGW(TAG, "设备类型不支持速度设置: %s", device->device_name);
        return;
    }
    
    // 速度范围检查
    if (speed < 1 || speed > 5) {
        ESP_LOGW(TAG, "速度超出范围 (1-5): %d", speed);
        return;
    }
    
    device->state.speed = speed;
    ESP_LOGI(TAG, "设备速度已设置: %s -> %d档", device->device_name, speed);
}

/**
 * 设置位置（适用于窗帘）
 */
void device_set_position(device_info_t* device, int position) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return;
    }
    
    if (device->type != DEVICE_TYPE_CURTAIN) {
        ESP_LOGW(TAG, "设备类型不支持位置设置: %s", device->device_name);
        return;
    }
    
    // 位置范围检查
    if (position < 0 || position > 100) {
        ESP_LOGW(TAG, "位置超出范围 (0-100): %d", position);
        return;
    }
    
    device->state.position = position;
    ESP_LOGI(TAG, "设备位置已设置: %s -> %d%%", device->device_name, position);
}

/**
 * 获取设备开关状态
 */
bool device_get_status(device_info_t* device) {
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return false;
    }
    
    return device->state.is_on;
}

/**
 * 获取设备完整状态
 */
device_state_t device_get_state(device_info_t* device) {
    device_state_t empty_state = {0};
    
    if (device == NULL) {
        ESP_LOGE(TAG, "设备指针为空");
        return empty_state;
    }
    
    return device->state;
}

/**
 * 更新状态LED
 */
void device_update_status_led(device_info_t* device) {
    if (device == NULL || device->status_led_pin < 0) {
        return;
    }
    
    gpio_set_level(device->status_led_pin, device->state.is_on ? 1 : 0);
}

/**
 * 设备类型转字符串
 */
const char* device_type_to_string(device_type_t type) {
    switch (type) {
        case DEVICE_TYPE_LIGHT:   return "light";
        case DEVICE_TYPE_FAN:     return "fan";
        case DEVICE_TYPE_AC:      return "ac";
        case DEVICE_TYPE_CURTAIN: return "curtain";
        case DEVICE_TYPE_SOCKET:  return "socket";
        default:                  return "unknown";
    }
}

/**
 * 字符串转设备类型
 */
device_type_t string_to_device_type(const char* type_str) {
    if (type_str == NULL) {
        return DEVICE_TYPE_UNKNOWN;
    }
    
    if (strcmp(type_str, "light") == 0) {
        return DEVICE_TYPE_LIGHT;
    } else if (strcmp(type_str, "fan") == 0) {
        return DEVICE_TYPE_FAN;
    } else if (strcmp(type_str, "ac") == 0) {
        return DEVICE_TYPE_AC;
    } else if (strcmp(type_str, "curtain") == 0) {
        return DEVICE_TYPE_CURTAIN;
    } else if (strcmp(type_str, "socket") == 0) {
        return DEVICE_TYPE_SOCKET;
    }
    
    return DEVICE_TYPE_UNKNOWN;
}