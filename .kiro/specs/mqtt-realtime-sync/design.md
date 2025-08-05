# Design Document

## Overview

本设计文档描述了 MQTT 云平台和 STM32 模拟器之间实时通信和 WiFi 网络连接功能的技术实现方案。系统将通过 MQTT 协议实现双向通信，确保设备状态在两个系统间保持实时同步，并支持连接到真实的 WiFi 网络进行通信。

## Architecture

### 系统架构图

```
┌─────────────────────┐    WiFi Network    ┌─────────────────────┐
│   MQTT云平台        │                    │   STM32模拟器       │
│  (localhost:5001)   │◄──────────────────►│  (localhost:5174)   │
│                     │                    │                     │
│ ┌─────────────────┐ │                    │ ┌─────────────────┐ │
│ │ WiFi Manager    │ │                    │ │ WiFi Manager    │ │
│ │ - 网络扫描      │ │                    │ │ - 网络扫描      │ │
│ │ - 连接管理      │ │                    │ │ - 连接管理      │ │
│ └─────────────────┘ │                    │ └─────────────────┘ │
│                     │                    │                     │
│ ┌─────────────────┐ │    MQTT Protocol   │ ┌─────────────────┐ │
│ │ MQTT Client     │ │◄──────────────────►│ │ MQTT Client     │ │
│ │ - 消息发布      │ │                    │ │ - 消息发布      │ │
│ │ - 消息订阅      │ │                    │ │ - 消息订阅      │ │
│ │ - 状态同步      │ │                    │ │ - 状态同步      │ │
│ └─────────────────┘ │                    │ └─────────────────┘ │
│                     │                    │                     │
│ ┌─────────────────┐ │                    │ ┌─────────────────┐ │
│ │ Device Manager  │ │                    │ │ Device Manager  │ │
│ │ - 设备状态管理  │ │                    │ │ - 设备状态管理  │ │
│ │ - 状态同步      │ │                    │ │ - 状态同步      │ │
│ └─────────────────┘ │                    │ └─────────────────┘ │
└─────────────────────┘                    └─────────────────────┘
                │                                      │
                ▼                                      ▼
        ┌─────────────────┐                  ┌─────────────────┐
        │ Web Frontend    │                  │ React Frontend  │
        │ - 设备控制界面  │                  │ - 设备控制界面  │
        │ - 状态显示      │                  │ - 状态显示      │
        │ - WiFi配置      │                  │ - WiFi配置      │
        └─────────────────┘                  └─────────────────┘
```

### 通信流程

1. **初始化阶段**：两个系统启动时扫描 WiFi 网络并连接到同一网络
2. **MQTT 连接**：建立 MQTT 客户端连接，订阅相关主题
3. **状态同步**：系统启动时同步所有设备的当前状态
4. **实时通信**：设备状态变化时通过 MQTT 实时同步
5. **故障恢复**：网络中断时自动重连和状态恢复

## Components and Interfaces

### 1. WiFi Manager Component

**功能**：管理 WiFi 网络连接和状态监控

**接口**：

```typescript
interface WiFiManager {
  scanNetworks(): Promise<WiFiNetwork[]>;
  connectToNetwork(ssid: string, password: string): Promise<boolean>;
  disconnectFromNetwork(): Promise<void>;
  getCurrentNetwork(): WiFiNetwork | null;
  getNetworkStatus(): NetworkStatus;
  onStatusChange(callback: (status: NetworkStatus) => void): void;
}

interface WiFiNetwork {
  ssid: string;
  signal: number;
  security: 'open' | 'wep' | 'wpa' | 'wpa2';
  frequency: number;
}

interface NetworkStatus {
  connected: boolean;
  ssid?: string;
  ipAddress?: string;
  gateway?: string;
  dns?: string[];
  signalStrength?: number;
}
```

**实现方案**：

- 云平台：使用 Node.js 的`wifi-control`或`node-wifi`库
- STM32 模拟器：使用 Web API 的网络检测功能模拟 WiFi 管理

### 2. MQTT Communication Component

**功能**：处理 MQTT 协议通信和消息路由

**接口**：

```typescript
interface MQTTCommunicator {
  connect(brokerUrl: string, options?: MQTTOptions): Promise<boolean>;
  disconnect(): Promise<void>;
  publish(topic: string, message: any): Promise<void>;
  subscribe(topic: string, callback: MessageCallback): void;
  unsubscribe(topic: string): void;
  getConnectionStatus(): ConnectionStatus;
  onConnectionChange(callback: (status: ConnectionStatus) => void): void;
}

interface MQTTOptions {
  clientId: string;
  username?: string;
  password?: string;
  keepalive?: number;
  clean?: boolean;
}

interface ConnectionStatus {
  connected: boolean;
  clientId: string;
  brokerUrl: string;
  lastSeen?: Date;
  reconnectAttempts: number;
}
```

**MQTT 主题设计**：

```
smart_home/
├── sync/
│   ├── device_state          # 设备状态同步
│   ├── system_status         # 系统状态同步
│   └── heartbeat            # 心跳消息
├── control/
│   ├── {room}/{device}/cmd   # 设备控制命令
│   └── system/cmd           # 系统控制命令
└── status/
    ├── {room}/{device}/state # 设备状态更新
    └── system/state         # 系统状态更新
```

### 3. Device State Manager

**功能**：管理设备状态和同步逻辑

**接口**：

```typescript
interface DeviceStateManager {
  getDeviceState(deviceId: string): DeviceState | null;
  updateDeviceState(deviceId: string, state: Partial<DeviceState>): void;
  getAllDevices(): DeviceState[];
  syncDeviceStates(): Promise<void>;
  onStateChange(callback: (deviceId: string, state: DeviceState) => void): void;
  resolveStateConflict(local: DeviceState, remote: DeviceState): DeviceState;
}

interface DeviceState {
  id: string;
  name: string;
  room: string;
  type: 'light' | 'ac' | 'curtain' | 'fan';
  status: 'on' | 'off' | 'open' | 'closed';
  parameters: Record<string, any>;
  lastUpdate: number;
  source: 'local' | 'remote';
  version: number;
}
```

**状态同步策略**：

- 使用时间戳和版本号解决冲突
- 最后更新优先原则
- 支持手动强制同步

### 4. Network Discovery Service

**功能**：自动发现网络中的 MQTT 代理和其他设备

**接口**：

```typescript
interface NetworkDiscovery {
  discoverMQTTBrokers(): Promise<MQTTBroker[]>;
  discoverDevices(): Promise<NetworkDevice[]>;
  startAutoDiscovery(): void;
  stopAutoDiscovery(): void;
  onDeviceFound(callback: (device: NetworkDevice) => void): void;
}

interface MQTTBroker {
  host: string;
  port: number;
  protocol: 'mqtt' | 'mqtts' | 'ws' | 'wss';
  available: boolean;
}

interface NetworkDevice {
  id: string;
  name: string;
  type: 'cloud_platform' | 'stm32_simulator';
  ipAddress: string;
  port: number;
  lastSeen: Date;
}
```

## Data Models

### Device State Model

```typescript
interface DeviceStateModel {
  // 基本信息
  id: string;
  name: string;
  room: string;
  type: DeviceType;

  // 状态信息
  status: DeviceStatus;
  parameters: DeviceParameters;

  // 同步信息
  lastUpdate: number;
  version: number;
  source: 'local' | 'remote';
  syncStatus: 'synced' | 'pending' | 'conflict';

  // 网络信息
  networkId?: string;
  mqttTopic?: string;
}

type DeviceType = 'light' | 'ac' | 'curtain' | 'fan';
type DeviceStatus = 'on' | 'off' | 'open' | 'closed';

interface DeviceParameters {
  // 灯光参数
  brightness?: number;
  color?: string;
  colorTemp?: number;

  // 空调参数
  temperature?: number;
  targetTemp?: number;
  mode?: 'cool' | 'heat' | 'auto' | 'fan';
  fanSpeed?: 'low' | 'medium' | 'high' | 'auto';

  // 窗帘参数
  position?: number;
  speed?: 'slow' | 'normal' | 'fast';

  // 风扇参数
  speed?: number;
  direction?: 'forward' | 'reverse';
  timer?: number;
}
```

### Network Configuration Model

```typescript
interface NetworkConfig {
  wifi: {
    enabled: boolean;
    currentNetwork?: {
      ssid: string;
      password: string;
      autoConnect: boolean;
    };
    savedNetworks: SavedNetwork[];
    scanInterval: number;
  };

  mqtt: {
    enabled: boolean;
    brokerUrl: string;
    port: number;
    protocol: 'mqtt' | 'mqtts' | 'ws' | 'wss';
    clientId: string;
    username?: string;
    password?: string;
    keepalive: number;
    autoReconnect: boolean;
    reconnectInterval: number;
  };

  sync: {
    enabled: boolean;
    syncInterval: number;
    conflictResolution: 'timestamp' | 'manual' | 'local_priority';
    maxRetries: number;
  };
}

interface SavedNetwork {
  ssid: string;
  password: string;
  priority: number;
  lastConnected: Date;
  autoConnect: boolean;
}
```

## Error Handling

### 错误类型定义

```typescript
enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  MQTT_ERROR = 'MQTT_ERROR',
  WIFI_ERROR = 'WIFI_ERROR',
  SYNC_ERROR = 'SYNC_ERROR',
  DEVICE_ERROR = 'DEVICE_ERROR',
}

interface SystemError {
  type: ErrorType;
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
  recoverable: boolean;
  suggestedAction?: string;
}
```

### 错误处理策略

1. **网络错误**：

   - 自动重连机制
   - 指数退避算法
   - 用户通知和手动重试选项

2. **MQTT 通信错误**：

   - 消息队列缓存
   - 离线模式支持
   - 连接恢复后批量同步

3. **设备状态冲突**：

   - 时间戳比较
   - 用户确认机制
   - 冲突日志记录

4. **WiFi 连接错误**：
   - 密码验证
   - 信号强度检查
   - 备用网络切换

## Testing Strategy

### 单元测试

1. **WiFi Manager 测试**：

   - 网络扫描功能
   - 连接/断开功能
   - 状态监控功能

2. **MQTT 通信测试**：

   - 连接建立和断开
   - 消息发布和订阅
   - 重连机制

3. **设备状态管理测试**：
   - 状态更新和同步
   - 冲突解决机制
   - 数据持久化

### 集成测试

1. **端到端通信测试**：

   - 云平台到 STM32 模拟器通信
   - 设备状态双向同步
   - 网络中断恢复测试

2. **多设备同步测试**：

   - 多个设备同时控制
   - 状态一致性验证
   - 性能压力测试

3. **网络环境测试**：
   - 不同 WiFi 网络环境
   - 网络质量变化适应
   - 移动网络切换

### 用户验收测试

1. **功能验收**：

   - 设备控制响应时间
   - 状态显示一致性
   - WiFi 连接稳定性

2. **用户体验测试**：
   - 界面操作流畅性
   - 错误提示清晰度
   - 恢复操作便利性

## Implementation Phases

### Phase 1: 基础通信框架

- WiFi 管理组件实现
- MQTT 通信组件实现
- 基础设备状态管理

### Phase 2: 状态同步机制

- 设备状态双向同步
- 冲突解决机制
- 实时状态显示

### Phase 3: 网络管理增强

- 自动网络发现
- 连接质量监控
- 智能重连机制

### Phase 4: 用户界面优化

- WiFi 配置界面
- 通信状态监控
- 错误处理和用户反馈

### Phase 5: 测试和优化

- 性能优化
- 稳定性测试
- 用户体验改进
