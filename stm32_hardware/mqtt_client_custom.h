/**
 * MQTT客户端头文件
 */

#ifndef MQTT_CLIENT_CUSTOM_H
#define MQTT_CLIENT_CUSTOM_H

#include "mqtt_client.h"

// MQTT配置
#define MQTT_BROKER_URL "mqtt://broker.emqx.io"
#define MQTT_BROKER_PORT 1883
#define MQTT_CLIENT_ID_PREFIX "smart_home_device_"
#define MQTT_USERNAME ""  // 如果需要认证，在这里设置
#define MQTT_PASSWORD ""  // 如果需要认证，在这里设置

// 函数声明
esp_mqtt_client_handle_t mqtt_app_start(void);
void mqtt_app_stop(void);
void publish_device_status(void);
void handle_mqtt_message(const char* topic, const char* data, int data_len);

#endif // MQTT_CLIENT_CUSTOM_H