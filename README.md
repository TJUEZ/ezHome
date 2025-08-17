![TJU-logo](https://tc-new.z.wiki/autoupload/f/TUNUrDWa0tNyTqt5JGs_3rSCgAO8Ro0MpSu3HeWNEnSyl5f0KlZfm6UsKj-HyTuv/20250812/aIsy/1303X139/tju_tanklab.png)

# ezHome——基于多模态交互的多端智能家居控制软件

![ezHome](https://tc-new.z.wiki/autoupload/f/TUNUrDWa0tNyTqt5JGs_3rSCgAO8Ro0MpSu3HeWNEnSyl5f0KlZfm6UsKj-HyTuv/20250812/VgmA/1536X864/%E8%BD%AF%E4%BB%B6%E6%A6%82%E5%BF%B5%E5%9B%BE%E7%94%9F%E6%88%90_%281%29.png)

# ezHome 智能家居控制系统

[TOC]

## 项目简介

ezHome 是一个创新的多模态智能家居控制系统，支持语音、手势和动作三种交互方式。系统采用跨端架构设计，支持微信小程序、小米穿戴设备和 Web 应用，通过 STM32 硬件控制器实现对智能家居设备的精准控制。

### 核心特性

- **多模态交互**：集成语音识别、手势识别和动作识别，提供自然直观的控制体验
- **跨端支持**：统一的控制逻辑，多端适配。
- **智能优先级管理**：自动处理多种输入方式的冲突，确保控制指令的准确执行
- **实时通信**：基于 MQTT 协议和 OneNet 平台，实现低延迟的设备控制

## 部署指南

### 云平台部分：

注册并登录 [OneNET - 中国移动物联网开放平台](https://open.iot.10086.cn/)。

进入[平台概览 - 物联网平台](https://open.iot.10086.cn/console/summary)

点击[产品开发 - 物联网平台](https://open.iot.10086.cn/console/product/own)，点击右侧创建产品，依照实际情况设置地理位置、属性等。

点击[产品开发详情 - 物联网平台](https://open.iot.10086.cn/console/product/lR2YZECFrm/model)，为产品添加对应子属性。以本项目为例，需要添加以下3个属性：![image-20250817100202501](https://raw.githubusercontent.com/TJUEZ/picGO9/master/image-20250817100202501.png)



### STM32硬件部分：

#### 硬件

| ID   | Name（电商平台搜） | Designator | 数量 | 模块对应底座 | 数量 |
| ---- | ------------------ | ---------- | ---- | ------------ | ---- |
| 1    | 弯头排针           | J1         | 1    |              |      |
| 2    | STM32C8T6 最小系统 | U1         | 1    | 排母 1×20P   | 2    |
| 3    | 0.96OLED IIC       | U2         | 1    | 排母 1×4P    | 1    |
| 4    | DHT11              | U3         | 1    | 排母 1×3P    | 1    |
| 5    | 按键 4P 6×6×5 直插 | U4         | 1    |              |      |
| 6    | ESP8266-01S        | WIFI1      | 1    | 排母 2×4P    | 1    |

> **注意：**  
> 1. 红色字体为模块底座，用底座可避免将模块焊死，方便重复利用。  
> 2. 模块要注意引脚排列顺序是否对应。  
> 3. 没有下载器的需另购 **ST-LINK**；串口调试还需 **CH340**。

压缩包是原理图和 PCB，可以用嘉立创 EDA 导入查看，然后导出 Gerber 文件，去嘉立创下单助手下单 PCB。正确连接后如下所示：<img src="https://raw.githubusercontent.com/TJUEZ/picGO9/master/1bb4bf6007ee34b7d57e21e3f4aa242e.jpg" alt="1bb4bf6007ee34b7d57e21e3f4aa242e" style="zoom: 25%;" />

连接好 pcb 和物料后，连接到 st-Link，通过 Keil uVision 软件烧录 stm32_hardware 下的内容。

#### 烧录扩展程序

在[stm32_hardware](https://gitlab.eduxiji.net/T202510056996244/project2721707-303809/-/tree/master/stm32_hardware)中，包含了完整的适配上述硬件的控制程序。注意要根据实际情况修改 wifi 和设备信息:

![image-20250817101711996](https://raw.githubusercontent.com/TJUEZ/picGO9/master/image-20250817101711996.png)

设备ID秘钥、设备名称在刚刚的[产品开发 - 物联网平台](https://open.iot.10086.cn/console/product/own)点击对应产品即可查看。



![image-20250817101830400](https://raw.githubusercontent.com/TJUEZ/picGO9/master/image-20250817101830400.png)

分别填写wifi名称和wifi密码，注意需要使用2.4G频段。

另外，还需要在[访问权限-OneNET用户中心](https://open.iot.10086.cn/account/access)里获取用户秘钥，记为Accesskey，下文控制软件中需要使用。

在修改完成后，保持链接状态下，通过通过 Keil uVision 软件烧录 stm32_hardware 下的内容至stm32硬件。此时可以点击按钮，观察开关状态灯是否有变化。

### 控制软件

### 安装步骤

1. **克隆项目**

   ```bash
   git clone https://gitlab.eduxiji.net/T202510056996244/project2721707-303809
   ```

2. **安装依赖**

   ```bash
   npm install
   ```

#### WEB应用：浏览器

配置项目：在main.js 文件下根据用户秘钥、用户id、设备名词等信息修改对应内容：

```json
// ./web-control/main.js

const ONENET_CONFIG = {

 author_key:

  "D4U7t6qEjIknhY1Uqmi-----------------------2DTP+U8VNcoxKQUUt3",

 version: "2022-05-01",

 user_id: "460597",

 product_id: "lR2YZECFrm",

 device_name: "d1",

};
```

在项目根目录文件夹下执行：

```bash
cd .\web-control\
python -m http.server 8000
```

在浏览器上访问：http://localhost:8000/即可看到控制界面。 按需授予麦克风权限和摄像头权限即可。

<img src="https://raw.githubusercontent.com/TJUEZ/picGO9/master/image-20250817103704343.png" alt="image-20250817103704343" style="zoom:50%;" />

基于此，可以考虑使用软路由形式，将web应用部署在路由器上，局域网内设备（手机、电脑）都可以使用以进行家电控制。

#### 微信小程序配置

1. **开发者工具**：下载并打开微信开发者工具，登录[微信公众平台](https://mp.weixin.qq.com/)配置 AppID，然后打开wxuniapp-control文件夹。

2. 在./pages/index.index.js中，修改配置信息，秘钥同上文用户秘钥：

   ```js
    onLoad: function onLoad() {
       var params = {
         author_key: 'D4U7t6qEjIknhY1Uqmi-----------------------2DTP+U8VNcoxKQUUt3',
         version: '2022-05-01',
         user_id: '460597'
       };
       this.token = createCommonToken(params);
     },
   ```

   

3. 在详情界面中，将https://iot-api.heclouds.com添加到request合法域名。

![image-20250817105448141](https://raw.githubusercontent.com/TJUEZ/picGO9/master/image-20250817105448141.png)

   

   点击编译，可预览效果。点击真机调试并扫码，即可在手机上运行。

<img src="https://raw.githubusercontent.com/TJUEZ/picGO9/master/image-20250817110139341.png" alt="image-20250817110139341" style="zoom: 33%;" />

**注意：由于个人开发者的认证问题，手势识别与动作识别功能暂不可用。微信小程序目前只有动作识别的功能，即摇一摇进行设备状态的切换！！**

#### uniapp

uniapp运行与微信小程序运行大同小异，区别在于把微信开发者平台变为了HbuilderX，在此不再赘述。另外本项目中uniapp源自他人项目，并没有实现多模态控制功能。

#### 手环

**受限于手环硬件通信功能和其他权限原因，手环控制软件目前只是一个空壳，只具备模拟功能实现，不能控制实际STM32硬件。**但仍可运行，期待后续开发。

根据说明文档，下载配置开发环境[使用 AIoT-IDE 来开发 JS 应用 | Xiaomi Vela JS 应用开发文档](https://iot.mi.com/vela/quickapp/zh/guide/start/use-ide.html)

打开AIoT，打开miband9pro-control文件夹，AIoT内置详细的运行指南：

![image-20250817110828768](C:\Users\12898\AppData\Roaming\Typora\typora-user-images\image-20250817110828768.png)

   即可预览项目效果

## 项目结构



```
ezHome/
├── wxuniapp-control/          # 微信小程序
├── web-control/       # Web应用
├── miband9pro-control/     # 小米穿戴应用
├── stm32_hardware/      # STM32硬件代码
├── uniapp-control/        # UniApp跨端应用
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

**用户交互层**：提供多端控制软件，确保用户可以在不同场景下便捷地控制智能家居设备。

**多模态识别层**：集成语音识别、手势识别和动作识别三种输入方式，通过模型识别将用户的行为转换为控制指令。

**智能控制层**：核心的 SmartControlManager 负责处理多种输入的优先级管理、冲突解决和命令执行，确保系统响应的准确性和一致性。

**通信协议层**：基于 OneNet 平台的 MQTT 协议实现设备间的实时通信。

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

SmartControlManager 是系统的控制核心，协调处理来自不同输入方式的控制指令：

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

## 常见问题

### 连接问题

**Q: 设备无法连接到 OneNet 平台？**
A: 检查网络连接、API Key 配置和设备权限设置。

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

## 参考资料与开源项目

### 已有实践

[雷总，看看我做的！小米手环还能这么玩！_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV14tkgYXEBF/?spm_id_from=333.337.search-card.all.click)

[【已开源】AI小智 Moss版，感谢虾哥开源服务器。实现 视觉识别、 IOT设备控制、MCP电脑控制。](https://www.bilibili.com/video/BV1TpTNzbE3u/?spm_id_from=333.999.0.0)

[STM32HAL库物联网项目](https://www.bilibili.com/video/BV19qKizsEw4/)

### 本项目贡献

添加多模态识别控制功能；

将控制软件迁移至多个终端；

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

#### 开源技术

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

### 项目评价

一个拙劣、幽默、入门级别的玩具项目

### 致谢

特别感谢以下开源项目和社区：

- OneNet 物联网平台提供的技术支持和文档
- B站活力倍出的最新项目实践
- Vue.js 和 UniApp 社区的开源贡献
- TensorFlow 和 ONNX 社区的 AI 技术支持
- MQTT 协议和相关开源实现的技术参考

---

ezHome - 让智能家居控制更自然、更智能、更便捷。
