# 智能IoT控制应用

一个基于多模态交互的智能IoT设备控制系统，支持语音、手势、动作识别等多种控制方式，实现对STM32硬件设备的智能化控制。

## 🚀 功能特性

### 核心功能
- **多模态交互控制**：支持语音、手势、动作识别三种智能控制方式
- **实时设备监控**：实时显示温湿度、LED状态等设备数据
- **智能设备控制**：通过OneNet平台控制STM32硬件设备
- **数据可视化**：历史数据分析和趋势展示
- **多端支持**：Web应用、桌面应用(Electron)、移动端(UniApp)

### 智能交互
- **语音控制**：自然语言处理，支持语音指令识别和执行
- **手势识别**：基于MediaPipe的实时手势识别控制
- **动作识别**：传感器数据分析，识别用户动作模式
- **实时通信**：WebSocket实现设备状态实时同步

## 🛠️ 技术栈

### 前端技术
- **React 18** - 现代化前端框架
- **Electron 25** - 跨平台桌面应用
- **UniApp** - 跨平台移动应用开发
- **TensorFlow.js 4** - 前端机器学习
- **MediaPipe 0.10** - 实时感知框架
- **Tailwind CSS** - 原子化CSS框架
- **Socket.io Client** - 实时通信

### 后端技术
- **Node.js 20** - 服务端运行环境
- **Express 4** - Web应用框架
- **Socket.io 4** - 实时双向通信
- **TypeScript** - 类型安全的JavaScript

### 数据存储
- **Redis 7** - 高性能缓存数据库
- **SQLite 3** - 轻量级本地数据库

### AI & IoT服务
- **OpenAI API** - 自然语言处理
- **TensorFlow Lite** - 移动端机器学习
- **OneNet API** - 中国移动IoT平台
- **MQTT协议** - IoT设备通信

### 硬件平台
- **STM32** - 微控制器硬件平台
- **传感器模块** - 温湿度、光照等环境传感器
- **执行器模块** - LED灯、继电器等控制设备

## 📦 安装与运行

### 环境要求
- Node.js >= 20.0.0
- npm >= 9.0.0
- Redis服务器
- OneNet平台账号和设备

### 快速开始

1. **克隆项目**
```bash
git clone https://gitlab.eduxiji.net/T202510056996244/project2721707-303809.git
cd project2721707-303809
```

2. **安装依赖**
```bash
npm install
```

3. **环境配置**
```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量，配置OneNet平台信息
# ONENET_PRODUCT_ID=your_product_id
# ONENET_DEVICE_NAME=your_device_name
# ONENET_API_KEY=your_api_key
```

4. **启动开发服务器**
```bash
# 启动完整开发环境（前端+后端）
npm run dev

# 或分别启动
npm run server:dev  # 后端服务 (端口: 3001)
npm run client:dev  # 前端服务 (端口: 5173)
```

5. **访问应用**
- Web应用：http://localhost:3001
- API文档：http://localhost:3001/api/health

### 生产环境部署

```bash
# 构建项目
npm run build

# 启动生产服务器
npm start
```

## 📁 项目结构

```
├── api/                    # 后端API服务
│   ├── src/
│   │   ├── controllers/    # 控制器层
│   │   ├── services/       # 业务逻辑层
│   │   ├── routes/         # 路由定义
│   │   └── utils/          # 工具函数
│   ├── app.ts             # Express应用配置
│   └── server.ts          # 服务器入口
├── src/                   # 前端React应用
│   ├── components/        # React组件
│   ├── hooks/            # 自定义Hooks
│   ├── pages/            # 页面组件
│   ├── utils/            # 工具函数
│   └── main.tsx          # 前端入口
├── smart-iot-app/        # 静态Web应用
│   ├── index.html        # 主页面
│   ├── main.js           # 主要逻辑
│   ├── key.js            # OneNet认证
│   └── style.css         # 样式文件
├── uniapp/               # UniApp移动端应用
├── 9pro-controller/      # 9Pro控制器相关
├── stm32-hardware/       # STM32硬件代码
├── public/               # 静态资源
└── .trae/documents/      # 项目文档
```

## 🎯 使用指南

### 设备控制

1. **LED控制**
   - 点击LED按钮进行开关控制
   - 支持语音指令："打开LED"、"关闭LED"
   - 支持手势控制：竖起拇指开启，握拳关闭

2. **环境监控**
   - 实时显示温度、湿度数据
   - 历史数据图表展示
   - 异常数据告警

### 智能交互

1. **语音控制**
   - 点击麦克风按钮开始语音识别
   - 支持自然语言指令
   - 实时语音反馈

2. **手势识别**
   - 开启摄像头进行手势识别
   - 支持多种手势动作
   - 实时手势状态显示

3. **动作识别**
   - 连接传感器设备
   - 识别用户动作模式
   - 自动执行对应控制指令

## 🔧 开发指南

### API接口

主要API端点：
- `POST /api/device/control` - 设备控制
- `GET /api/onenet/device-status` - 获取设备状态
- `POST /api/voice/process` - 语音处理
- `POST /api/gesture/recognize` - 手势识别
- `POST /api/motion/analyze` - 动作分析

### WebSocket事件

- `device-status-update` - 设备状态更新
- `sensor-data` - 传感器数据推送
- `control-result` - 控制结果反馈

### 环境变量

```env
# OneNet平台配置
ONENET_PRODUCT_ID=your_product_id
ONENET_DEVICE_NAME=your_device_name
ONENET_API_KEY=your_api_key

# 服务配置
PORT=3001
REDIS_URL=redis://localhost:6379

# AI服务配置
OPENAI_API_KEY=your_openai_key
```

## 🧪 测试

```bash
# 运行测试
npm test

# 运行代码检查
npm run lint

# 类型检查
npm run type-check
```

## 📝 更新日志

### v1.0.0 (2024-01-15)
- ✨ 初始版本发布
- 🚀 支持基础设备控制功能
- 🎯 集成OneNet平台
- 🤖 实现语音、手势、动作识别
- 📱 支持多端应用

## 🤝 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 联系方式

- 项目链接：https://gitlab.eduxiji.net/T202510056996244/project2721707-303809
- 问题反馈：请在GitLab Issues中提交

## 🙏 致谢

- [OneNet平台](https://open.iot.10086.cn/) - IoT设备管理
- [MediaPipe](https://mediapipe.dev/) - 实时感知框架
- [TensorFlow.js](https://www.tensorflow.org/js) - 前端机器学习
- [React](https://reactjs.org/) - 前端框架
- [Node.js](https://nodejs.org/) - 后端运行环境
