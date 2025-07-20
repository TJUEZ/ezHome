# 多模态智能家居控制系统 v2.0

一个支持语音、手势、动作等多种交互方式的智能家居控制系统，采用分布式架构设计。

## 🏗️ 系统架构

系统由三个主要模块组成：

### 1. 可穿戴设备应用 (wearable-app/)

- **功能**: 用户界面层，运行在智能手环/手表上
- **技术栈**: 小米 Vela JS 框架、TypeScript、Canvas API
- **主要职责**: 多模态输入处理、设备控制界面、健康监测

### 2. 云端管理平台 (cloud-platform/)

- **功能**: 服务器层，提供设备管理和数据处理
- **技术栈**: Python Flask、MQTT、WebSocket、SQLite
- **主要职责**: 设备注册管理、命令路由处理、多模态输入融合

### 3. STM32 硬件模拟器 (stm32-simulator/)

- **功能**: 硬件层，模拟智能家居设备
- **技术栈**: Python + Web 界面、ESP32 固件、MQTT
- **主要职责**: 设备行为模拟、硬件状态可视化、MQTT 通信

## 🚀 快速开始

### 环境要求

- Python 3.8+
- Node.js 16+
- MQTT Broker (默认使用 broker.emqx.io)

### 启动所有服务

```bash
# Windows
scripts\start-all.bat

# 或手动启动各个服务
cd cloud-platform && python src/main.py
cd stm32-simulator && python src/main.py
cd wearable-app && npm run dev
```

### 访问地址

- 云端平台 API: http://localhost:5000
- STM32 模拟器: http://localhost:8080
- 可穿戴应用: http://localhost:3000

## 📁 项目结构

```
smart-home-multimodal-control/
├── core/                           # 核心接口和协议定义
│   ├── interfaces/                 # 统一接口定义
│   │   ├── device.ts              # 设备控制接口
│   │   ├── communication.ts       # 通信协议接口
│   │   ├── multimodal.ts         # 多模态输入接口
│   │   └── health.ts             # 健康监测接口
│   └── protocols/                 # 通信协议规范
│       └── mqtt-protocol.ts      # MQTT协议规范
├── wearable-app/                  # 可穿戴设备应用
│   ├── src/
│   │   ├── components/           # UI组件
│   │   ├── services/             # 业务服务
│   │   └── types/                # 类型定义
│   └── vela-js/                  # 小米Vela JS框架
├── cloud-platform/               # 云端管理平台
│   ├── src/
│   │   ├── services/             # 业务服务
│   │   │   ├── device-manager.py # 设备管理服务
│   │   │   └── mqtt-service.py   # MQTT通信服务
│   │   └── main.py               # 主应用入口
│   └── tests/                    # 测试文件
├── stm32-simulator/              # STM32硬件模拟器
│   ├── src/
│   │   ├── devices/              # 设备模拟器
│   │   │   ├── light_simulator.py # 灯光模拟器
│   │   │   └── ac_simulator.py    # 空调模拟器
│   │   ├── protocols/            # 通信协议
│   │   │   └── mqtt_client.py    # MQTT客户端
│   │   └── main.py               # 模拟器主程序
│   └── firmware/                 # STM32固件代码
├── shared/                       # 共享代码和资源
├── config/                       # 配置文件
│   └── development.json          # 开发环境配置
└── scripts/                      # 构建和部署脚本
    └── start-all.bat             # 启动脚本
```

## 🔧 核心功能

### 多模态输入支持

- **语音控制**: 支持自然语言命令，响应时间 ≤500ms
- **手势识别**: 打响指手势检测，准确率 ≥90%
- **动作识别**: 头部点头/摇头动作检测
- **优先级管理**: 语音 > 手势 > 动作

### 设备控制

- **统一接口**: 标准化的设备控制 API
- **多协议支持**: MQTT、WebSocket、蓝牙 LE
- **实时状态同步**: 设备状态实时更新
- **故障恢复**: 自动重连和错误处理

### 健康监测

- **久坐提醒**: 超过 60 分钟自动提醒
- **洗手提醒**: 智能洗手时间提醒
- **触觉反馈**: 震动和弹窗提醒
- **数据分析**: 健康数据收集和分析

## 🌐 通信协议

### MQTT 主题结构

```
smart_home/
├── {room_id}/{device_id}/command    # 设备控制命令
├── {room_id}/{device_id}/status     # 设备状态上报
├── system/status                    # 系统状态
├── user/{user_id}/command          # 用户命令
└── health/{user_id}/data           # 健康数据
```

### API 端点

```
GET  /api/devices              # 获取所有设备
POST /api/control              # 控制设备
GET  /api/devices/{id}         # 获取单个设备
GET  /api/rooms                # 获取房间信息
GET  /api/status               # 系统状态
GET  /api/health               # 健康检查
```

## 🔄 开发流程

### 当前进度

- [x] **Task 1**: 设置项目基础架构和核心接口 ✅
- [ ] **Task 2**: 开发 STM32 家电模拟器（优先级最高）
- [ ] **Task 3**: 升级云端服务器（控制面板）
- [ ] **Task 4**: 开发手环应用（支持手机、电脑运行）
- [ ] **Task 5**: 实现语音控制系统
- [ ] **Task 6**: 实现手势控制系统
- [ ] **Task 7**: 实现用户自定义功能

### 下一步计划

1. 完善 STM32 模拟器的可视化界面
2. 实现设备的动态添加和配置
3. 开发多模态输入处理系统
4. 集成健康监测功能

## 🛠️ 开发指南

### 添加新设备类型

1. 在 `core/interfaces/device.ts` 中添加设备类型枚举
2. 在 `stm32-simulator/src/devices/` 中创建设备模拟器
3. 在 `cloud-platform/src/services/device-manager.py` 中添加设备处理逻辑
4. 更新 MQTT 主题和消息格式

### 扩展多模态输入

1. 在 `core/interfaces/multimodal.ts` 中定义新的输入类型
2. 在 `wearable-app/src/services/` 中实现识别引擎
3. 在云端平台中添加输入融合逻辑

### 配置管理

- 开发环境配置: `config/development.json`
- 生产环境配置: `config/production.json`
- 模块特定配置: 各模块的 `config/` 目录

## 📊 性能指标

- **语音识别响应时间**: ≤500ms
- **手势识别准确率**: ≥90%
- **设备控制成功率**: ≥95%
- **MQTT 消息延迟**: <200ms
- **系统可用性**: ≥99%

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 联系方式

- 项目维护者: Smart Home Team
- 邮箱: team@smarthome.com
- 项目链接: https://github.com/smarthome/multimodal-control

---

**注意**: 这是一个开发中的项目，部分功能可能还在完善中。欢迎提交 Issue 和 Pull Request！
