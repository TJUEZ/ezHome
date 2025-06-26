/**
 * STM32智能家居设备主程序
 * 支持MQTT通信和设备控制
 */

#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/event_groups.h"
#include "esp_system.h"
#include "esp_wifi.h"
#include "esp_event.h"
#include "esp_log.h"
#include "nvs_flash.h"
#include "driver/gpio.h"
#include "mqtt_client.h"
#include "cJSON.h"

#include "wifi_config.h"
#include "mqtt_client_custom.h"
#include "device_control.h"
#include "sensors.h"

// 日志标签
static const char *TAG = "SMART_HOME_DEVICE";

// 设备配置 - 需要根据实际情况修改
#define DEVICE_ID "light1"          // 设备ID
#define ROOM_ID "living_room"       // 房间ID
#define DEVICE_TYPE "light"         // 设备类型
#define DEVICE_NAME "客厅主灯"       // 设备名称

// GPIO配置
#define RELAY_GPIO 2                // 继电器控制引脚
#define LED_GPIO 5                  // 状态指示LED
#define TEMP_SENSOR_GPIO 4          // 温度传感器引脚（如果有）

// 全局变量
static esp_mqtt_client_handle_t mqtt_client = NULL;
static bool device_status = false;
static float current_temperature = 0.0;

// MQTT主题
char status_topic[128];
char command_topic[128];

/**
 * 初始化GPIO
 */
void init_gpio(void) {
    // 配置继电器控制引脚
    gpio_config_t relay_config = {
        .pin_bit_mask = (1ULL << RELAY_GPIO),
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE
    };
    gpio_config(&relay_config);
    
    // 配置状态LED
    gpio_config_t led_config = {
        .pin_bit_mask = (1ULL << LED_GPIO),
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE
    };
    gpio_config(&led_config);
    
    // 初始状态设置
    gpio_set_level(RELAY_GPIO, 0);
    gpio_set_level(LED_GPIO, 0);
    
    ESP_LOGI(TAG, "GPIO初始化完成");
}

/**
 * 设备控制函数
 */
void control_device(bool status) {
    device_status = status;
    gpio_set_level(RELAY_GPIO, status ? 1 : 0);
    gpio_set_level(LED_GPIO, status ? 1 : 0);
    
    ESP_LOGI(TAG, "设备状态: %s", status ? "开启" : "关闭");
    
    // 发布状态到MQTT
    publish_device_status();
}

/**
 * 发布设备状态到MQTT
 */
void publish_device_status(void) {
    if (mqtt_client == NULL) {
        ESP_LOGW(TAG, "MQTT客户端未连接");
        return;
    }
    
    char status_msg[64];
    
    // 根据设备类型构建状态消息
    if (strcmp(DEVICE_TYPE, "ac") == 0) {
        // 空调设备包含温度信息
        snprintf(status_msg, sizeof(status_msg), "%s:%.1f", 
                device_status ? "ON" : "OFF", current_temperature);
    } else {
        // 普通设备只有开关状态
        snprintf(status_msg, sizeof(status_msg), "%s", 
                device_status ? "ON" : "OFF");
    }
    
    int msg_id = esp_mqtt_client_publish(mqtt_client, status_topic, 
                                        status_msg, 0, 1, 1);
    
    ESP_LOGI(TAG, "发布状态消息: %s, msg_id=%d", status_msg, msg_id);
}

/**
 * 处理MQTT消息
 */
void handle_mqtt_message(const char* topic, const char* data, int data_len) {
    char message[256];
    strncpy(message, data, data_len);
    message[data_len] = '\0';
    
    ESP_LOGI(TAG, "收到MQTT消息 - 主题: %s, 消息: %s", topic, message);
    
    // 检查是否是设备命令主题
    if (strcmp(topic, command_topic) == 0) {
        // 解析命令
        char* command = strtok(message, ":");
        char* value = strtok(NULL, ":");
        
        if (strcmp(command, "ON") == 0) {
            if (!device_status) {
                control_device(true);
            }
        } else if (strcmp(command, "OFF") == 0) {
            if (device_status) {
                control_device(false);
            }
        } else if (strcmp(command, "TOGGLE") == 0) {
            control_device(!device_status);
        } else if (strcmp(command, "SET_TEMP") == 0 && value != NULL) {
            // 温度设置命令（仅适用于空调等设备）
            float temp = atof(value);
            if (temp >= 16.0 && temp <= 30.0) {
                current_temperature = temp;
                ESP_LOGI(TAG, "设置温度: %.1f°C", temp);
                publish_device_status();
            } else {
                ESP_LOGW(TAG, "温度超出范围: %.1f°C", temp);
            }
        } else {
            ESP_LOGW(TAG, "未知命令: %s", command);
        }
    }
}

/**
 * 温度读取任务
 */
void temperature_task(void *pvParameters) {
    while (1) {
        // 读取温度传感器数据
        float temp = read_temperature_sensor();
        if (temp > -100.0) {  // 有效温度值
            current_temperature = temp;
        }
        
        // 每30秒读取一次温度
        vTaskDelay(30000 / portTICK_PERIOD_MS);
    }
}

/**
 * 状态上报任务
 */
void status_report_task(void *pvParameters) {
    while (1) {
        // 每60秒主动上报一次状态
        if (mqtt_client != NULL) {
            publish_device_status();
        }
        
        vTaskDelay(60000 / portTICK_PERIOD_MS);
    }
}

/**
 * 应用程序入口
 */
void app_main(void) {
    ESP_LOGI(TAG, "=== STM32智能家居设备启动 ===");
    ESP_LOGI(TAG, "设备ID: %s", DEVICE_ID);
    ESP_LOGI(TAG, "房间ID: %s", ROOM_ID);
    ESP_LOGI(TAG, "设备类型: %s", DEVICE_TYPE);
    
    // 构建MQTT主题
    snprintf(status_topic, sizeof(status_topic), 
             "smart_home/%s/%s/status", ROOM_ID, DEVICE_ID);
    snprintf(command_topic, sizeof(command_topic), 
             "smart_home/%s/%s", ROOM_ID, DEVICE_ID);
    
    ESP_LOGI(TAG, "状态主题: %s", status_topic);
    ESP_LOGI(TAG, "命令主题: %s", command_topic);
    
    // 初始化NVS
    esp_err_t ret = nvs_flash_init();
    if (ret == ESP_ERR_NVS_NO_FREE_PAGES || ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ret = nvs_flash_init();
    }
    ESP_ERROR_CHECK(ret);
    
    // 初始化GPIO
    init_gpio();
    
    // 初始化传感器
    init_sensors();
    
    // 初始化WiFi
    wifi_init_sta();
    
    // 等待WiFi连接
    vTaskDelay(5000 / portTICK_PERIOD_MS);
    
    // 初始化MQTT客户端
    mqtt_client = mqtt_app_start();
    
    // 创建温度读取任务
    if (strcmp(DEVICE_TYPE, "ac") == 0) {
        xTaskCreate(temperature_task, "temperature_task", 2048, NULL, 5, NULL);
    }
    
    // 创建状态上报任务
    xTaskCreate(status_report_task, "status_report_task", 2048, NULL, 5, NULL);
    
    ESP_LOGI(TAG, "系统初始化完成");
}