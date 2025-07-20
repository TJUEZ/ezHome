# 多模态智能家居控制系统 - 项目结构规范

## 项目整体架构

```
smart-home-multimodal-control/
├── core/                           # 核心接口和协议定义
│   ├── interfaces/                 # 统一接口定义
│   │   ├── device.ts              # 设备控制接口
│   │   ├── communication.ts       # 通信协议接口
│   │   ├── multimodal.ts         # 多模态输入接口
│   │   └── health.ts             # 健康监测接口
│   ├── protocols/                 # 通信协议规范
│   │   ├── mqtt-protocol.ts      # MQTT协议规范
│   │   ├── websocket-protocol.ts # WebSocket协议规范
│   │   └── bluetooth-protocol.ts # 蓝牙协议规范
│   └── types/                     # 通用类型定义
│       ├── common.ts             # 通用类型
│       ├── events.ts             # 事件类型
│       └── errors.ts             # 错误类型
├── wearable-app/                  # 可穿戴设备应用（用户界面层）
│   ├── src/
│   │   ├── components/           # UI组件
│   │   ├── services/             # 业务服务
│   │   ├── utils/                # 工具函数
│   │   ├── types/                # 应用特定类型
│   │   ├── config/               # 配置文件
│   │   └── assets/               # 静态资源
│   ├── vela-js/                  # 小米Vela JS框架相关
│   ├── package.json
│   └── README.md
├── cloud-platform/               # 云端管理平台（服务器层）
│   ├── src/
│   │   ├── controllers/          # 控制器
│   │   ├── services/             # 业务服务
│   │   ├── models/               # 数据模型
│   │   ├── middleware/           # 中间件
│   │   ├── routes/               # 路由定义
│   │   ├── utils/                # 工具函数
│   │   ├── config/               # 配置文件
│   │   └── types/                # 服务器特定类型
│   ├── tests/                    # 测试文件
│   ├── package.json
│   ├── requirements.txt          # Python依赖
│   └── README.md
├── stm32-simulator/              # STM32硬件模拟器（硬件层）
│   ├── src/
│   │   ├── devices/              # 设备模拟器
│   │   ├── protocols/            # 通信协议实现
│   │   ├── ui/                   # 可视化界面
│   │   ├── utils/                # 工具函数
│   │   ├── config/               # 配置文件
│   │   └── types/                # 模拟器特定类型
│   ├── firmware/                 # STM32固件代码
│   │   ├── main.c
│   │   ├── device_control.c/h
│   │   ├── mqtt_client.c/h
│   │   ├── wifi_config.c/h
│   │   └── sensors.c/h
│   ├── web-interface/            # Web可视化界面
│   ├── tests/                    # 测试文件
│   ├── package.json
│   └── README.md
├── shared/                       # 共享代码和资源
│   ├── utils/                    # 通用工具函数
│   ├── constants/                # 常量定义
│   ├── validators/               # 数据验证器
│   └── helpers/                  # 辅助函数
├── docs/                         # 文档
│   ├── api/                      # API文档
│   ├── architecture/             # 架构文档
│   ├── deployment/               # 部署文档
│   └── user-guide/               # 用户指南
├── scripts/                      # 构建和部署脚本
│   ├── build.sh                  # 构建脚本
│   ├── deploy.sh                 # 部署脚本
│   ├── start-all.sh              # 启动所有服务
│   └── stop-all.sh               # 停止所有服务
├── config/                       # 全局配置
│   ├── development.json          # 开发环境配置
│   ├── production.json           # 生产环境配置
│   └── test.json                 # 测试环境配置
├── docker/                       # Docker配置
│   ├── docker-compose.yml
│   ├── Dockerfile.cloud
│   ├── Dockerfile.simulator
│   └── Dockerfile.wearable
├── .gitignore
├── package.json                  # 根项目配置
├── README.md                     # 项目说明
└── LICENSE
```

## 三大核心模块说明

### 1. wearable-app/ - 可穿戴设备应用

- **功能**: 用户界面层，运行在智能手环/手表上
- **技术栈**: 小米 Vela JS 框架、TypeScript、Canvas API
- **主要职责**:
  - 多模态输入处理（语音、手势、动作）
  - 设备控制界面
  - 健康监测和提醒
  - 用户交互反馈

### 2. cloud-platform/ - 云端管理平台

- **功能**: 服务器层，提供设备管理和数据处理
- **技术栈**: Python Flask、MQTT、WebSocket、SQLite/PostgreSQL
- **主要职责**:
  - 设备注册和管理
  - 命令路由和处理
  - 数据存储和分析
  - 多模态输入融合
  - 健康数据处理

### 3. stm32-simulator/ - STM32 硬件模拟器

- **功能**: 硬件层，模拟智能家居设备
- **技术栈**: Python + Web 界面、ESP32 固件、MQTT
- **主要职责**:
  - 设备行为模拟
  - 硬件状态可视化
  - MQTT 通信实现
  - 真实硬件代码执行

## 模块间通信方式

### 通信协议优先级

1. **MQTT** - 主要通信协议，用于设备控制和状态同步
2. **WebSocket** - 实时数据推送和用户界面更新
3. **Bluetooth LE** - 可穿戴设备直接控制
4. **WiFi Direct** - 本地网络通信备用方案

### 数据流向

```
用户输入 → wearable-app → cloud-platform → stm32-simulator
         ↑                      ↓                    ↓
    反馈显示 ←              状态同步 ←          设备响应
```

## 开发和部署策略

### 开发阶段

1. **Phase 1**: 核心接口定义和 MQTT 协议规范
2. **Phase 2**: STM32 模拟器开发（优先级最高）
3. **Phase 3**: 云端平台扩展和优化
4. **Phase 4**: 可穿戴应用开发和集成
5. **Phase 5**: 系统集成测试和优化

### 部署方式

- **开发环境**: 本地运行所有三个模块
- **测试环境**: Docker 容器化部署
- **生产环境**: 云端部署 + 边缘设备

## 配置管理

### 统一配置格式

```json
{
  "mqtt": {
    "broker": "broker.emqx.io",
    "port": 1883,
    "topics": {
      "device_command": "smart_home/{room_id}/{device_id}/command",
      "device_status": "smart_home/{room_id}/{device_id}/status"
    }
  },
  "websocket": {
    "port": 8766,
    "host": "localhost"
  },
  "devices": {
    "discovery_timeout": 30000,
    "command_timeout": 5000,
    "retry_attempts": 3
  }
}
```

## 代码规范

### 命名约定

- **文件名**: kebab-case (device-controller.ts)
- **类名**: PascalCase (DeviceController)
- **函数名**: camelCase (executeCommand)
- **常量**: UPPER_SNAKE_CASE (MQTT_TIMEOUT)

### 导入规范

```typescript
// 核心接口导入
import { IDeviceController, DeviceCommand } from "@core/interfaces/device";
import { MQTTProtocol } from "@core/protocols/mqtt-protocol";

// 模块内导入
import { DeviceService } from "./services/device-service";
import { Logger } from "./utils/logger";
```

### 错误处理

- 统一错误类型定义
- 结构化错误信息
- 错误日志记录
- 用户友好的错误提示
