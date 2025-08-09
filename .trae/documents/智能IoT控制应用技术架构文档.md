# 智能IoT控制应用技术架构文档

## 1. Architecture design

```mermaid
graph TD
    A[用户设备 - 多端应用] --> B[React/Electron 前端应用]
    B --> C[Node.js 后端服务]
    C --> D[OneNet IoT平台]
    C --> E[语音识别服务]
    C --> F[机器学习服务]
    C --> G[WebSocket实时通信]
    
    subgraph "前端层"
        B
        H[摄像头模块]
        I[传感器模块]
        J[语音模块]
    end
    
    subgraph "后端服务层"
        C
        G
        K[Redis缓存]
    end
    
    subgraph "AI服务层"
        E
        F
        L[手势识别模型]
        M[动作识别模型]
        N[语音处理模型]
    end
    
    subgraph "IoT平台层"
        D
        O[STM32设备]
    end
    
    B --> H
    B --> I
    B --> J
    C --> K
    F --> L
    F --> M
    E --> N
    D --> O
```

## 2. Technology Description

* **前端**: React\@18 + Electron\@25 + TensorFlow\.js\@4 + MediaPipe\@0.10

* **后端**: Node.js\@20 + Express\@4 + Socket.io\@4

* **数据库**: Redis\@7 (缓存) + SQLite\@3 (本地存储)

* **AI服务**: OpenAI API + TensorFlow Lite + MediaPipe

* **IoT平台**: OneNet API + MQTT协议

## 3. Route definitions

| Route            | Purpose            |
| ---------------- | ------------------ |
| /                | 主控制台页面，显示设备状态和快速控制 |
| /smart-control   | 智能交互页面，语音、手势、动作控制  |
| /devices         | 设备管理页面，设备列表和配置     |
| /analytics       | 数据分析页面，历史数据和趋势分析   |
| /settings        | 设置页面，用户偏好和系统配置     |
| /voice-control   | 语音控制子页面            |
| /gesture-control | 手势识别控制子页面          |
| /motion-control  | 动作识别控制子页面          |

## 4. API definitions

### 4.1 Core API

**设备控制相关**

```
POST /api/device/control
```

Request:

| Param Name | Param Type | isRequired | Description                         |
| ---------- | ---------- | ---------- | ----------------------------------- |
| device\_id | string     | true       | 设备ID                                |
| action     | string     | true       | 控制动作 (led\_on, led\_off, get\_data) |
| params     | object     | false      | 控制参数                                |

Response:

| Param Name | Param Type | Description |
| ---------- | ---------- | ----------- |
| success    | boolean    | 操作是否成功      |
| data       | object     | 返回数据        |
| message    | string     | 操作消息        |

**语音控制相关**

```
POST /api/voice/process
```

Request:

| Param Name  | Param Type | isRequired | Description   |
| ----------- | ---------- | ---------- | ------------- |
| audio\_data | string     | true       | Base64编码的音频数据 |
| user\_id    | string     | true       | 用户ID          |

Response:

| Param Name | Param Type | Description |
| ---------- | ---------- | ----------- |
| intent     | string     | 识别的意图       |
| entities   | array      | 提取的实体       |
| action     | object     | 执行的动作       |

**手势识别相关**

```
POST /api/gesture/recognize
```

Request:

| Param Name  | Param Type | isRequired | Description   |
| ----------- | ---------- | ---------- | ------------- |
| image\_data | string     | true       | Base64编码的图像数据 |
| timestamp   | number     | true       | 时间戳           |

Response:

| Param Name | Param Type | Description |
| ---------- | ---------- | ----------- |
| gesture    | string     | 识别的手势类型     |
| confidence | number     | 置信度         |
| action     | object     | 映射的设备动作     |

**动作识别相关**

```
POST /api/motion/analyze
```

Request:

| Param Name   | Param Type | isRequired | Description |
| ------------ | ---------- | ---------- | ----------- |
| sensor\_data | array      | true       | 传感器数据序列     |
| duration     | number     | true       | 数据持续时间      |

Response:

| Param Name | Param Type | Description |
| ---------- | ---------- | ----------- |
| motion     | string     | 识别的动作类型     |
| accuracy   | number     | 识别准确度       |
| action     | object     | 触发的设备动作     |

**OneNet平台集成**

```
GET /api/onenet/device-status
```

Request:

| Param Name   | Param Type | isRequired | Description |
| ------------ | ---------- | ---------- | ----------- |
| product\_id  | string     | true       | 产品ID        |
| device\_name | string     | true       | 设备名称        |

Response:

| Param Name  | Param Type | Description |
| ----------- | ---------- | ----------- |
| temperature | number     | 温度值         |
| humidity    | number     | 湿度值         |
| led\_status | boolean    | LED状态       |
| timestamp   | number     | 数据时间戳       |

## 5. Server architecture diagram

```mermaid
graph TD
    A[客户端请求] --> B[路由层 Router]
    B --> C[控制器层 Controller]
    C --> D[服务层 Service]
    D --> E[数据访问层 Repository]
    E --> F[(Redis缓存)]
    E --> G[(SQLite数据库)]
    
    D --> H[OneNet API服务]
    D --> I[AI处理服务]
    D --> J[WebSocket服务]
    
    subgraph "服务器架构"
        B
        C
        D
        E
    end
    
    subgraph "外部服务"
        H
        I
        K[OpenAI API]
        L[TensorFlow服务]
    end
    
    I --> K
    I --> L
```

## 6. Data model

### 6.1 Data model definition

```mermaid
erDiagram
    USER ||--o{ DEVICE : owns
    USER ||--o{ VOICE_COMMAND : creates
    USER ||--o{ GESTURE_MAPPING : configures
    USER ||--o{ MOTION_MAPPING : configures
    DEVICE ||--o{ DEVICE_DATA : generates
    DEVICE ||--o{ CONTROL_LOG : records
    
    USER {
        string id PK
        string username
        string email
        string role
        datetime created_at
        datetime updated_at
    }
    
    DEVICE {
        string id PK
        string user_id FK
        string name
        string type
        string onenet_product_id
        string onenet_device_name
        boolean is_online
        datetime last_seen
    }
    
    DEVICE_DATA {
        string id PK
        string device_id FK
        float temperature
        float humidity
        boolean led_status
        datetime timestamp
    }
    
    VOICE_COMMAND {
        string id PK
        string user_id FK
        string command_text
        string intent
        json entities
        datetime created_at
    }
    
    GESTURE_MAPPING {
        string id PK
        string user_id FK
        string gesture_type
        string device_action
        json parameters
        float confidence_threshold
    }
    
    MOTION_MAPPING {
        string id PK
        string user_id FK
        string motion_type
        string device_action
        json sensor_pattern
        float accuracy_threshold
    }
    
    CONTROL_LOG {
        string id PK
        string device_id FK
        string control_method
        string action
        json parameters
        boolean success
        datetime timestamp
    }
```

### 6.2 Data Definition Language

**用户表 (users)**

```sql
-- 创建用户表
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin', 'premium')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

**设备表 (devices)**

```sql
-- 创建设备表
CREATE TABLE devices (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    onenet_product_id TEXT NOT NULL,
    onenet_device_name TEXT NOT NULL,
    is_online BOOLEAN DEFAULT FALSE,
    last_seen DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX idx_devices_user_id ON devices(user_id);
CREATE INDEX idx_devices_online ON devices(is_online);
```

**设备数据表 (device\_data)**

```sql
-- 创建设备数据表
CREATE TABLE device_data (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL,
    temperature REAL,
    humidity REAL,
    led_status BOOLEAN,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- 创建索引
CREATE INDEX idx_device_data_device_id ON device_data(device_id);
CREATE INDEX idx_device_data_timestamp ON device_data(timestamp DESC);
```

**语音命令表 (voice\_commands)**

```sql
-- 创建语音命令表
CREATE TABLE voice_commands (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    command_text TEXT NOT NULL,
    intent TEXT,
    entities TEXT, -- JSON格式存储
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX idx_voice_commands_user_id ON voice_commands(user_id);
CREATE INDEX idx_voice_commands_intent ON voice_commands(intent);
```

**手势映射表 (gesture\_mappings)**

```sql
-- 创建手势映射表
CREATE TABLE gesture_mappings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    gesture_type TEXT NOT NULL,
    device_action TEXT NOT NULL,
    parameters TEXT, -- JSON格式存储
    confidence_threshold REAL DEFAULT 0.8,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX idx_gesture_mappings_user_id ON gesture_mappings(user_id);
CREATE INDEX idx_gesture_mappings_gesture ON gesture_mappings(gesture_type);
```

**动作映射表 (motion\_mappings)**

```sql
-- 创建动作映射表
CREATE TABLE motion_mappings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    motion_type TEXT NOT NULL,
    device_action TEXT NOT NULL,
    sensor_pattern TEXT, -- JSON格式存储传感器模式
    accuracy_threshold REAL DEFAULT 0.85,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX idx_motion_mappings_user_id ON motion_mappings(user_id);
CREATE INDEX idx_motion_mappings_motion ON motion_mappings(motion_type);
```

**控制日志表 (control\_logs)**

```sql
-- 创建控制日志表
CREATE TABLE control_logs (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL,
    control_method TEXT NOT NULL, -- 'touch', 'voice', 'gesture', 'motion'
    action TEXT NOT NULL,
    parameters TEXT, -- JSON格式存储
    success BOOLEAN NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- 创建索引
CREATE INDEX idx_control_logs_device_id ON control_logs(device_id);
CREATE INDEX idx_control_logs_timestamp ON control_logs(timestamp DESC);
CREATE INDEX idx_control_logs_method ON control_logs(control_method);
```

**初始化数据**

```sql
-- 插入默认用户
INSERT INTO users (id, username, email, role) VALUES 
('user_001', 'demo_user', 'demo@example.com', 'premium');

-- 插入默认设备
INSERT INTO devices (id, user_id, name, type, onenet_product_id, onenet_device_name, is_online) VALUES 
('device_001', 'user_001', 'STM32智能控制器', 'sensor_controller', 'lR2YZECFrm', 'd1', TRUE);

-- 插入默认手势映射
INSERT INTO gesture_mappings (id, user_id, gesture_type, device_action, parameters) VALUES 
('gesture_001', 'user_001', 'thumbs_up', 'led_on', '{}'),
('gesture_002', 'user_001', 'thumbs_down', 'led_off', '{}'),
('gesture_003', 'user_001', 'open_palm', 'get_status', '{}');

-- 插入默认动作映射
INSERT INTO motion_mappings (id, user_id, motion_type, device_action, sensor_pattern) VALUES 
('motion_001', 'user_001', 'shake', 'led_toggle', '{"pattern": "shake_pattern"}'),
('motion_002', 'user_001', 'tap_twice', 'get_data', '{"pattern": "double_tap"}');
```

