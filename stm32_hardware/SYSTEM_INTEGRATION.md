# STM32硬件系统集成指南

## 概述

本指南详细说明如何将真实的STM32硬件设备集成到现有的智能家居系统中，实现与模拟器的无缝替换和协同工作。

## 系统架构对比

### 模拟器架构
```
前端控制界面 ←→ WebSocket ←→ STM32模拟器 ←→ MQTT ←→ Python后端
                              ↓
                         虚拟设备实例
```

### 硬件集成架构
```
前端控制界面 ←→ WebSocket ←→ STM32模拟器 ←→ MQTT ←→ Python后端
                              ↓           ↑
                         虚拟设备实例    真实STM32硬件
                                         ↓
                                    物理设备控制
```

## 集成步骤

### 第一步：硬件准备

1. **按照硬件接线图连接设备**
   - 参考 `HARDWARE_SETUP.md` 完成硬件连接
   - 确保所有传感器和继电器正确连接
   - 测试硬件连接的可靠性

2. **配置设备参数**
   ```c
   // 在 main.c 中配置设备信息
   #define DEVICE_ID "light1"          // 与系统中的设备ID一致
   #define ROOM_ID "living_room"       // 与系统中的房间ID一致
   #define DEVICE_TYPE "light"         // 设备类型
   #define DEVICE_NAME "客厅主灯"       // 设备名称
   ```

3. **配置网络连接**
   ```c
   // 在 wifi_config.h 中配置WiFi
   #define WIFI_SSID "YOUR_WIFI_SSID"
   #define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
   ```

### 第二步：系统配置更新

1. **更新设备配置文件**
   
   在 `stm32_simulator/home_data.json` 中添加或更新设备配置：
   ```json
   {
     "rooms": [
       {
         "id": "living_room",
         "name": "客厅",
         "devices": ["light1"]
       }
     ],
     "devices": [
       {
         "id": "light1",
         "name": "客厅主灯",
         "type": "light",
         "roomId": "living_room",
         "status": false,
         "isHardware": true,  // 标记为硬件设备
         "hardwareType": "esp32",
         "lastSeen": null
       }
     ]
   }
   ```

2. **更新Python后端配置**
   
   在 `python_backend/main.py` 中添加硬件设备支持：
   ```python
   # 硬件设备列表
   HARDWARE_DEVICES = {
       "light1": {
           "type": "esp32",
           "room_id": "living_room",
           "last_seen": None,
           "online": False
       }
   }
   
   def on_message(client, userdata, msg):
       topic = msg.topic
       message = msg.payload.decode()
       
       # 检查是否是硬件设备状态更新
       if "/status" in topic:
           device_id = extract_device_id(topic)
           if device_id in HARDWARE_DEVICES:
               HARDWARE_DEVICES[device_id]["last_seen"] = datetime.now()
               HARDWARE_DEVICES[device_id]["online"] = True
               print(f"硬件设备 {device_id} 状态更新: {message}")
   ```

### 第三步：编译和部署硬件代码

1. **编译固件**
   ```bash
   cd stm32_hardware
   ./build_and_flash.bat
   ```

2. **烧录到设备**
   - 连接ESP32到电脑
   - 运行烧录脚本
   - 监控串口输出确认启动成功

3. **验证连接**
   ```bash
   # 监控设备日志
   pio device monitor
   
   # 应该看到类似输出：
   # WiFi连接成功: 192.168.1.100
   # MQTT连接成功
   # 设备已上线: smart_home/living_room/light1
   ```

### 第四步：系统集成测试

1. **MQTT通信测试**
   ```bash
   # 订阅设备状态
   mosquitto_sub -h broker.emqx.io -t "smart_home/living_room/light1/status"
   
   # 发送控制命令
   mosquitto_pub -h broker.emqx.io -t "smart_home/living_room/light1" -m "ON"
   ```

2. **前端控制测试**
   - 打开智能家居控制界面
   - 找到对应的设备控件
   - 测试开关控制
   - 验证状态同步

3. **模拟器协同测试**
   - 同时运行模拟器和硬件设备
   - 验证两者可以同时工作
   - 测试状态同步是否正常

## 高级集成功能

### 1. 设备自动发现

在硬件代码中添加设备发现功能：

```c
// 设备发现消息
void publish_device_discovery() {
    cJSON *discovery = cJSON_CreateObject();
    cJSON *device_info = cJSON_CreateObject();
    
    cJSON_AddStringToObject(device_info, "id", DEVICE_ID);
    cJSON_AddStringToObject(device_info, "name", DEVICE_NAME);
    cJSON_AddStringToObject(device_info, "type", DEVICE_TYPE);
    cJSON_AddStringToObject(device_info, "room_id", ROOM_ID);
    cJSON_AddStringToObject(device_info, "hardware_type", "esp32");
    cJSON_AddStringToObject(device_info, "firmware_version", "1.0.0");
    
    cJSON_AddItemToObject(discovery, "type", cJSON_CreateString("device_discovery"));
    cJSON_AddItemToObject(discovery, "device", device_info);
    
    char *json_string = cJSON_Print(discovery);
    esp_mqtt_client_publish(mqtt_client, "smart_home/discovery", json_string, 0, 1, 0);
    
    free(json_string);
    cJSON_Delete(discovery);
}
```

### 2. 设备健康监控

```c
// 设备健康状态上报
void publish_device_health() {
    cJSON *health = cJSON_CreateObject();
    
    // 获取系统信息
    esp_chip_info_t chip_info;
    esp_chip_info(&chip_info);
    
    cJSON_AddStringToObject(health, "device_id", DEVICE_ID);
    cJSON_AddNumberToObject(health, "uptime", esp_timer_get_time() / 1000000);
    cJSON_AddNumberToObject(health, "free_heap", esp_get_free_heap_size());
    cJSON_AddNumberToObject(health, "wifi_rssi", wifi_get_rssi());
    cJSON_AddNumberToObject(health, "cpu_freq", chip_info.freq_mhz);
    
    char *json_string = cJSON_Print(health);
    esp_mqtt_client_publish(mqtt_client, "smart_home/health", json_string, 0, 1, 0);
    
    free(json_string);
    cJSON_Delete(health);
}
```

### 3. 固件OTA更新

```c
#include "esp_ota_ops.h"
#include "esp_http_client.h"

// OTA更新功能
void handle_ota_update(const char* firmware_url) {
    ESP_LOGI(TAG, "开始OTA更新: %s", firmware_url);
    
    esp_http_client_config_t config = {
        .url = firmware_url,
        .cert_pem = NULL,
    };
    
    esp_err_t ret = esp_https_ota(&config);
    if (ret == ESP_OK) {
        ESP_LOGI(TAG, "OTA更新成功，重启设备");
        esp_restart();
    } else {
        ESP_LOGE(TAG, "OTA更新失败");
    }
}
```

### 4. 设备配置远程更新

```c
// 处理配置更新命令
void handle_config_update(cJSON *config) {
    if (cJSON_HasObjectItem(config, "device_name")) {
        const char *new_name = cJSON_GetObjectItem(config, "device_name")->valuestring;
        // 更新设备名称
        strncpy(device_name, new_name, sizeof(device_name));
    }
    
    if (cJSON_HasObjectItem(config, "report_interval")) {
        int new_interval = cJSON_GetObjectItem(config, "report_interval")->valueint;
        // 更新上报间隔
        report_interval = new_interval;
    }
    
    // 保存配置到NVS
    save_config_to_nvs();
    
    ESP_LOGI(TAG, "设备配置已更新");
}
```

## 多设备管理

### 1. 设备组管理

```json
// 在 home_data.json 中定义设备组
{
  "device_groups": [
    {
      "id": "living_room_lights",
      "name": "客厅灯光组",
      "devices": ["light1", "light2", "light3"],
      "type": "light_group"
    }
  ]
}
```

### 2. 场景控制

```json
// 定义场景
{
  "scenes": [
    {
      "id": "movie_mode",
      "name": "观影模式",
      "actions": [
        {"device_id": "light1", "action": "off"},
        {"device_id": "light2", "action": "dim", "value": 20},
        {"device_id": "ac1", "action": "set_temp", "value": 24}
      ]
    }
  ]
}
```

### 3. 自动化规则

```python
# 在 Python 后端添加自动化规则
class AutomationRule:
    def __init__(self, rule_config):
        self.id = rule_config['id']
        self.name = rule_config['name']
        self.triggers = rule_config['triggers']
        self.conditions = rule_config['conditions']
        self.actions = rule_config['actions']
    
    def check_trigger(self, event):
        # 检查触发条件
        for trigger in self.triggers:
            if self.match_trigger(trigger, event):
                if self.check_conditions():
                    self.execute_actions()
                    return True
        return False
```

## 性能优化

### 1. 消息队列优化

```c
// 使用消息队列缓存MQTT消息
#define MQTT_QUEUE_SIZE 10
QueueHandle_t mqtt_queue;

typedef struct {
    char topic[128];
    char payload[256];
    int qos;
} mqtt_message_t;

void mqtt_queue_init() {
    mqtt_queue = xQueueCreate(MQTT_QUEUE_SIZE, sizeof(mqtt_message_t));
}

void mqtt_publish_queued(const char* topic, const char* payload, int qos) {
    mqtt_message_t msg;
    strncpy(msg.topic, topic, sizeof(msg.topic));
    strncpy(msg.payload, payload, sizeof(msg.payload));
    msg.qos = qos;
    
    if (xQueueSend(mqtt_queue, &msg, 0) != pdTRUE) {
        ESP_LOGW(TAG, "MQTT队列已满，丢弃消息");
    }
}
```

### 2. 电源管理

```c
// 智能电源管理
void power_management_init() {
    // 配置CPU频率
    esp_pm_config_esp32_t pm_config = {
        .max_freq_mhz = 240,
        .min_freq_mhz = 80,
        .light_sleep_enable = true
    };
    esp_pm_configure(&pm_config);
}

void enter_sleep_mode() {
    ESP_LOGI(TAG, "进入睡眠模式");
    
    // 配置唤醒源
    esp_sleep_enable_timer_wakeup(30 * 1000000); // 30秒后唤醒
    esp_sleep_enable_ext0_wakeup(GPIO_NUM_0, 0); // 按键唤醒
    
    // 进入深度睡眠
    esp_deep_sleep_start();
}
```

## 故障处理和恢复

### 1. 网络断线重连

```c
void network_recovery_task(void *pvParameters) {
    while (1) {
        if (wifi_get_status() != WIFI_STATUS_CONNECTED) {
            ESP_LOGW(TAG, "WiFi连接丢失，尝试重连");
            wifi_reconnect();
        }
        
        if (!mqtt_is_connected()) {
            ESP_LOGW(TAG, "MQTT连接丢失，尝试重连");
            mqtt_reconnect();
        }
        
        vTaskDelay(10000 / portTICK_PERIOD_MS); // 每10秒检查一次
    }
}
```

### 2. 看门狗保护

```c
#include "esp_task_wdt.h"

void watchdog_init() {
    // 初始化看门狗
    esp_task_wdt_init(30, true); // 30秒超时
    esp_task_wdt_add(NULL); // 添加当前任务
}

void main_loop() {
    while (1) {
        // 主要业务逻辑
        handle_mqtt_messages();
        read_sensors();
        update_device_status();
        
        // 喂狗
        esp_task_wdt_reset();
        
        vTaskDelay(1000 / portTICK_PERIOD_MS);
    }
}
```

### 3. 异常恢复

```c
void exception_handler() {
    // 保存关键状态
    save_device_state_to_nvs();
    
    // 记录异常信息
    ESP_LOGE(TAG, "系统异常，准备重启");
    
    // 发送异常报告
    publish_error_report();
    
    // 延迟重启
    vTaskDelay(5000 / portTICK_PERIOD_MS);
    esp_restart();
}
```

## 安全考虑

### 1. MQTT安全

```c
// 启用TLS加密
esp_mqtt_client_config_t mqtt_cfg = {
    .broker.address.uri = "mqtts://secure-broker.example.com",
    .broker.address.port = 8883,
    .broker.verification.certificate = server_cert_pem_start,
    .credentials.client_id = client_id,
    .credentials.username = device_username,
    .credentials.authentication.password = device_password,
};
```

### 2. 设备认证

```c
// 设备证书认证
const char device_cert[] = "-----BEGIN CERTIFICATE-----\n..."
const char device_key[] = "-----BEGIN PRIVATE KEY-----\n..."

esp_mqtt_client_config_t mqtt_cfg = {
    .credentials.authentication.certificate = device_cert,
    .credentials.authentication.key = device_key,
};
```

### 3. 固件签名验证

```c
// 验证固件签名
bool verify_firmware_signature(const uint8_t* firmware, size_t size) {
    // 实现签名验证逻辑
    return signature_verify(firmware, size, public_key);
}
```

## 监控和维护

### 1. 设备监控面板

创建设备监控界面，显示：
- 设备在线状态
- 网络连接质量
- 硬件健康状态
- 错误日志统计

### 2. 远程诊断

```c
// 远程诊断命令处理
void handle_diagnostic_command(const char* command) {
    if (strcmp(command, "get_system_info") == 0) {
        publish_system_info();
    } else if (strcmp(command, "run_self_test") == 0) {
        run_hardware_self_test();
    } else if (strcmp(command, "get_logs") == 0) {
        publish_recent_logs();
    }
}
```

### 3. 性能统计

```c
// 性能统计
typedef struct {
    uint32_t mqtt_messages_sent;
    uint32_t mqtt_messages_received;
    uint32_t wifi_reconnects;
    uint32_t system_restarts;
    uint32_t uptime_seconds;
} device_stats_t;

void update_statistics() {
    device_stats.uptime_seconds = esp_timer_get_time() / 1000000;
    // 定期上报统计信息
    if (device_stats.uptime_seconds % 3600 == 0) { // 每小时上报
        publish_device_statistics();
    }
}
```

通过以上集成步骤和功能实现，真实的STM32硬件设备可以完美集成到现有的智能家居系统中，实现与模拟器的协同工作，提供更加真实和可靠的设备控制体验。