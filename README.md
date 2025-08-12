![TJU-logo](https://tc-new.z.wiki/autoupload/f/TUNUrDWa0tNyTqt5JGs_3rSCgAO8Ro0MpSu3HeWNEnSyl5f0KlZfm6UsKj-HyTuv/20250812/aIsy/1303X139/tju_tanklab.png)

# ezHome——基于多模态交互的多端智能家居控制软件

![ezHome](https://tc-new.z.wiki/autoupload/f/TUNUrDWa0tNyTqt5JGs_3rSCgAO8Ro0MpSu3HeWNEnSyl5f0KlZfm6UsKj-HyTuv/20250812/VgmA/1536X864/%E8%BD%AF%E4%BB%B6%E6%A6%82%E5%BF%B5%E5%9B%BE%E7%94%9F%E6%88%90_%281%29.png)

# ezHome 智能家居控制系统

## 📋 目录

- [项目简介](#项目简介)
  - [核心特性](#核心特性)
- [快速开始](#快速开始)
  - [环境要求](#环境要求)
  - [安装步骤](#安装步骤)
  - [项目结构](#项目结构)
- [系统架构](#系统架构)
  - [架构概览](#架构概览)
- [核心功能模块](#核心功能模块)
  - [STM32 硬件控制](#stm32-硬件控制)
  - [多模态智能控制](#多模态智能控制)
  - [通信协议](#通信协议)
- [使用指南](#使用指南)
  - [语音控制](#语音控制)
  - [手势控制](#手势控制)
  - [动作控制](#动作控制)
- [配置说明](#配置说明)
  - [OneNet 平台配置](#onenet-平台配置)
  - [微信小程序配置](#微信小程序配置)
  - [性能优化建议](#性能优化建议)
- [开发指南](#开发指南)
  - [添加新设备](#添加新设备)
  - [自定义识别模型](#自定义识别模型)
  - [调试工具](#调试工具)
- [常见问题](#常见问题)
  - [连接问题](#连接问题)
  - [识别问题](#识别问题)
  - [性能问题](#性能问题)
- [开源贡献](#开源贡献)
  - [我们的贡献](#我们的贡献)
  - [技术文档贡献](#技术文档贡献)
- [参考资料与开源项目](#参考资料与开源项目)
  - [官方文档与平台](#官方文档与平台)
  - [核心技术栈](#核心技术栈)
  - [加密与安全](#加密与安全)
  - [硬件开发](#硬件开发)
  - [设计理念参考](#设计理念参考)
  - [开发工具与测试](#开发工具与测试)
  - [项目特定参考](#项目特定参考)
  - [致谢](#致谢)
- [许可证](#许可证)
- [联系我们](#联系我们)

## 项目简介

ezHome 是一个创新的多模态智能家居控制系统，支持语音、手势和动作三种交互方式。系统采用跨端架构设计，支持微信小程序、小米穿戴设备和 Web 应用，通过 STM32 硬件控制器实现对智能家居设备的精准控制。

### 核心特性

- **多模态交互**：集成语音识别、手势识别和动作识别，提供自然直观的控制体验
- **跨端支持**：统一的控制逻辑，适配微信小程序、穿戴设备和 Web 端
- **智能优先级管理**：自动处理多种输入方式的冲突，确保控制指令的准确执行
- **实时通信**：基于 MQTT 协议和 OneNet 平台，实现低延迟的设备控制
- **情境感知**：根据时间、环境和用户行为自动调整交互策略

## 快速开始

### 硬件要求：

| ID                                                                              | Name（淘宝搜）     | Designator | 数量 |     | 模块对应底座（淘宝搜） | 数量 |
| ------------------------------------------------------------------------------- | ------------------ | ---------- | ---- | --- | ---------------------- | ---- |
| 1                                                                               | 弯头排针           | J1         | 1    |     |                        |      |
| 2                                                                               | STM32C8T6 最小系统 | U1         | 1    |     | 排母 1\*20P            | 2    |
| 3                                                                               | 0.96OLEDIIC        | U2         | 1    |     | 排母 1\*4P             | 1    |
| 4                                                                               | DHT11              | U3         | 1    |     | 排母 1\*3P             | 1    |
| 5                                                                               | 按键 4P 6*6*5 直插 | U4         | 1    |     |                        |      |
| 6                                                                               | ESP826601S         | WIFI1      | 1    |     | 排母 2\*4P             | 1    |
|                                                                                 |                    |            |      |     |                        |      |
|                                                                                 |                    |            |      |     |                        |      |
| 注意：                                                                          |                    |            |      |     |                        |      |
| 1、红色字体为模块底座，用底座的话，就可以避免将模块焊死，这样模块还能重复利用。 |                    |            |      |     |                        |      |
| 2、模块要注意一下引脚的排列顺序对不对的上。                                     |                    |            |      |     |                        |      |
| 3、没有下载器的要买个下载器，搜“ST-LINK”；还有串口调试要用到 CH340。            |                    |            |      |     |                        |      |

压缩包是原理图和 PCB，可以用嘉立创 EDA 导入查看，然后导出 Gerber 文件，去嘉立创下单助手下单 PCB。

连接好 pcb 和物料后，连接到 st-Link，通过 Keil uVision 软件烧录 stm32_hardware 下的内容。注意要根据实际情况修改 wifi 和设备信息

### 环境要求

- Node.js 16.0+
- 微信开发者工具
- STM32 开发环境
- OneNet 平台账号

### 安装步骤

1. **克隆项目**

   ```bash
   git clone [repository-url]
   cd ezHome
   ```

2. **安装依赖**

   ```bash
   npm install
   ```

3. **配置 OneNet 平台**

   - 在 OneNet 平台创建产品和设备
   - 获取产品 ID、设备 ID 和 API Key
   - 更新配置文件中的认证信息

4. **启动 web 端开发服务器**

   ```bash
   cd .\smart-iot-app\
   python -m http.server 8000

   ```

### 项目结构

```
ezHome/
├── wx-miniapp/          # 微信小程序
├── smart-iot-app/       # Web应用
├── 9pro-controller/     # 小米穿戴应用
├── stm32_hardware/      # STM32硬件代码
├── uniapp-stm32/        # UniApp跨端应用
└── docs/                # 技术文档
```

## 系统架构

ezHome 采用分层架构设计，从上到下分为五个核心层次：

### 架构概览

```mermaid
graph TB
    A[用户交互层] --> B[多模态识别层]
    B --> C[智能控制层]
    C --> D[通信协议层]
    D --> E[设备控制层]

    style A fill:#e3f2fd
    style B fill:#fff3e0
    style C fill:#f1f8e9
    style D fill:#fce4ec
    style E fill:#e8f5e8
```

**用户交互层**：提供微信小程序、小米穿戴设备和 Web 应用三种访问方式，确保用户可以在不同场景下便捷地控制智能家居设备。

**多模态识别层**：集成语音识别、手势识别和动作识别三种输入方式，通过机器学习算法将用户的自然行为转换为控制指令。

**智能控制层**：核心的 SmartControlManager 负责处理多种输入的优先级管理、冲突解决和命令执行，确保系统响应的准确性和一致性。

**通信协议层**：基于 OneNet 平台的 MQTT 协议实现设备间的实时通信，支持 WebSocket 连接以提供低延迟的交互体验。

**设备控制层**：STM32 微控制器作为硬件核心，控制各种传感器和执行器，实现对实际家居设备的精确控制。

## 核心功能模块

### STM32 硬件控制

STM32 微控制器是系统的硬件核心，负责与物理设备的直接交互。控制流程包括：

```mermaid
graph LR
    A[系统启动] --> B[WiFi连接]
    B --> C[OneNet认证]
    C --> D[MQTT订阅]
    D --> E[设备控制循环]
```

**初始化阶段**：系统启动后进行 GPIO 配置、WiFi 模块初始化和 OneNet 平台认证，建立与云端的安全连接。

**数据采集**：定时读取温度、湿度、光照等传感器数据，通过 MQTT 协议上传至 OneNet 平台。

**指令执行**：接收来自云端的控制指令，解析后控制相应的执行器（LED 灯、继电器、舵机等）。

**异常处理**：实现连接断线重连、指数退避重试等机制，确保系统的稳定性和可靠性。

### 多模态智能控制

SmartControlManager 是系统的智能大脑，协调处理来自不同输入方式的控制指令：

```mermaid
graph LR
    A[语音输入] --> D[智能控制管理器]
    B[手势输入] --> D
    C[动作输入] --> D
    D --> E[优先级处理]
    E --> F[设备控制]
```

**并行识别**：同时运行语音、手势和动作识别模块，实时监听用户的多种输入方式。

**优先级管理**：当多种输入同时发生时，系统根据预设的优先级规则（语音 > 手势 > 动作）选择最合适的控制指令。

**冲突解决**：通过置信度评估、上下文分析和用户偏好学习，智能解决不同输入方式之间的冲突。

**防抖处理**：避免误触发和重复执行，确保控制指令的准确性和用户体验的流畅性。

### 通信协议

系统采用 MQTT 轻量级消息传输协议，通过 OneNet 平台实现设备间的可靠通信：

**连接管理**：客户端与 MQTT 代理建立持久连接，支持自动重连和离线消息缓存。

**主题订阅**：设备订阅特定的控制主题，只接收相关的控制指令，提高通信效率。

**消息传递**：支持 QoS 1 级别的消息传递，确保重要控制指令的可靠送达。

**心跳保活**：定期发送心跳包维持连接状态，及时发现和处理网络异常。

## 使用指南

### 语音控制

支持自然语言指令，如：

- "打开客厅的灯"
- "把空调温度调到 26 度"
- "关闭所有设备"

**使用方法**：

1. 在应用中点击语音按钮或说出唤醒词
2. 清晰地说出控制指令
3. 系统会显示识别结果并执行相应操作

### 手势控制

支持常见手势指令：

- 👍 竖起拇指：开启设备
- 👎 拇指向下：关闭设备
- ✋ 张开手掌：暂停当前操作
- 👌 OK 手势：确认操作

**使用方法**：

1. 确保摄像头能清晰捕捉到手部
2. 在光线充足的环境下使用
3. 手势动作要清晰、标准

### 动作控制

支持设备运动感应：

- 摇晃设备：切换设备状态
- 倾斜设备：调节亮度/音量
- 轻拍设备：快速控制

**使用方法**：

1. 确保设备的陀螺仪和加速度计正常工作
2. 动作要明显，避免误触发
3. 可在设置中调整动作敏感度

## 配置说明

### OneNet 平台配置

1. **创建产品**：

   - 登录 OneNet 平台
   - 创建新产品，选择 MQTT 协议
   - 记录产品 ID

2. **添加设备**：

   - 在产品下添加设备
   - 获取设备 ID 和 API Key
   - 配置设备权限

3. **更新配置文件**：
   ```javascript
   // wx-miniapp/miniprogram/config/onenet-config.js
   export const ONENET_CONFIG = {
     productId: 'your-product-id',
     deviceId: 'your-device-id',
     apiKey: 'your-api-key',
   };
   ```

### 微信小程序配置

1. **开发者工具**：

   - 下载微信开发者工具
   - 导入 wx-miniapp 目录
   - 配置 AppID

2. **权限设置**：
   ```json
   {
     "permission": {
       "scope.record": {
         "desc": "用于语音控制功能"
       },
       "scope.camera": {
         "desc": "用于手势识别功能"
       }
     }
   }
   ```

### 性能优化建议

- **内存管理**：定期清理未使用的缓存数据
- **网络优化**：使用连接池和请求合并
- **电池优化**：在低电量时自动降低识别频率
- **响应优化**：预加载常用模型和资源

## 开发指南

### 添加新设备

1. **STM32 端**：

   ```c
   // 在设备控制函数中添加新设备
   void handleDeviceControl(char* command) {
     if (strcmp(command, "NEW_DEVICE_ON") == 0) {
       // 控制新设备开启
       digitalWrite(NEW_DEVICE_PIN, HIGH);
     }
   }
   ```

2. **应用端**：
   ```javascript
   // 在命令映射中添加新设备
   const DEVICE_COMMANDS = {
     新设备: {
       on: 'NEW_DEVICE_ON',
       off: 'NEW_DEVICE_OFF',
     },
   };
   ```

### 自定义识别模型

1. **语音识别**：

   - 收集特定词汇的语音样本
   - 训练自定义语音模型
   - 集成到语音识别服务中

2. **手势识别**：
   - 定义新的手势动作
   - 收集手势图像数据
   - 训练手势分类模型

### 调试工具

系统提供了完整的调试工具集：

- **性能监控**：实时监控 CPU、内存和网络使用情况
- **日志系统**：分级日志记录，便于问题排查
- **测试工具**：自动化测试脚本，验证功能正确性

## 常见问题

### 连接问题

**Q: 设备无法连接到 OneNet 平台？**
A: 检查网络连接、API Key 配置和设备权限设置。

**Q: MQTT 连接频繁断开？**
A: 调整心跳间隔，检查网络稳定性，启用自动重连机制。

### 识别问题

**Q: 语音识别准确率低？**
A: 确保环境安静，说话清晰，可以训练个人语音模型。

**Q: 手势识别不灵敏？**
A: 检查光线条件，确保手势标准，调整识别阈值。

**Q: 动作识别误触发？**
A: 降低动作敏感度，启用防抖处理，避免设备剧烈晃动。

### 性能问题

**Q: 应用响应缓慢？**
A: 清理缓存，关闭不必要的后台进程，优化网络连接。

**Q: 电池消耗过快？**
A: 启用省电模式，降低识别频率，优化后台任务。

## 开源贡献

### 我们的贡献

在开发过程中，我们向开源社区贡献了以下内容：

- **OneNet 认证解决方案**：完整的微信小程序环境下 OneNet 平台认证实现
- **多模态交互管理器**：智能优先级管理和冲突解决的完整实现
- **MQTT 性能优化实践**：轻量化客户端和离线消息处理机制
- **边缘 ML 模型压缩工具**：适用于资源受限设备的模型优化方案
- **跨端状态同步机制**：多平台数据一致性保证的实现方案

### 技术文档贡献

- [OneNet 平台认证问题修复报告](wx-miniapp/AUTHENTICATION_FIX_REPORT.md)
- [语音控制功能实现总结](wx-miniapp/VOICE_CONTROL_IMPLEMENTATION.md)
- [跨端应用迁移完成报告](wx-miniapp/MIGRATION_COMPLETION_REPORT.md)
- [部署指南与故障排除](wx-miniapp/DEPLOYMENT_GUIDE.md)

## 参考资料与开源项目

### 官方文档与平台

- **OneNet 物联网平台**

  - [OneNet 官方文档](https://open.iot.10086.cn/)
  - [MQTT 设备开发指南](https://open.iot.10086.cn/doc/mqtt/book/device-develop/mqtt-c-demo.html)
  - [OneNet API 文档](https://open.iot.10086.cn/doc/api/cmiot/)
  - [设备认证与 Token 生成](https://open.iot.10086.cn/doc/mqtt/book/manual/auth.html)

- **微信小程序开发**
  - [微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
  - [小程序 API 参考](https://developers.weixin.qq.com/miniprogram/dev/api/)
  - [小程序录音管理器](https://developers.weixin.qq.com/miniprogram/dev/api/media/recorder/RecorderManager.html)
  - [小程序摄像头组件](https://developers.weixin.qq.com/miniprogram/dev/component/camera.html)

### 核心技术栈

- **前端框架**

  - [Vue.js 3](https://vuejs.org/) - 渐进式 JavaScript 框架
  - [UniApp](https://uniapp.dcloud.net.cn/) - 跨端应用开发框架
  - [DCloud 组件库](https://github.com/dcloudio/uni-app) - UniApp 官方组件

- **物联网通信**

  - [MQTT.js](https://github.com/mqttjs/MQTT.js) - JavaScript MQTT 客户端
  - [Paho MQTT](https://github.com/eclipse/paho.mqtt.javascript) - Eclipse MQTT 客户端
  - [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) - 实时通信协议

- **机器学习与 AI**
  - [TensorFlow Lite](https://www.tensorflow.org/lite) - 边缘设备机器学习
  - [ONNX Runtime](https://onnxruntime.ai/) - 跨平台推理引擎
  - [MediaPipe](https://mediapipe.dev/) - 多媒体机器学习框架
  - [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) - 浏览器语音识别

### 加密与安全

- **加密算法实现**
  - [Node.js Crypto](https://nodejs.org/api/crypto.html) - Node.js 内置加密模块
  - [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API) - 浏览器加密 API
  - [crypto-js](https://github.com/brix/crypto-js) - JavaScript 加密库
  - [HMAC-SHA1 算法标准](https://tools.ietf.org/html/rfc2104) - RFC 2104 规范

### 硬件开发

- **STM32 开发**
  - [STM32CubeMX](https://www.st.com/en/development-tools/stm32cubemx.html) - STM32 配置工具
  - [STM32 HAL 库文档](https://www.st.com/resource/en/user_manual/dm00105879-description-of-stm32f4-hal-and-ll-drivers-stmicroelectronics.pdf)
  - [FreeRTOS](https://www.freertos.org/) - 实时操作系统
  - [ESP32 Arduino Core](https://github.com/espressif/arduino-esp32) - ESP32 开发框架

### 设计理念参考

- **智能家居架构**

  - [Home Assistant](https://github.com/home-assistant/core) - 开源智能家居平台
  - [OpenHAB](https://github.com/openhab/openhab-core) - 智能家居集成平台
  - [Matter Protocol](https://github.com/project-chip/connectedhomeip) - 智能家居互联标准

- **多模态交互**
  - [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) - 模型上下文协议
  - [Multimodal Deep Learning](https://github.com/pliang279/awesome-multimodal-ml) - 多模态机器学习资源
  - [OpenAI Whisper](https://github.com/openai/whisper) - 语音识别模型

### 开发工具与测试

- **开发环境**

  - [Visual Studio Code](https://code.visualstudio.com/) - 代码编辑器
  - [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html) - 小程序开发 IDE
  - [Node.js](https://nodejs.org/) - JavaScript 运行时
  - [Git](https://git-scm.com/) - 版本控制系统

- **测试与调试**
  - [Postman](https://www.postman.com/) - API 测试工具
  - [MQTT Explorer](https://github.com/thomasnordquist/MQTT-Explorer) - MQTT 调试工具
  - [Chrome DevTools](https://developer.chrome.com/docs/devtools/) - 浏览器调试工具

### 项目特定参考

- **认证机制实现**

  - 参考项目内 `uniapp-stm32/key.js` 的正确 HMAC-SHA1 实现
  - 基于 OneNet 平台官方认证规范进行多层级适配
  - 解决微信小程序环境下的加密算法兼容性问题

- **多模态融合算法**

  - 借鉴 HomeAssistant 的设备抽象和事件驱动架构
  - 参考 MCP 协议的上下文感知机制
  - 实现智能优先级管理和冲突解决策略

- **性能优化策略**
  - 参考 TensorFlow Lite 的模型压缩技术
  - 借鉴 MQTT.js 的轻量化通信实现
  - 采用分层缓存和资源管理最佳实践

### 致谢

特别感谢以下开源项目和社区：

- OneNet 物联网平台提供的技术支持和文档
- 微信小程序开发团队的技术指导
- Vue.js 和 UniApp 社区的开源贡献
- TensorFlow 和 ONNX 社区的 AI 技术支持
- MQTT 协议和相关开源实现的技术参考

## 许可证

本项目采用 MIT 许可证，详见 LICENSE 文件。

## 联系我们

- 项目主页：[GitHub Repository]
- 技术支持：[support@ezhome.com]
- 开发团队：天津大学智能与计算学部

---

ezHome - 让智能家居控制更自然、更智能、更便捷。
