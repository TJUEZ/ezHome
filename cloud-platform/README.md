# 智能家居MQTT云平台

专注于STM32硬件与可穿戴设备通信的MQTT中介服务平台。

## 🎯 核心功能

- **MQTT通信中介**: 作为STM32硬件和可穿戴设备之间的通信桥梁
- **实时状态监控**: 监控设备连接状态和通信状态
- **WebSocket支持**: 提供实时的Web界面更新
- **消息路由**: 智能路由MQTT消息到正确的设备
- **连接管理**: 自动检测和管理设备连接状态
- **日志记录**: 详细的通信日志和错误追踪

## 🏗️ 系统架构

```
┌─────────────────┐    MQTT     ┌─────────────────┐    MQTT     ┌─────────────────┐
│   可穿戴设备    │ ◄─────────► │   MQTT云平台    │ ◄─────────► │   STM32硬件     │
│   (手环等)      │             │   (通信中介)    │             │   (模拟器)      │
└─────────────────┘             └─────────────────┘             └─────────────────┘
                                         │
                                         │ WebSocket
                                         ▼
                                ┌─────────────────┐
                                │   Web管理界面   │
                                │  (实时监控)     │
                                └─────────────────┘
```

## 📋 系统要求

- Python 3.7+
- 网络连接
- 可选: MQTT代理 (如Mosquitto)

## 🚀 快速启动

### 方法1: 使用启动脚本 (推荐)

```bash
# 进入云平台目录
cd cloud-platform

# 运行启动脚本
python start.py
```

启动脚本会自动:
- 检查和安装Python依赖
- 检查MQTT代理可用性
- 启动云平台服务

### 方法2: 手动启动

```bash
# 1. 安装依赖
pip install -r requirements.txt

# 2. 启动云平台
python app.py
```

## 🌐 访问界面

启动成功后，访问: **http://localhost:5001**

### 界面功能

- **连接状态面板**: 显示MQTT代理、STM32硬件、可穿戴设备的连接状态
- **设备控制**: 测试设备连接和发送控制命令
- **通信日志**: 实时显示所有设备间的通信记录
- **系统监控**: CPU、内存使用率等系统信息

## 📡 MQTT主题结构

### STM32硬件通信
- `smart_home/stm32/status` - STM32状态上报
- `smart_home/stm32/control` - STM32控制命令

### 可穿戴设备通信
- `smart_home/wearable/status` - 可穿戴设备状态上报
- `smart_home/wearable/control` - 可穿戴设备控制命令

### 系统通信
- `smart_home/system/status` - 系统状态信息

## 🔧 API接口

### 获取系统状态
```http
GET /api/status
```

### 获取通信日志
```http
GET /api/logs?limit=50
```

### 测试STM32连接
```http
POST /api/test/stm32
```

### 测试可穿戴设备连接
```http
POST /api/test/wearable
```

### 发布MQTT消息
```http
POST /api/publish
Content-Type: application/json

{
  "topic": "smart_home/stm32/control",
  "message": {
    "command": "turn_on_light",
    "room": "living_room"
  }
}
```

### 健康检查
```http
GET /health
```

## 🔌 设备集成

### STM32硬件集成

1. **连接到MQTT代理**: `localhost:1883`
2. **订阅控制主题**: `smart_home/stm32/control`
3. **发布状态信息**: `smart_home/stm32/status`

示例消息格式:
```json
{
  "device_id": "stm32_001",
  "timestamp": "2024-01-01T12:00:00Z",
  "status": "online",
  "sensors": {
    "temperature": 25.5,
    "humidity": 60.2
  }
}
```

### 可穿戴设备集成

1. **连接到MQTT代理**: `localhost:1883`
2. **订阅控制主题**: `smart_home/wearable/control`
3. **发布状态信息**: `smart_home/wearable/status`

示例消息格式:
```json
{
  "device_id": "wearable_001",
  "timestamp": "2024-01-01T12:00:00Z",
  "status": "online",
  "user_data": {
    "heart_rate": 72,
    "steps": 8500,
    "activity": "walking"
  }
}
```

## 🐛 故障排除

### 常见问题

1. **MQTT连接失败**
   - 检查MQTT代理是否运行 (默认: localhost:1883)
   - 确认防火墙设置
   - 查看日志文件: `mqtt_platform.log`

2. **设备无法连接**
   - 确认设备使用正确的MQTT主题
   - 检查网络连接
   - 验证消息格式是否正确

3. **Web界面无法访问**
   - 确认服务运行在端口5001
   - 检查浏览器是否阻止WebSocket连接
   - 清除浏览器缓存

### 日志文件

- **应用日志**: `mqtt_platform.log`
- **控制台输出**: 实时显示在终端

### 调试模式

```bash
# 启用调试模式
export FLASK_DEBUG=1
python app.py
```

## 🔒 安全考虑

- 默认配置仅适用于开发环境
- 生产环境建议:
  - 使用MQTT认证
  - 启用TLS加密
  - 配置防火墙规则
  - 使用反向代理

## 📈 性能优化

- **消息队列**: 限制为1000条消息
- **日志队列**: 限制为500条日志
- **WebSocket**: 自动清理断开的连接
- **内存管理**: 定期清理过期数据

## 🤝 开发指南

### 添加新设备类型

1. 在`mqtt_config['topics']`中添加新主题
2. 在`on_mqtt_message`中添加消息处理逻辑
3. 更新Web界面显示新设备状态

### 扩展API

1. 在`app.py`中添加新的Flask路由
2. 实现相应的业务逻辑
3. 更新API文档

## 📄 许可证

本项目采用MIT许可证。

## 🆘 支持

如有问题或建议，请查看:
- 项目文档
- 日志文件
- 系统状态API

---

**注意**: 这是一个专门为智能家居系统设计的MQTT通信中介平台，专注于STM32硬件和可穿戴设备之间的可靠通信。