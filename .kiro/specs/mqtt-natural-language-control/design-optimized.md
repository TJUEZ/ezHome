# 优化设计文档 - 基于 MCP-MQTT 架构

## 概述

基于对 mcp2mqtt 项目的深入研究，本文档提出了一个更高效的智能家电自然语言控制系统架构。系统采用 Model Context Protocol (MCP) 作为 AI 大模型与硬件设备之间的桥梁，通过 MQTT 协议实现设备通信，大幅简化了自然语言处理的复杂度。

### 核心优势

- **直接 AI 集成**：通过 MCP 协议直接与 Claude、GPT 等大模型通信，无需自建 NLP 引擎
- **配置驱动**：通过 YAML 配置定义设备和命令，支持动态扩展
- **异步高效**：基于 asyncio 的异步架构，支持高并发处理
- **标准化协议**：使用成熟的 MCP 和 MQTT 协议，确保系统稳定性

## 优化后的系统架构

### 整体架构图

```mermaid
graph TB
    subgraph "AI大模型层"
        AI[Claude/GPT等大模型]
    end

    subgraph "MCP-MQTT桥接服务"
        MCP[MCP服务器]
        BRIDGE[MQTT桥接器]
        CONFIG[配置管理器]
    end

    subgraph "设备层"
        WEARABLE[手环应用<br/>Vela JS]
        STM32[STM32模拟器<br/>React]
        MQTT_BROKER[MQTT代理<br/>EMQX/Mosquitto]
    end

    AI <--> MCP
    MCP <--> BRIDGE
    BRIDGE <--> CONFIG
    BRIDGE <--> MQTT_BROKER
    MQTT_BROKER <--> WEARABLE
    MQTT_BROKER <--> STM32
```

### 通信流程图

```mermaid
sequenceDiagram
    participant User as 用户
    participant AI as AI大模型
    participant MCP as MCP服务器
    participant MQTT as MQTT代理
    participant Device as 设备

    User->>AI: "打开客厅灯"
    AI->>MCP: call_tool(light_control, {room: "living_room", action: "on"})
    MCP->>MQTT: publish("smart_home/living_room/light/control", "on")
    MQTT->>Device: 转发控制命令
    Device->>MQTT: publish("smart_home/living_room/light/status", "on")
    MQTT->>MCP: 状态更新
    MCP->>AI: 返回执行结果
    AI->>User: "客厅灯已打开"
```

## 核心组件设计

### 1. MCP-MQTT 桥接服务

这是系统的核心组件，负责将 MCP 协议转换为 MQTT 消息。

#### 配置文件结构 (`smart_home_config.yaml`)

```yaml
# MQTT服务器配置
mqtt:
  broker: "localhost"
  port: 1883
  client_id: "smart_home_mcp_bridge"
  username: ""
  password: ""
  keepalive: 60
  response_start_string: "STATUS"

# MCP工具定义
tools:
  # 灯光控制
  light_control:
    name: "light_control"
    description: "控制智能灯光开关和亮度"
    parameters:
      - name: "room"
        type: "string"
        description: "房间名称"
        required: true
        enum: ["living_room", "bedroom", "kitchen"]
      - name: "action"
        type: "string"
        description: "操作类型"
        required: true
        enum: ["on", "off", "toggle"]
      - name: "brightness"
        type: "integer"
        description: "亮度值(0-100)"
        required: false
    mqtt_topic: "smart_home/{room}/light/control"
    response_topic: "smart_home/{room}/light/status"
    response_format: "STATUS LIGHT {room} {action} OK"

  # 空调控制
  ac_control:
    name: "ac_control"
    description: "控制空调开关、温度和模式"
    parameters:
      - name: "room"
        type: "string"
        description: "房间名称"
        required: true
        enum: ["living_room", "bedroom"]
      - name: "action"
        type: "string"
        description: "操作类型"
        required: true
        enum: ["on", "off", "set_temp", "set_mode"]
      - name: "temperature"
        type: "integer"
        description: "目标温度(16-30)"
        required: false
      - name: "mode"
        type: "string"
        description: "工作模式"
        required: false
        enum: ["cool", "heat", "auto", "fan"]
    mqtt_topic: "smart_home/{room}/ac/control"
    response_topic: "smart_home/{room}/ac/status"
    response_format: "STATUS AC {room} {action} OK"

  # 窗帘控制
  curtain_control:
    name: "curtain_control"
    description: "控制智能窗帘开关和位置"
    parameters:
      - name: "room"
        type: "string"
        description: "房间名称"
        required: true
        enum: ["living_room", "bedroom"]
      - name: "action"
        type: "string"
        description: "操作类型"
        required: true
        enum: ["open", "close", "set_position"]
      - name: "position"
        type: "integer"
        description: "位置百分比(0-100)"
        required: false
    mqtt_topic: "smart_home/{room}/curtain/control"
    response_topic: "smart_home/{room}/curtain/status"
    response_format: "STATUS CURTAIN {room} {action} OK"

  # 获取设备状态
  get_device_status:
    name: "get_device_status"
    description: "获取所有设备的当前状态"
    parameters:
      - name: "room"
        type: "string"
        description: "房间名称(可选，不指定则获取所有房间)"
        required: false
    mqtt_topic: "smart_home/system/status_request"
    response_topic: "smart_home/system/status_response"
    response_format: "STATUS SYSTEM {data} OK"
```

#### MCP 服务器实现 (`smart_home_mcp_server.py`)

```python
import asyncio
import json
import logging
from typing import Any, Dict, List, Optional
import paho.mqtt.client as mqtt
import yaml
from mcp.server.models import InitializationOptions
import mcp.types as types
from mcp.server import NotificationOptions, Server
import mcp.server.stdio

logger = logging.getLogger(__name__)

class SmartHomeMCPServer:
    def __init__(self, config_path: str = "smart_home_config.yaml"):
        self.config = self.load_config(config_path)
        self.server = Server("smart-home-mcp")
        self.mqtt_client = None
        self.setup_mcp_handlers()

    def load_config(self, config_path: str) -> dict:
        """加载配置文件"""
        with open(config_path, 'r', encoding='utf-8') as f:
            return yaml.safe_load(f)

    def setup_mcp_handlers(self):
        """设置MCP处理器"""

        @self.server.list_tools()
        async def handle_list_tools() -> List[types.Tool]:
            """列出可用工具"""
            tools = []
            for tool_name, tool_config in self.config['tools'].items():
                tools.append(
                    types.Tool(
                        name=tool_config['name'],
                        description=tool_config['description'],
                        inputSchema={
                            "type": "object",
                            "properties": {
                                param["name"]: {
                                    "type": param["type"],
                                    "description": param["description"],
                                    **({"enum": param["enum"]} if "enum" in param else {})
                                }
                                for param in tool_config['parameters']
                            },
                            "required": [
                                param["name"]
                                for param in tool_config['parameters']
                                if param.get("required", False)
                            ]
                        }
                    )
                )
            return tools

        @self.server.call_tool()
        async def handle_call_tool(name: str, arguments: Dict[str, Any] | None) -> List[types.TextContent]:
            """处理工具调用"""
            try:
                if name not in self.config['tools']:
                    return [types.TextContent(
                        type="text",
                        text=f"错误：未找到工具 {name}"
                    )]

                tool_config = self.config['tools'][name]

                # 验证参数
                if arguments is None:
                    arguments = {}

                # 构建MQTT消息
                mqtt_message = self.build_mqtt_message(name, arguments)
                topic = self.build_topic(tool_config['mqtt_topic'], arguments)

                # 发送MQTT消息并等待响应
                response = await self.send_mqtt_command(topic, mqtt_message, tool_config.get('response_topic'))

                return [types.TextContent(
                    type="text",
                    text=response or f"命令已发送: {mqtt_message}"
                )]

            except Exception as e:
                logger.error(f"工具调用错误: {e}")
                return [types.TextContent(
                    type="text",
                    text=f"错误: {str(e)}"
                )]

    def build_mqtt_message(self, tool_name: str, arguments: dict) -> str:
        """构建MQTT消息"""
        if tool_name == "light_control":
            action = arguments.get("action")
            brightness = arguments.get("brightness")
            if action in ["on", "off", "toggle"]:
                return json.dumps({
                    "action": action,
                    "brightness": brightness
                })
        elif tool_name == "ac_control":
            return json.dumps({
                "action": arguments.get("action"),
                "temperature": arguments.get("temperature"),
                "mode": arguments.get("mode")
            })
        elif tool_name == "curtain_control":
            return json.dumps({
                "action": arguments.get("action"),
                "position": arguments.get("position")
            })
        elif tool_name == "get_device_status":
            return json.dumps({
                "action": "get_status",
                "room": arguments.get("room")
            })

        return json.dumps(arguments)

    def build_topic(self, topic_template: str, arguments: dict) -> str:
        """构建MQTT主题"""
        return topic_template.format(**arguments)

    async def send_mqtt_command(self, topic: str, message: str, response_topic: str = None) -> Optional[str]:
        """发送MQTT命令并等待响应"""
        # 这里实现MQTT发送逻辑，类似mcp2mqtt项目中的实现
        # 为简化，这里返回模拟响应
        logger.info(f"发送MQTT消息到 {topic}: {message}")
        return f"设备响应: 命令已执行"

    async def run(self):
        """运行MCP服务器"""
        async with mcp.server.stdio.stdio_server() as (read_stream, write_stream):
            await self.server.run(
                read_stream,
                write_stream,
                InitializationOptions(
                    server_name="smart-home-mcp",
                    server_version="1.0.0",
                    capabilities=self.server.get_capabilities(
                        notification_options=NotificationOptions(),
                        experimental_capabilities={},
                    ),
                ),
            )

async def main():
    server = SmartHomeMCPServer()
    await server.run()

if __name__ == "__main__":
    asyncio.run(main())
```

### 2. 手环应用优化 (Vela JS)

手环应用不再需要复杂的自然语言处理，而是作为 MQTT 客户端接收设备状态更新。

#### 简化的设备状态管理 (`src/common/smart-home-client.js`)

```javascript
/**
 * 智能家居客户端 - 基于MQTT的简化实现
 */
class SmartHomeClient {
  constructor() {
    this.devices = new Map();
    this.mqttClient = null;
    this.connectionStatus = "disconnected";
    this.eventCallbacks = new Map();
  }

  async initialize() {
    // 连接到MQTT代理
    await this.connectToMQTT();
    // 订阅设备状态主题
    this.subscribeToDeviceStatus();
  }

  async connectToMQTT() {
    // 由于Vela JS环境限制，使用HTTP轮询替代直接MQTT连接
    this.connectionStatus = "connected";
    this.startStatusPolling();
  }

  subscribeToDeviceStatus() {
    // 订阅所有设备状态更新
    const statusTopics = [
      "smart_home/+/light/status",
      "smart_home/+/ac/status",
      "smart_home/+/curtain/status",
    ];

    // 在实际实现中，这里会订阅MQTT主题
    console.log("Subscribed to device status topics");
  }

  startStatusPolling() {
    // 定期轮询设备状态
    setInterval(async () => {
      try {
        const response = await this.httpRequest("GET", "/api/devices/status");
        this.updateDeviceStates(response);
      } catch (error) {
        console.error("Status polling error:", error);
      }
    }, 2000);
  }

  updateDeviceStates(deviceStates) {
    for (const [deviceId, state] of Object.entries(deviceStates)) {
      const oldState = this.devices.get(deviceId);
      this.devices.set(deviceId, state);

      // 触发状态变化事件
      if (JSON.stringify(oldState) !== JSON.stringify(state)) {
        this.notifyStatusChange(deviceId, state);
      }
    }
  }

  notifyStatusChange(deviceId, state) {
    const callbacks = this.eventCallbacks.get("statusChange") || [];
    callbacks.forEach((callback) => callback(deviceId, state));
  }

  // 智能控制模式切换 - 支持局域网直连和远程中转
  async controlDevice(deviceType, room, action, parameters = {}) {
    try {
      // 检测网络环境并选择控制模式
      const controlMode = await this.detectControlMode();
      let response;

      if (controlMode === "local_mqtt") {
        // 局域网直连MQTT控制
        response = await this.controlDeviceViaMQTT(
          deviceType,
          room,
          action,
          parameters
        );
      } else {
        // 远程中转HTTP API控制
        response = await this.controlDeviceViaHTTP(
          deviceType,
          room,
          action,
          parameters
        );
      }

      return response;
    } catch (error) {
      console.error("Device control error:", error);
      // 尝试备用控制模式
      try {
        const backupResponse = await this.tryBackupControlMode(
          deviceType,
          room,
          action,
          parameters
        );
        return backupResponse;
      } catch (backupError) {
        throw error;
      }
    }
  }

  // 网络环境检测
  async detectControlMode() {
    try {
      // 检测是否在局域网环境
      const isLocalNetwork = await this.checkLocalNetwork();

      if (isLocalNetwork) {
        // 尝试连接本地MQTT代理
        const mqttAvailable = await this.checkMQTTBrokerAvailability();
        if (mqttAvailable) {
          return "local_mqtt";
        }
      }

      // 默认使用远程HTTP API
      return "remote_http";
    } catch (error) {
      console.error("Network detection error:", error);
      return "remote_http";
    }
  }

  // 局域网直连MQTT控制
  async controlDeviceViaMQTT(deviceType, room, action, parameters = {}) {
    try {
      // 构建MQTT消息
      const mqttMessage = {
        action: action,
        ...parameters,
        timestamp: Date.now(),
        source: "wearable_app",
      };

      // 构建MQTT主题
      const topic = `smart_home/${room}/${deviceType}/control`;

      // 发送MQTT消息（通过HTTP API转发到本地MQTT代理）
      const success = await this.publishMQTTMessage(
        topic,
        JSON.stringify(mqttMessage)
      );

      if (success) {
        return { success: true, mode: "local_mqtt" };
      } else {
        throw new Error("MQTT message publish failed");
      }
    } catch (error) {
      console.error("MQTT control error:", error);
      throw error;
    }
  }

  // 远程中转HTTP API控制
  async controlDeviceViaHTTP(deviceType, room, action, parameters = {}) {
    try {
      const response = await this.httpRequest("POST", "/api/mcp/control", {
        tool: `${deviceType}_control`,
        arguments: {
          room,
          action,
          ...parameters,
        },
      });

      return { success: true, mode: "remote_http", response: response };
    } catch (error) {
      console.error("HTTP control error:", error);
      throw error;
    }
  }

  // 备用控制模式尝试
  async tryBackupControlMode(deviceType, room, action, parameters = {}) {
    const currentMode = await this.detectControlMode();

    if (currentMode === "local_mqtt") {
      return await this.controlDeviceViaHTTP(
        deviceType,
        room,
        action,
        parameters
      );
    } else {
      return await this.controlDeviceViaMQTT(
        deviceType,
        room,
        action,
        parameters
      );
    }
  }

  // 检测局域网环境
  async checkLocalNetwork() {
    try {
      // 检测本地MQTT代理是否可达
      const response = await this.httpRequest(
        "GET",
        "/api/mqtt/ping",
        null,
        2000
      );
      return response && response.success;
    } catch (error) {
      return false;
    }
  }

  // 检测MQTT代理可用性
  async checkMQTTBrokerAvailability() {
    try {
      const response = await this.httpRequest(
        "POST",
        "/api/mqtt/test",
        {
          action: "test_connection",
        },
        3000
      );

      return response && response.connected;
    } catch (error) {
      return false;
    }
  }

  // MQTT消息发布（通过HTTP API转发）
  async publishMQTTMessage(topic, payload) {
    try {
      const response = await this.httpRequest("POST", "/api/mqtt/publish", {
        topic: topic,
        payload: payload,
        qos: 1,
      });

      return response.success;
    } catch (error) {
      console.error("MQTT publish error:", error);
      return false;
    }
  }

  async httpRequest(method, url, data = null) {
    // HTTP请求实现（适配Vela JS环境）
    // 实际实现需要根据Vela JS的网络API进行调整
    return new Promise((resolve, reject) => {
      // 模拟HTTP请求
      setTimeout(() => {
        resolve({ success: true, data: data });
      }, 100);
    });
  }
}

export default SmartHomeClient;
```

### 3. STM32 模拟器优化

STM32 模拟器作为 MQTT 设备，响应控制命令并发布状态更新。

#### MQTT 设备模拟器 (`src/services/DeviceSimulator.ts`)

```typescript
interface DeviceState {
  id: string;
  room: string;
  type: "light" | "ac" | "curtain";
  status: string;
  parameters: Record<string, any>;
  lastUpdate: number;
}

class DeviceSimulator {
  private mqttClient: mqtt.MqttClient | null = null;
  private devices: Map<string, DeviceState> = new Map();

  constructor() {
    this.initializeDevices();
  }

  private initializeDevices() {
    // 初始化模拟设备
    const devices = [
      {
        id: "light_001",
        room: "living_room",
        type: "light" as const,
        status: "off",
        parameters: { brightness: 50 },
      },
      {
        id: "ac_001",
        room: "living_room",
        type: "ac" as const,
        status: "off",
        parameters: { temperature: 24, mode: "cool" },
      },
      {
        id: "curtain_001",
        room: "living_room",
        type: "curtain" as const,
        status: "closed",
        parameters: { position: 0 },
      },
    ];

    devices.forEach((device) => {
      this.devices.set(device.id, {
        ...device,
        lastUpdate: Date.now(),
      });
    });
  }

  async connect(): Promise<boolean> {
    try {
      this.mqttClient = mqtt.connect("ws://localhost:1883", {
        clientId: `stm32_simulator_${Date.now()}`,
        clean: true,
        keepalive: 60,
      });

      this.mqttClient.on("connect", () => {
        console.log("STM32 Simulator connected to MQTT broker");
        this.subscribeToControlTopics();
        this.publishInitialStatus();
      });

      this.mqttClient.on("message", (topic, payload) => {
        this.handleControlMessage(topic, payload.toString());
      });

      return true;
    } catch (error) {
      console.error("MQTT connection failed:", error);
      return false;
    }
  }

  private subscribeToControlTopics() {
    const controlTopics = [
      "smart_home/+/light/control",
      "smart_home/+/ac/control",
      "smart_home/+/curtain/control",
      "smart_home/system/status_request",
    ];

    controlTopics.forEach((topic) => {
      this.mqttClient?.subscribe(topic, { qos: 1 });
    });
  }

  private handleControlMessage(topic: string, payload: string) {
    try {
      const topicParts = topic.split("/");
      const room = topicParts[1];
      const deviceType = topicParts[2];
      const command = JSON.parse(payload);

      // 查找对应设备
      const device = Array.from(this.devices.values()).find(
        (d) => d.room === room && d.type === deviceType
      );

      if (device) {
        this.executeDeviceControl(device, command);
      }
    } catch (error) {
      console.error("Error handling control message:", error);
    }
  }

  private executeDeviceControl(device: DeviceState, command: any) {
    const { action } = command;

    switch (device.type) {
      case "light":
        this.controlLight(device, action, command.brightness);
        break;
      case "ac":
        this.controlAC(device, action, command.temperature, command.mode);
        break;
      case "curtain":
        this.controlCurtain(device, action, command.position);
        break;
    }

    device.lastUpdate = Date.now();
    this.publishDeviceStatus(device);
  }

  private controlLight(
    device: DeviceState,
    action: string,
    brightness?: number
  ) {
    switch (action) {
      case "on":
        device.status = "on";
        break;
      case "off":
        device.status = "off";
        break;
      case "toggle":
        device.status = device.status === "on" ? "off" : "on";
        break;
    }

    if (brightness !== undefined) {
      device.parameters.brightness = Math.max(0, Math.min(100, brightness));
    }
  }

  private controlAC(
    device: DeviceState,
    action: string,
    temperature?: number,
    mode?: string
  ) {
    switch (action) {
      case "on":
        device.status = "on";
        break;
      case "off":
        device.status = "off";
        break;
      case "set_temp":
        if (temperature !== undefined) {
          device.parameters.temperature = Math.max(
            16,
            Math.min(30, temperature)
          );
        }
        break;
      case "set_mode":
        if (mode && ["cool", "heat", "auto", "fan"].includes(mode)) {
          device.parameters.mode = mode;
        }
        break;
    }
  }

  private controlCurtain(
    device: DeviceState,
    action: string,
    position?: number
  ) {
    switch (action) {
      case "open":
        device.status = "open";
        device.parameters.position = 100;
        break;
      case "close":
        device.status = "closed";
        device.parameters.position = 0;
        break;
      case "set_position":
        if (position !== undefined) {
          device.parameters.position = Math.max(0, Math.min(100, position));
          device.status = position > 50 ? "open" : "closed";
        }
        break;
    }
  }

  private publishDeviceStatus(device: DeviceState) {
    const topic = `smart_home/${device.room}/${device.type}/status`;
    const payload = JSON.stringify({
      device_id: device.id,
      status: device.status,
      parameters: device.parameters,
      timestamp: device.lastUpdate,
    });

    this.mqttClient?.publish(topic, payload, { qos: 1, retain: true });
  }

  private publishInitialStatus() {
    this.devices.forEach((device) => {
      this.publishDeviceStatus(device);
    });
  }
}

export default DeviceSimulator;
```

## 优化后的实施计划

基于 mcp2mqtt 架构，我们的实施计划可以大幅简化：

### 阶段 1: MCP-MQTT 桥接服务 (核心)

1. 配置智能家居设备定义
2. 实现 MCP 服务器
3. 集成 MQTT 客户端
4. 测试与 AI 大模型的集成

### 阶段 2: 设备模拟器

1. 实现 STM32 设备模拟器
2. MQTT 消息处理
3. 设备状态管理

### 阶段 3: 手环应用优化

1. 简化为 MQTT 状态监听器
2. 实现设备状态显示
3. 优化 Vela JS 界面

### 阶段 4: 集成测试

1. 端到端通信测试
2. AI 指令处理验证
3. 性能优化

## 总结

通过采用 mcp2mqtt 的架构模式，我们可以：

1. **消除复杂的 NLP 处理** - 直接利用 AI 大模型的自然语言理解能力
2. **简化系统架构** - 减少组件间的耦合度
3. **提高开发效率** - 配置驱动的开发方式
4. **增强扩展性** - 易于添加新设备和功能
5. **保证稳定性** - 基于成熟的 MCP 和 MQTT 协议

这种架构更加符合现代 AI 应用的发展趋势，能够更好地发挥大模型的能力，同时降低系统的复杂度和维护成本。
