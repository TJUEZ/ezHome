# 设计文档

## 概述

本设计文档描述了基于 MQTT 通信的智能家电自然语言控制系统的技术架构和实现方案。系统由三个核心模块组成：手环应用（Vela JS）、MQTT 云平台（Python Flask）和 STM32 模拟器（React TypeScript），通过 MQTT 协议实现设备间的实时通信和状态同步。

## 架构设计

### 系统架构图

```mermaid
graph TB
    subgraph "手环应用 (Vela JS)"
        A[自然语言输入界面]
        B[语音识别模块]
        C[预设指令选择]
        D[设备状态显示]
        E[MQTT客户端]
    end

    subgraph "MQTT云平台 (Python Flask)"
        F[内置MQTT Broker]
        G[自然语言处理器]
        H[设备状态管理]
        I[WebSocket服务]
        J[HTTP API接口]
    end

    subgraph "STM32模拟器 (React)"
        K[设备控制界面]
        L[MQTT客户端]
        M[设备状态模拟]
        N[家电设备组件]
    end

    A --> B
    A --> C
    B --> E
    C --> E
    E <--> F
    F --> G
    G --> H
    H --> I
    J --> A
    F <--> L
    L --> M
    M --> N
    D <-- I
    K <-- N
```

### 通信流程图

```mermaid
sequenceDiagram
    participant W as 手环应用
    participant C as MQTT云平台
    participant S as STM32模拟器

    Note over W,S: 系统初始化
    W->>C: 连接MQTT Broker
    S->>C: 连接MQTT Broker
    C->>W: 连接确认
    C->>S: 连接确认

    Note over W,S: 自然语言控制流程
    W->>W: 用户输入"打开客厅灯"
    W->>C: HTTP POST /api/nlp/process
    C->>C: 解析自然语言指令
    C->>S: MQTT发布控制命令
    S->>S: 执行设备控制
    S->>C: MQTT发布状态更新
    C->>W: WebSocket推送状态变化
    W->>W: 更新界面显示
```

## 组件设计

### 1. 手环应用 (Vela JS)

#### 1.1 技术栈

- **框架**: Xiaomi Vela JS
- **启动方式**: `npm run preview:vela`
- **设计规范**: 参考 Vela JS 最佳实践（settings 应用）
- **通信方式**: HTTP API + WebSocket（替代直接 MQTT 连接）

#### 1.2 核心组件

##### 自然语言输入界面 (`src/pages/voice/`)

```javascript
// voice/index.ux
<template>
  <div class="voice-control-page">
    <div class="header">
      <text class="title">语音控制</text>
      <div class="connection-status {{ connectionStatus }}">
        <text class="status-text">{{ statusText }}</text>
      </div>
    </div>

    <div class="voice-input-section">
      <!-- 语音输入按钮 -->
      <div class="voice-button {{ isListening ? 'listening' : '' }}"
           onclick="toggleVoiceInput">
        <text class="voice-icon">🎤</text>
        <text class="voice-text">{{ voiceButtonText }}</text>
      </div>

      <!-- 预设指令列表 -->
      <div class="preset-commands">
        <text class="section-title">常用指令</text>
        <div class="command-list">
          <div class="command-item"
               for="command in presetCommands"
               onclick="selectPresetCommand(command)">
            <text class="command-text">{{ command.text }}</text>
            <text class="command-desc">{{ command.description }}</text>
          </div>
        </div>
      </div>
    </div>

    <!-- 设备状态显示 -->
    <div class="device-status-section">
      <text class="section-title">设备状态</text>
      <div class="device-grid">
        <div class="device-card"
             for="device in devices"
             class="{{ device.status === 'on' ? 'active' : '' }}">
          <div class="device-header">
            <text class="device-icon">{{ device.icon }}</text>
            <text class="device-name">{{ device.name }}</text>
          </div>
          <text class="device-status">{{ getDeviceStatusText(device) }}</text>
        </div>
      </div>
    </div>
  </div>
</template>
```

##### 设备状态管理器 (`src/common/device-manager.js`)

```javascript
class DeviceManager {
  constructor() {
    this.devices = new Map();
    this.connectionStatus = "disconnected";
    this.eventCallbacks = new Map();
  }

  async initialize() {
    // 初始化与云平台的连接
    await this.connectToCloudPlatform();
    // 启动状态同步
    this.startStatusSync();
  }

  async sendNaturalLanguageCommand(text) {
    const response = await this.httpRequest("POST", "/api/nlp/process", {
      command: text,
      source: "wearable",
      timestamp: Date.now(),
    });
    return response;
  }

  updateDeviceStatus(deviceId, status) {
    const device = this.devices.get(deviceId);
    if (device) {
      Object.assign(device, status);
      this.notifyStatusChange(deviceId, device);
    }
  }
}
```

#### 1.3 界面设计规范

基于 Vela JS 最佳实践，界面设计遵循以下原则：

1. **色彩方案**: 深色主题，符合手环设备特点
2. **字体大小**: 12-16px，确保可读性
3. **触控区域**: 最小 44px，适合手指操作
4. **动画效果**: 简洁流畅，避免过度动画
5. **布局结构**: 垂直滚动，单列布局为主

### 2. MQTT 云平台 (Python Flask)

#### 2.1 技术栈

- **后端框架**: Flask + Flask-SocketIO
- **MQTT 代理**: 内置 MQTT Broker (端口 9883)
- **WebSocket**: 实时状态推送
- **自然语言处理**: 基于规则的 NLP 引擎

#### 2.2 核心组件

##### MQTT 代理服务 (`mqtt_broker.py`)

```python
class SmartHomeMQTTBroker:
    def __init__(self, host='localhost', port=9883):
        self.host = host
        self.port = port
        self.clients = {}
        self.subscriptions = defaultdict(set)
        self.device_states = {}

    def start(self):
        # 启动MQTT代理服务
        self._start_mosquitto_broker()
        # 启动消息路由
        self._start_message_router()

    def handle_device_message(self, client_id, topic, payload):
        # 处理设备消息并路由
        topic_info = self.parse_topic(topic)
        if topic_info['type'] == 'status':
            self.update_device_state(topic_info['device_id'], payload)
        elif topic_info['type'] == 'control':
            self.route_control_command(topic_info, payload)
```

##### 自然语言处理器 (`nlp_processor.py`)

```python
class NaturalLanguageProcessor:
    def __init__(self):
        self.device_patterns = {
            'light': ['灯', '照明', 'light', '灯光'],
            'air_conditioner': ['空调', 'ac', '冷气', '制冷'],
            'curtain': ['窗帘', 'curtain', '遮阳'],
            'fan': ['风扇', 'fan', '电扇']
        }

        self.action_patterns = {
            'turn_on': ['打开', '开启', '开', 'on', '启动'],
            'turn_off': ['关闭', '关', 'off', '停止'],
            'set_brightness': ['亮度', '调节', '设置'],
            'set_temperature': ['温度', '调温', '设温']
        }

    def process_command(self, text):
        """
        处理自然语言指令
        返回: {
            'device_type': str,
            'device_id': str,
            'action': str,
            'parameters': dict,
            'confidence': float
        }
        """
        # 设备识别
        device_info = self.identify_device(text)
        # 动作识别
        action_info = self.identify_action(text)
        # 参数提取
        parameters = self.extract_parameters(text, device_info, action_info)

        return {
            'device_type': device_info['type'],
            'device_id': device_info['id'],
            'action': action_info['action'],
            'parameters': parameters,
            'confidence': min(device_info['confidence'], action_info['confidence'])
        }
```

##### HTTP API 接口 (`api_routes.py`)

```python
@app.route('/api/nlp/process', methods=['POST'])
def process_natural_language():
    data = request.get_json()
    command_text = data.get('command', '')

    # 处理自然语言指令
    result = nlp_processor.process_command(command_text)

    if result['confidence'] > 0.7:
        # 发送MQTT控制命令
        mqtt_topic = f"smart_home/stm32/{result['device_id']}/control"
        mqtt_payload = json.dumps({
            'action': result['action'],
            'parameters': result['parameters'],
            'timestamp': time.time()
        })

        platform_state.mqtt_client.publish(mqtt_topic, mqtt_payload)

        return jsonify({
            'success': True,
            'result': result,
            'message': f"指令已发送: {command_text}"
        })
    else:
        return jsonify({
            'success': False,
            'error': '无法识别的指令',
            'suggestions': get_command_suggestions()
        }), 400

@app.route('/api/devices/status', methods=['GET'])
def get_device_status():
    return jsonify(platform_state.device_states)

@app.route('/api/devices/control', methods=['POST'])
def control_device():
    data = request.get_json()
    device_id = data.get('device_id')
    action = data.get('action')
    parameters = data.get('parameters', {})

    # 构建MQTT控制消息
    mqtt_topic = f"smart_home/stm32/{device_id}/control"
    mqtt_payload = json.dumps({
        'action': action,
        'parameters': parameters,
        'timestamp': time.time()
    })

    success = platform_state.mqtt_client.publish(mqtt_topic, mqtt_payload)

    return jsonify({
        'success': success,
        'device_id': device_id,
        'action': action
    })
```

### 3. STM32 模拟器 (React TypeScript)

#### 3.1 技术栈

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite
- **MQTT 客户端**: mqtt.js
- **状态管理**: Zustand
- **UI 组件**: Tailwind CSS + Lucide React

#### 3.2 核心组件

##### MQTT 客户端服务 (`src/services/MQTTService.ts`)

```typescript
interface DeviceState {
  id: string;
  name: string;
  type: "light" | "air_conditioner" | "curtain" | "fan";
  status: "on" | "off" | "open" | "closed";
  parameters: Record<string, any>;
  lastUpdate: number;
}

class MQTTService {
  private client: mqtt.MqttClient | null = null;
  private devices: Map<string, DeviceState> = new Map();
  private eventCallbacks: Map<string, Function[]> = new Map();

  async connect(): Promise<boolean> {
    try {
      this.client = mqtt.connect("ws://localhost:9883", {
        clientId: `stm32_simulator_${Date.now()}`,
        clean: true,
        keepalive: 60,
      });

      this.client.on("connect", () => {
        console.log("Connected to MQTT broker");
        this.subscribeToControlTopics();
        this.publishInitialStatus();
      });

      this.client.on("message", (topic, payload) => {
        this.handleIncomingMessage(topic, payload.toString());
      });

      return true;
    } catch (error) {
      console.error("MQTT connection failed:", error);
      return false;
    }
  }

  private subscribeToControlTopics(): void {
    const controlTopics = [
      "smart_home/stm32/+/control",
      "smart_home/device/+/sync",
    ];

    controlTopics.forEach((topic) => {
      this.client?.subscribe(topic, { qos: 1 });
    });
  }

  private handleIncomingMessage(topic: string, payload: string): void {
    try {
      const topicParts = topic.split("/");
      if (topicParts[3] === "control") {
        const deviceId = topicParts[2];
        const command = JSON.parse(payload);
        this.executeDeviceControl(deviceId, command);
      }
    } catch (error) {
      console.error("Error handling MQTT message:", error);
    }
  }

  private executeDeviceControl(deviceId: string, command: any): void {
    const device = this.devices.get(deviceId);
    if (!device) {
      console.warn(`Device not found: ${deviceId}`);
      return;
    }

    // 执行设备控制逻辑
    switch (command.action) {
      case "turn_on":
        device.status = "on";
        break;
      case "turn_off":
        device.status = "off";
        break;
      case "set_brightness":
        if (device.type === "light") {
          device.parameters.brightness = command.parameters.brightness;
        }
        break;
      case "set_temperature":
        if (device.type === "air_conditioner") {
          device.parameters.temperature = command.parameters.temperature;
        }
        break;
    }

    device.lastUpdate = Date.now();
    this.publishDeviceStatus(device);
    this.notifyDeviceUpdate(device);
  }

  private publishDeviceStatus(device: DeviceState): void {
    const topic = `smart_home/stm32/${device.id}/status`;
    const payload = JSON.stringify({
      device_id: device.id,
      status: device.status,
      parameters: device.parameters,
      timestamp: device.lastUpdate,
    });

    this.client?.publish(topic, payload, { qos: 1, retain: true });
  }
}
```

##### 设备组件 (`src/components/DeviceCard.tsx`)

```typescript
interface DeviceCardProps {
  device: DeviceState;
  onDeviceControl: (deviceId: string, action: string, parameters?: any) => void;
}

export const DeviceCard: React.FC<DeviceCardProps> = ({
  device,
  onDeviceControl,
}) => {
  const getDeviceIcon = (type: string) => {
    const icons = {
      light: "💡",
      air_conditioner: "❄️",
      curtain: "🪟",
      fan: "🌀",
    };
    return icons[type] || "🏠";
  };

  const handleToggle = () => {
    const newAction = device.status === "on" ? "turn_off" : "turn_on";
    onDeviceControl(device.id, newAction);
  };

  return (
    <div className={`device-card ${device.status === "on" ? "active" : ""}`}>
      <div className="device-header">
        <div className="device-info">
          <span className="device-icon">{getDeviceIcon(device.type)}</span>
          <span className="device-name">{device.name}</span>
        </div>
        <button
          className={`toggle-button ${device.status}`}
          onClick={handleToggle}
        >
          <div className="toggle-handle" />
        </button>
      </div>

      <div className="device-status">
        <span className="status-text">
          {device.status === "on" ? "开启" : "关闭"}
        </span>
        <span className="last-update">
          {new Date(device.lastUpdate).toLocaleTimeString()}
        </span>
      </div>

      {/* 设备特定控制 */}
      {device.type === "light" && device.status === "on" && (
        <div className="brightness-control">
          <label>亮度: {device.parameters.brightness}%</label>
          <input
            type="range"
            min="0"
            max="100"
            value={device.parameters.brightness}
            onChange={(e) =>
              onDeviceControl(device.id, "set_brightness", {
                brightness: parseInt(e.target.value),
              })
            }
          />
        </div>
      )}

      {device.type === "air_conditioner" && device.status === "on" && (
        <div className="temperature-control">
          <label>温度: {device.parameters.temperature}°C</label>
          <div className="temp-buttons">
            <button
              onClick={() =>
                onDeviceControl(device.id, "set_temperature", {
                  temperature: device.parameters.temperature - 1,
                })
              }
            >
              -
            </button>
            <button
              onClick={() =>
                onDeviceControl(device.id, "set_temperature", {
                  temperature: device.parameters.temperature + 1,
                })
              }
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
```

## 数据模型

### MQTT 主题结构

```
smart_home/
├── stm32/
│   ├── {device_id}/
│   │   ├── status          # 设备状态上报
│   │   └── control         # 设备控制命令
│   └── system/
│       └── heartbeat       # 系统心跳
├── wearable/
│   ├── {device_id}/
│   │   ├── status          # 手环状态
│   │   └── control         # 手环控制
│   └── nlp/
│       └── command         # 自然语言指令
└── system/
    ├── status              # 系统状态
    └── sync                # 设备同步
```

### 消息格式定义

#### 设备状态消息

```json
{
  "device_id": "living_room_light",
  "device_type": "light",
  "status": "on",
  "parameters": {
    "brightness": 75,
    "color_temperature": 3000
  },
  "timestamp": 1640995200000,
  "room_id": "living_room"
}
```

#### 设备控制消息

```json
{
  "action": "set_brightness",
  "parameters": {
    "brightness": 80
  },
  "source": "wearable",
  "timestamp": 1640995200000,
  "request_id": "req_123456"
}
```

#### 自然语言指令消息

```json
{
  "command_text": "打开客厅灯并调节亮度到50%",
  "processed_commands": [
    {
      "device_id": "living_room_light",
      "action": "turn_on"
    },
    {
      "device_id": "living_room_light",
      "action": "set_brightness",
      "parameters": { "brightness": 50 }
    }
  ],
  "confidence": 0.95,
  "timestamp": 1640995200000
}
```

## 错误处理

### 1. 连接错误处理

- MQTT 连接失败时自动重连（最多 5 次）
- 网络断开时切换到本地模式
- 连接恢复时自动同步设备状态

### 2. 消息处理错误

- 无效消息格式时记录错误日志
- 未知设备 ID 时返回错误响应
- 超时消息自动丢弃

### 3. 自然语言处理错误

- 识别置信度低于阈值时提供建议指令
- 语法错误时返回格式示例
- 设备不存在时列出可用设备

## 测试策略

### 1. 单元测试

- 自然语言处理器测试
- MQTT 消息路由测试
- 设备状态管理测试

### 2. 集成测试

- 端到端通信流程测试
- 设备状态同步测试
- 错误恢复机制测试

### 3. 用户界面测试

- Vela JS 界面响应性测试
- 触控操作准确性测试
- 不同设备尺寸适配测试

## 性能优化

### 1. MQTT 优化

- 使用 QoS 1 确保消息可靠传递
- 启用消息保留机制
- 限制消息队列大小防止内存溢出

### 2. 界面优化

- 虚拟滚动处理大量设备列表
- 防抖处理频繁的状态更新
- 缓存设备状态减少重复渲染

### 3. 网络优化

- WebSocket 连接池管理
- 消息批量处理
- 断线重连指数退避策略
