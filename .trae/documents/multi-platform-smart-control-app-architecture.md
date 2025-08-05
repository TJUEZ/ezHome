## 1. Architecture Design

```mermaid
graph TD
    A[用户设备层] --> B[应用层]
    B --> C[服务层]
    C --> D[设备层]
    
    subgraph "用户设备层"
        A1[移动端 - React Native]
        A2[桌面端 - Electron]
        A3[Web端 - React PWA]
        A4[可穿戴端 - Vela JS]
    end
    
    subgraph "应用层"
        B1[共享业务逻辑]
        B2[平台适配层]
        B3[状态管理 - Zustand]
        B4[路由管理]
    end
    
    subgraph "服务层"
        C1[MQTT客户端]
        C2[WebSocket连接]
        C3[语音识别服务]
        C4[LLM API接口]
        C5[手势识别引擎]
        C6[传感器数据处理]
    end
    
    subgraph "设备层"
        D1[STM32硬件]
        D2[MQTT Broker]
        D3[云端AI服务]
    end
```

## 2. Technology Description

**核心技术栈：**
- 前端框架：React@18 + TypeScript@5
- 多端方案：React Native@0.72 (移动端) + Electron@27 (桌面端) + PWA (Web端) + Vela JS (可穿戴端)
- 状态管理：Zustand@4 (轻量化状态管理)
- 样式方案：Tamagui@1.7 (跨平台UI组件库)
- 通信协议：MQTT.js@5 + WebSocket
- 语音识别：Web Speech API + 科大讯飞语音SDK
- 手势识别：MediaPipe@0.10 + TensorFlow.js@4
- 传感器处理：React Native Sensors@7
- 构建工具：Metro (RN) + Vite@4 (Web) + Webpack@5 (Electron)

**AI/ML技术栈：**
- 大语言模型：OpenAI GPT-4 API / 本地Ollama
- 手势识别：MediaPipe Hands + 自定义TensorFlow.js模型
- 动作识别：TensorFlow.js + 自训练LSTM模型
- 语音处理：Web Speech API + 语音唤醒检测

## 3. Route Definitions

| Route | Purpose | Platform Support |
|-------|---------|------------------|
| /home | 设备控制主页，显示设备状态和快速控制 | 全平台 |
| /voice | 语音控制页面，语音输入和LLM处理 | 移动端、桌面端、Web端 |
| /gesture | 手势控制页面，摄像头手势识别 | 移动端、桌面端、Web端 |
| /motion | 动作识别页面，加速度传感器数据处理 | 移动端、可穿戴端 |
| /devices | 设备管理页面，设备添加和配置 | 全平台 |
| /settings | 系统设置页面，平台适配和性能优化 | 全平台 |
| /training | AI模型训练页面，自定义手势和动作 | 移动端、桌面端 |

## 4. API Definitions

### 4.1 Core API

**设备控制相关**
```
POST /api/device/control
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| deviceId | string | true | 设备唯一标识符 |
| action | string | true | 控制动作类型 (on/off/set) |
| value | any | false | 控制参数值 |
| source | string | true | 控制来源 (touch/voice/gesture/motion) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| success | boolean | 控制执行状态 |
| deviceState | object | 设备当前状态 |
| timestamp | number | 执行时间戳 |

Example:
```json
{
  "deviceId": "stm32_led_01",
  "action": "set",
  "value": true,
  "source": "voice"
}
```

**语音控制相关**
```
POST /api/voice/process
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| audioData | string | true | Base64编码的音频数据 |
| language | string | false | 语言代码 (zh-CN/en-US) |
| context | object | false | 上下文信息 |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| transcript | string | 语音转文本结果 |
| intent | object | LLM解析的意图 |
| confidence | number | 识别置信度 |
| actions | array | 执行的控制指令列表 |

**手势识别相关**
```
POST /api/gesture/recognize
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| imageData | string | true | Base64编码的图像数据 |
| modelType | string | false | 识别模型类型 |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| gestureType | string | 识别的手势类型 |
| confidence | number | 识别置信度 |
| landmarks | array | 手部关键点坐标 |
| mappedAction | object | 映射的控制动作 |

**动作识别相关**
```
POST /api/motion/analyze
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| sensorData | array | true | 传感器数据序列 |
| timeWindow | number | false | 时间窗口大小 |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| motionType | string | 识别的动作类型 |
| confidence | number | 识别置信度 |
| features | object | 提取的特征数据 |
| triggeredAction | object | 触发的控制动作 |

## 5. Server Architecture Diagram

```mermaid
graph TD
    A[客户端应用] --> B[API网关层]
    B --> C[业务逻辑层]
    C --> D[AI服务层]
    C --> E[设备通信层]
    D --> F[外部AI服务]
    E --> G[MQTT Broker]
    G --> H[STM32设备]
    
    subgraph "业务逻辑层"
        C1[设备控制服务]
        C2[用户会话管理]
        C3[数据缓存服务]
    end
    
    subgraph "AI服务层"
        D1[语音处理服务]
        D2[手势识别服务]
        D3[动作分析服务]
        D4[LLM集成服务]
    end
    
    subgraph "设备通信层"
        E1[MQTT客户端]
        E2[WebSocket服务]
        E3[设备状态管理]
    end
```

## 6. Data Model

### 6.1 Data Model Definition

```mermaid
erDiagram
    USER ||--o{ DEVICE : controls
    USER ||--o{ VOICE_COMMAND : creates
    USER ||--o{ GESTURE_PATTERN : trains
    USER ||--o{ MOTION_PATTERN : trains
    
    DEVICE ||--o{ DEVICE_STATE : has
    DEVICE ||--o{ CONTROL_LOG : generates
    
    VOICE_COMMAND ||--o{ CONTROL_LOG : triggers
    GESTURE_PATTERN ||--o{ CONTROL_LOG : triggers
    MOTION_PATTERN ||--o{ CONTROL_LOG : triggers
    
    USER {
        string id PK
        string name
        object preferences
        timestamp created_at
        timestamp updated_at
    }
    
    DEVICE {
        string id PK
        string name
        string type
        object config
        boolean online
        timestamp last_seen
    }
    
    DEVICE_STATE {
        string id PK
        string device_id FK
        object state_data
        timestamp timestamp
    }
    
    VOICE_COMMAND {
        string id PK
        string user_id FK
        string transcript
        object intent
        float confidence
        timestamp created_at
    }
    
    GESTURE_PATTERN {
        string id PK
        string user_id FK
        string name
        object landmarks
        object action_mapping
        timestamp created_at
    }
    
    MOTION_PATTERN {
        string id PK
        string user_id FK
        string name
        object sensor_data
        object action_mapping
        timestamp created_at
    }
    
    CONTROL_LOG {
        string id PK
        string device_id FK
        string source_type
        string source_id
        object action
        boolean success
        timestamp timestamp
    }
```

### 6.2 Data Definition Language

**用户表 (users)**
```sql
-- 创建用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

**设备表 (devices)**
```sql
-- 创建设备表
CREATE TABLE devices (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL,
    config JSONB DEFAULT '{}',
    online BOOLEAN DEFAULT false,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_devices_type ON devices(type);
CREATE INDEX idx_devices_online ON devices(online);
CREATE INDEX idx_devices_last_seen ON devices(last_seen DESC);
```

**设备状态表 (device_states)**
```sql
-- 创建设备状态表
CREATE TABLE device_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(50) REFERENCES devices(id),
    state_data JSONB NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_device_states_device_id ON device_states(device_id);
CREATE INDEX idx_device_states_timestamp ON device_states(timestamp DESC);
```

**语音指令表 (voice_commands)**
```sql
-- 创建语音指令表
CREATE TABLE voice_commands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    transcript TEXT NOT NULL,
    intent JSONB,
    confidence FLOAT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_voice_commands_user_id ON voice_commands(user_id);
CREATE INDEX idx_voice_commands_created_at ON voice_commands(created_at DESC);
```

**手势模式表 (gesture_patterns)**
```sql
-- 创建手势模式表
CREATE TABLE gesture_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    name VARCHAR(100) NOT NULL,
    landmarks JSONB NOT NULL,
    action_mapping JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_gesture_patterns_user_id ON gesture_patterns(user_id);
CREATE INDEX idx_gesture_patterns_name ON gesture_patterns(name);
```

**动作模式表 (motion_patterns)**
```sql
-- 创建动作模式表
CREATE TABLE motion_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    name VARCHAR(100) NOT NULL,
    sensor_data JSONB NOT NULL,
    action_mapping JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_motion_patterns_user_id ON motion_patterns(user_id);
CREATE INDEX idx_motion_patterns_name ON motion_patterns(name);
```

**控制日志表 (control_logs)**
```sql
-- 创建控制日志表
CREATE TABLE control_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(50) REFERENCES devices(id),
    source_type VARCHAR(20) NOT NULL, -- 'touch', 'voice', 'gesture', 'motion'
    source_id UUID,
    action JSONB NOT NULL,
    success BOOLEAN DEFAULT true,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_control_logs_device_id ON control_logs(device_id);
CREATE INDEX idx_control_logs_source_type ON control_logs(source_type);
CREATE INDEX idx_control_logs_timestamp ON control_logs(timestamp DESC);
```

**初始化数据**
```sql
-- 插入默认用户
INSERT INTO users (name, preferences) VALUES 
('Default User', '{"theme": "dark", "language": "zh-CN"}');

-- 插入示例设备
INSERT INTO devices (id, name, type, config) VALUES 
('stm32_led_01', 'LED灯', 'light', '{"pin": 13, "pwm": false}'),
('stm32_temp_01', '温度传感器', 'sensor', '{"pin": "A0", "unit": "celsius"}'),
('stm32_humi_01', '湿度传感器', 'sensor', '{"pin": "A1", "unit": "percent"}');

-- 插入示例手势模式
INSERT INTO gesture_patterns (user_id, name, landmarks, action_mapping) 
SELECT u.id, '开灯手势', 
       '[{"x": 0.5, "y": 0.3}, {"x": 0.6, "y": 0.4}]'::jsonb,
       '{"device_id": "stm32_led_01", "action": "on"}'::jsonb
FROM users u LIMIT 1;

-- 插入示例动作模式
INSERT INTO motion_patterns (user_id, name, sensor_data, action_mapping)
SELECT u.id, '摇晃关灯',
       '{"pattern": "shake", "threshold": 2.5, "duration": 1000}'::jsonb,
       '{"device_id": "stm32_led_01", "action": "off"}'::jsonb
FROM users u LIMIT 1;
```