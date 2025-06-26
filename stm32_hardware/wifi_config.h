/**
 * WiFi配置头文件
 */

#ifndef WIFI_CONFIG_H
#define WIFI_CONFIG_H

#include "esp_wifi.h"
#include "esp_event.h"

// WiFi配置 - 请根据实际网络环境修改
#define WIFI_SSID "YOUR_WIFI_SSID"        // WiFi网络名称
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD" // WiFi密码
#define WIFI_MAXIMUM_RETRY 5               // 最大重连次数

// WiFi连接状态
typedef enum {
    WIFI_STATUS_DISCONNECTED = 0,
    WIFI_STATUS_CONNECTING,
    WIFI_STATUS_CONNECTED,
    WIFI_STATUS_FAILED
} wifi_status_t;

// 函数声明
void wifi_init_sta(void);
wifi_status_t wifi_get_status(void);
void wifi_reconnect(void);
void wifi_disconnect(void);

#endif // WIFI_CONFIG_H