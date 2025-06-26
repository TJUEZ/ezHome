/**
 * MQTT客户端实现
 */

#include <stdio.h>
#include <string.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "mqtt_client.h"
#include "mqtt_client_custom.h"

static const char *TAG = "MQTT_CLIENT";

// 外部变量声明
extern char command_topic[128];
extern char status_topic[128];

// MQTT客户端句柄
static esp_mqtt_client_handle_t client = NULL;

/**
 * MQTT事件处理函数
 */
static void mqtt_event_handler(void *handler_args, esp_event_base_t base, int32_t event_id, void *event_data) {
    esp_mqtt_event_handle_t event = event_data;
    esp_mqtt_client_handle_t client = event->client;
    int msg_id;
    
    switch ((esp_mqtt_event_id_t)event_id) {
    case MQTT_EVENT_CONNECTED:
        ESP_LOGI(TAG, "MQTT连接成功");
        
        // 订阅设备命令主题
        msg_id = esp_mqtt_client_subscribe(client, command_topic, 1);
        ESP_LOGI(TAG, "订阅主题: %s, msg_id=%d", command_topic, msg_id);
        
        // 发布设备在线状态
        publish_device_status();
        break;
        
    case MQTT_EVENT_DISCONNECTED:
        ESP_LOGI(TAG, "MQTT连接断开");
        break;
        
    case MQTT_EVENT_SUBSCRIBED:
        ESP_LOGI(TAG, "订阅成功, msg_id=%d", event->msg_id);
        break;
        
    case MQTT_EVENT_UNSUBSCRIBED:
        ESP_LOGI(TAG, "取消订阅, msg_id=%d", event->msg_id);
        break;
        
    case MQTT_EVENT_PUBLISHED:
        ESP_LOGI(TAG, "消息发布成功, msg_id=%d", event->msg_id);
        break;
        
    case MQTT_EVENT_DATA:
        ESP_LOGI(TAG, "收到MQTT数据");
        ESP_LOGI(TAG, "主题: %.*s", event->topic_len, event->topic);
        ESP_LOGI(TAG, "数据: %.*s", event->data_len, event->data);
        
        // 处理接收到的消息
        char topic[256];
        char data[256];
        
        strncpy(topic, event->topic, event->topic_len);
        topic[event->topic_len] = '\0';
        
        strncpy(data, event->data, event->data_len);
        data[event->data_len] = '\0';
        
        handle_mqtt_message(topic, data, event->data_len);
        break;
        
    case MQTT_EVENT_ERROR:
        ESP_LOGI(TAG, "MQTT错误事件");
        if (event->error_handle->error_type == MQTT_ERROR_TYPE_TCP_TRANSPORT) {
            ESP_LOGI(TAG, "TCP传输错误: 0x%x", event->error_handle->esp_tls_last_esp_err);
            ESP_LOGI(TAG, "TLS错误: 0x%x", event->error_handle->esp_tls_stack_err);
            ESP_LOGI(TAG, "捕获的errno: %d (%s)", event->error_handle->esp_transport_sock_errno,
                     strerror(event->error_handle->esp_transport_sock_errno));
        } else if (event->error_handle->error_type == MQTT_ERROR_TYPE_CONNECTION_REFUSED) {
            ESP_LOGI(TAG, "连接被拒绝错误: 0x%x", event->error_handle->connect_return_code);
        } else {
            ESP_LOGW(TAG, "未知错误类型: 0x%x", event->error_handle->error_type);
        }
        break;
        
    default:
        ESP_LOGI(TAG, "其他MQTT事件id: %d", event->event_id);
        break;
    }
}

/**
 * 启动MQTT客户端
 */
esp_mqtt_client_handle_t mqtt_app_start(void) {
    // 生成唯一的客户端ID
    char client_id[64];
    uint8_t mac[6];
    esp_read_mac(mac, ESP_MAC_WIFI_STA);
    snprintf(client_id, sizeof(client_id), "%s%02x%02x%02x%02x%02x%02x",
             MQTT_CLIENT_ID_PREFIX, mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
    
    ESP_LOGI(TAG, "MQTT客户端ID: %s", client_id);
    
    // MQTT客户端配置
    esp_mqtt_client_config_t mqtt_cfg = {
        .broker.address.uri = MQTT_BROKER_URL,
        .broker.address.port = MQTT_BROKER_PORT,
        .credentials.client_id = client_id,
        .credentials.username = MQTT_USERNAME,
        .credentials.authentication.password = MQTT_PASSWORD,
        .session.keepalive = 60,
        .session.disable_clean_session = false,
        .network.reconnect_timeout_ms = 10000,
        .network.timeout_ms = 10000,
        .buffer.size = 1024,
        .buffer.out_size = 1024,
    };
    
    // 如果用户名为空，则不设置认证
    if (strlen(MQTT_USERNAME) == 0) {
        mqtt_cfg.credentials.username = NULL;
        mqtt_cfg.credentials.authentication.password = NULL;
    }
    
    client = esp_mqtt_client_init(&mqtt_cfg);
    if (client == NULL) {
        ESP_LOGE(TAG, "MQTT客户端初始化失败");
        return NULL;
    }
    
    // 注册事件处理函数
    esp_mqtt_client_register_event(client, ESP_EVENT_ANY_ID, mqtt_event_handler, NULL);
    
    // 启动MQTT客户端
    esp_err_t err = esp_mqtt_client_start(client);
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "MQTT客户端启动失败: %s", esp_err_to_name(err));
        return NULL;
    }
    
    ESP_LOGI(TAG, "MQTT客户端启动成功");
    return client;
}

/**
 * 停止MQTT客户端
 */
void mqtt_app_stop(void) {
    if (client != NULL) {
        esp_mqtt_client_stop(client);
        esp_mqtt_client_destroy(client);
        client = NULL;
        ESP_LOGI(TAG, "MQTT客户端已停止");
    }
}

/**
 * 重连MQTT客户端
 */
void mqtt_reconnect(void) {
    if (client != NULL) {
        esp_mqtt_client_reconnect(client);
        ESP_LOGI(TAG, "尝试重连MQTT");
    }
}

/**
 * 检查MQTT连接状态
 */
bool mqtt_is_connected(void) {
    // 这里可以添加连接状态检查逻辑
    return (client != NULL);
}