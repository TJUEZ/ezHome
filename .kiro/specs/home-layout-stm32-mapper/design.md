# Design Document

## Overview

基于现有的 STM32 模拟器，我们将增强其功能，创建一个更直观、功能更完善的家庭布局到 STM32 硬件映射工具。系统采用左右分屏设计，左侧为交互式家庭平面图编辑器，右侧为实时 STM32 硬件可视化面板。用户可以通过拖拽方式在平面图上布置家电，系统会自动在右侧生成对应的 STM32 开发板硬件配置，并提供完整的 C 代码下载功能。

## Architecture

### 系统架构图

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[Home Layout Editor] --> B[STM32 Hardware Visualizer]
        A --> C[Device Control Panel]
        B --> C
    end

    subgraph "Backend Layer"
        D[Flask Web Server] --> E[Socket.IO Handler]
        E --> F[Layout Manager]
        E --> G[STM32 Device Manager]
        E --> H[Code Generator]
    end

    subgraph "Data Layer"
        I[Layout Storage]
        J[Device State Storage]
        K[Code Templates]
    end

    A --> E
    B --> E
    C --> E
    F --> I
    G --> J
    H --> K
```

### 技术栈

- **前端**: HTML5 Canvas, JavaScript ES6+, Socket.IO Client, CSS3
- **后端**: Python Flask, Flask-SocketIO, JSON 文件存储
- **实时通信**: WebSocket (Socket.IO)
- **代码生成**: Jinja2 模板引擎 + STM32 HAL 库

## Components and Interfaces

### 1. 前端组件

#### 1.1 HomeLayoutEditor

```javascript
class HomeLayoutEditor {
    // 核心功能
    - renderCanvas()           // 渲染家庭平面图画布
    - addRoom(roomData)        // 添加房间
    - addAppliance(appData)    // 添加家电
    - handleDragDrop()         // 处理拖拽操作
    - showContextMenu()        // 显示右键菜单

    // 交互功能
    - selectTool(toolType)     // 选择工具（房间/家电/选择）
    - highlightElement()       // 高亮显示元素
    - showTooltip()           // 显示详细信息提示
}
```

#### 1.2 STM32HardwareVisualizer

```javascript
class STM32HardwareVisualizer {
    // 硬件渲染
    - renderSTM32Board()       // 渲染STM32开发板
    - renderComponents()       // 渲染硬件组件（LED、数码管等）
    - updateComponentState()   // 更新组件状态
    - showConnectionLines()    // 显示连接线

    // 交互功能
    - highlightComponent()     // 高亮硬件组件
    - showComponentInfo()      // 显示组件详细信息
    - linkToAppliance()        // 关联到对应家电
}
```

#### 1.3 DeviceControlPanel

```javascript
class DeviceControlPanel {
    // 控制功能
    - generateControls()       // 根据设备类型生成控制界面
    - sendControlCommand()     // 发送控制命令
    - updateControlState()     // 更新控制状态

    // 设备管理
    - showDeviceList()         // 显示设备列表
    - filterDevicesByRoom()    // 按房间筛选设备
}
```

### 2. 后端组件

#### 2.1 LayoutManager

```python
class LayoutManager:
    def __init__(self):
        self.layouts = {}
        self.current_layout = None

    def save_layout(self, name: str, layout_data: dict) -> bool
    def load_layout(self, name: str) -> dict
    def delete_layout(self, name: str) -> bool
    def list_layouts(self) -> list
    def validate_layout(self, layout_data: dict) -> bool
```

#### 2.2 STM32DeviceManager

```python
class STM32DeviceManager:
    def __init__(self):
        self.devices = {}
        self.device_states = {}

    def create_device(self, appliance_data: dict) -> str
    def update_device_state(self, device_id: str, state: dict)
    def get_device_components(self, device_id: str) -> list
    def assign_hardware_pins(self, device_type: str) -> dict
    def generate_device_mapping(self) -> dict
```

#### 2.3 CodeGenerator

```python
class CodeGenerator:
    def __init__(self):
        self.templates = {}
        self.load_templates()

    def generate_device_code(self, device_id: str) -> str
    def generate_project_code(self, layout_data: dict) -> dict
    def create_makefile(self, devices: list) -> str
    def create_main_file(self, devices: list) -> str
    def package_code_files(self, code_files: dict) -> bytes
```

## Data Models

### 1. 家庭布局数据模型

```python
# Room Model
class Room:
    id: str              # 唯一标识符
    name: str            # 房间名称
    x: int               # X坐标
    y: int               # Y坐标
    width: int           # 宽度
    height: int          # 高度
    color: str           # 显示颜色
    created_at: datetime # 创建时间

# Appliance Model
class Appliance:
    id: str              # 唯一标识符
    name: str            # 家电名称
    type: str            # 家电类型 (light, air_conditioner, fan, tv, etc.)
    room_id: str         # 所属房间ID
    room_name: str       # 所属房间名称
    x: int               # X坐标
    y: int               # Y坐标
    status: str          # 当前状态 (on/off)
    properties: dict     # 扩展属性
    created_at: datetime # 创建时间

# Layout Model
class Layout:
    name: str            # 布局名称
    rooms: List[Room]    # 房间列表
    appliances: List[Appliance]  # 家电列表
    saved_at: datetime   # 保存时间
    version: str         # 版本号
```

### 2. STM32 硬件数据模型

```python
# STM32 Component Model
class STM32Component:
    type: str            # 组件类型 (led, 7segment, button, etc.)
    pin: str             # GPIO引脚
    color: str           # LED颜色 (仅LED组件)
    state: str           # 当前状态
    label: str           # 显示标签
    value: str           # 当前值 (仅显示组件)

# STM32 Device Model
class STM32Device:
    id: str              # 设备ID
    appliance_id: str    # 对应家电ID
    appliance_name: str  # 对应家电名称
    appliance_type: str  # 对应家电类型
    room_name: str       # 所属房间
    components: List[STM32Component]  # 硬件组件列表
    code_template: str   # 代码模板
    pin_assignments: dict # 引脚分配
```

### 3. 设备控制数据模型

```python
# Control Command Model
class ControlCommand:
    device_id: str       # 目标设备ID
    command_type: str    # 命令类型 (power, brightness, temperature, etc.)
    value: Any           # 命令值
    timestamp: datetime  # 时间戳

# Device State Model
class DeviceState:
    device_id: str       # 设备ID
    status: str          # 设备状态
    properties: dict     # 状态属性
    last_update: datetime # 最后更新时间
```

## Error Handling

### 1. 前端错误处理

```javascript
class ErrorHandler {
  // 网络错误处理
  handleNetworkError(error) {
    this.showNotification("网络连接错误，请检查网络设置", "error");
    this.enableOfflineMode();
  }

  // 操作错误处理
  handleOperationError(operation, error) {
    const errorMessages = {
      add_room: "添加房间失败，请检查房间信息",
      add_appliance: "添加家电失败，请先添加房间",
      save_layout: "保存布局失败，请检查存储空间",
      load_layout: "加载布局失败，布局文件可能已损坏",
    };

    this.showNotification(errorMessages[operation] || "操作失败", "error");
  }

  // 验证错误处理
  handleValidationError(field, message) {
    this.highlightField(field);
    this.showFieldError(field, message);
  }
}
```

### 2. 后端错误处理

```python
class ErrorHandler:
    @staticmethod
    def handle_layout_error(error_type: str, details: str):
        error_responses = {
            'invalid_data': {'error': 'Invalid layout data', 'code': 400},
            'not_found': {'error': 'Layout not found', 'code': 404},
            'save_failed': {'error': 'Failed to save layout', 'code': 500},
            'load_failed': {'error': 'Failed to load layout', 'code': 500}
        }
        return error_responses.get(error_type, {'error': 'Unknown error', 'code': 500})

    @staticmethod
    def handle_device_error(error_type: str, device_id: str):
        return {
            'error': f'Device operation failed: {error_type}',
            'device_id': device_id,
            'timestamp': datetime.now().isoformat()
        }
```

## Testing Strategy

### 1. 单元测试

```python
# 后端单元测试
class TestLayoutManager(unittest.TestCase):
    def test_save_layout(self):
        # 测试布局保存功能
        pass

    def test_load_layout(self):
        # 测试布局加载功能
        pass

    def test_validate_layout(self):
        # 测试布局验证功能
        pass

class TestSTM32DeviceManager(unittest.TestCase):
    def test_create_device(self):
        # 测试设备创建功能
        pass

    def test_assign_pins(self):
        # 测试引脚分配功能
        pass

class TestCodeGenerator(unittest.TestCase):
    def test_generate_device_code(self):
        # 测试代码生成功能
        pass
```

### 2. 前端测试

```javascript
// 前端单元测试 (Jest)
describe("HomeLayoutEditor", () => {
  test("should add room correctly", () => {
    // 测试房间添加功能
  });

  test("should handle drag and drop", () => {
    // 测试拖拽功能
  });
});

describe("STM32HardwareVisualizer", () => {
  test("should render STM32 board", () => {
    // 测试STM32板渲染
  });

  test("should update component states", () => {
    // 测试组件状态更新
  });
});
```

### 3. 集成测试

```python
class TestIntegration(unittest.TestCase):
    def test_end_to_end_workflow(self):
        """测试完整的用户工作流程"""
        # 1. 创建房间
        # 2. 添加家电
        # 3. 生成STM32设备
        # 4. 控制设备
        # 5. 保存布局
        # 6. 下载代码
        pass

    def test_real_time_sync(self):
        """测试实时同步功能"""
        # 测试前后端数据同步
        pass
```

### 4. 用户体验测试

- **响应性测试**: 确保界面操作响应时间 < 100ms
- **兼容性测试**: 测试不同浏览器和设备的兼容性
- **可用性测试**: 测试用户操作流程的直观性
- **性能测试**: 测试大量设备时的性能表现

### 5. 代码质量测试

```python
# 代码生成质量测试
class TestCodeQuality(unittest.TestCase):
    def test_generated_code_syntax(self):
        """测试生成代码的语法正确性"""
        pass

    def test_generated_code_compilation(self):
        """测试生成代码的编译能力"""
        pass

    def test_pin_assignment_conflicts(self):
        """测试引脚分配冲突检测"""
        pass
```

## 增强功能设计

### 1. 智能引脚分配算法

```python
class PinAssignmentManager:
    def __init__(self):
        self.available_pins = {
            'digital': ['GPIO2', 'GPIO4', 'GPIO5', 'GPIO12', 'GPIO13', 'GPIO14', 'GPIO15'],
            'analog': ['A0', 'A1', 'A2', 'A3'],
            'pwm': ['GPIO16', 'GPIO17', 'GPIO18', 'GPIO19'],
            'i2c': ['GPIO21', 'GPIO22'],
            'spi': ['GPIO23', 'GPIO24', 'GPIO25', 'GPIO26']
        }
        self.assigned_pins = {}

    def assign_pins_for_device(self, device_type: str, device_id: str) -> dict:
        """智能分配引脚，避免冲突"""
        pin_requirements = self.get_pin_requirements(device_type)
        assigned = {}

        for component, pin_type in pin_requirements.items():
            available = [p for p in self.available_pins[pin_type]
                        if p not in self.assigned_pins.values()]
            if available:
                pin = available[0]
                assigned[component] = pin
                self.assigned_pins[f"{device_id}_{component}"] = pin

        return assigned
```

### 2. 代码优化和模块化

```python
class OptimizedCodeGenerator:
    def generate_optimized_code(self, devices: list) -> dict:
        """生成优化的STM32代码"""
        code_files = {
            'main.c': self.generate_main_file(devices),
            'devices.h': self.generate_device_headers(devices),
            'devices.c': self.generate_device_implementations(devices),
            'config.h': self.generate_config_file(devices),
            'Makefile': self.generate_makefile(devices)
        }

        return code_files

    def generate_main_file(self, devices: list) -> str:
        """生成主文件，包含MQTT集成和设备管理"""
        template = """
#include "main.h"
#include "devices.h"
#include "mqtt_client.h"

// Device instances
{% for device in devices %}
{{ device.type }}_t {{ device.name|lower }}_device;
{% endfor %}

int main(void) {
    // System initialization
    HAL_Init();
    SystemClock_Config();

    // Initialize all devices
    {% for device in devices %}
    {{ device.type }}_init(&{{ device.name|lower }}_device);
    {% endfor %}

    // Initialize MQTT
    mqtt_init();

    // Main loop
    while (1) {
        // Handle MQTT messages
        mqtt_loop();

        // Update device states
        {% for device in devices %}
        {{ device.type }}_update(&{{ device.name|lower }}_device);
        {% endfor %}

        HAL_Delay(100);
    }
}
        """
        return self.render_template(template, devices=devices)
```

### 3. 实时状态同步

```javascript
class RealTimeSync {
  constructor(socket) {
    this.socket = socket;
    this.syncQueue = [];
    this.isOnline = true;
  }

  syncDeviceState(deviceId, state) {
    const syncData = {
      device_id: deviceId,
      state: state,
      timestamp: Date.now(),
    };

    if (this.isOnline) {
      this.socket.emit("sync_device_state", syncData);
    } else {
      this.syncQueue.push(syncData);
    }
  }

  handleReconnect() {
    // 重连后同步离线期间的状态变化
    this.syncQueue.forEach((data) => {
      this.socket.emit("sync_device_state", data);
    });
    this.syncQueue = [];
  }
}
```
