# Design Document

## Overview

The multi-modal smart home control system is designed as a distributed architecture consisting of three main components:

1. **Wearable Device Application (User Interface)** - Xiaomi Vela JS-based application for smartwatches/bands
2. **Cloud/Router Management Platform (Server)** - Python Flask backend with MQTT broker integration
3. **STM32 Hardware Simulation (Controlled Endpoints)** - ESP32-based device simulators

The system enables users to control smart home devices through multiple interaction modalities including gestures (finger snapping), head movements (nod/shake), and voice commands, with intelligent prioritization and low-latency response times.

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "User Interface Layer"
        WA[Wearable App<br/>Xiaomi Vela JS]
        MA[Mobile App<br/>React/TypeScript]
        WEB[Web Interface<br/>React/TypeScript]
    end

    subgraph "Input Processing Layer"
        GM[Gesture Module<br/>OpenCV + TensorFlow Lite]
        VM[Voice Module<br/>Web Speech API]
        AM[Action Module<br/>Accelerometer/Gyroscope]
        MM[Modality Manager<br/>Priority & Fusion]
    end

    subgraph "Communication Layer"
        WS[WebSocket Server]
        MQTT[MQTT Broker<br/>broker.emqx.io]
        BLE[Bluetooth LE]
        WIFI[WiFi Direct]
    end

    subgraph "Backend Services"
        API[Flask REST API]
        DM[Device Manager]
        HM[Health Monitor]
        CM[Command Processor]
        DB[(Device State DB)]
    end

    subgraph "Hardware Layer"
        STM1[STM32 Light Controller]
        STM2[STM32 AC Controller]
        STM3[STM32 Media Controller]
        SENS[Health Sensors<br/>Accelerometer, Heart Rate]
    end

    WA --> GM
    WA --> VM
    WA --> AM
    MA --> GM
    WEB --> VM

    GM --> MM
    VM --> MM
    AM --> MM

    MM --> WS
    WS --> API
    API --> DM
    API --> HM
    API --> CM

    DM --> MQTT
    MQTT --> STM1
    MQTT --> STM2
    MQTT --> STM3

    WA --> BLE
    BLE --> STM1

    SENS --> WA
    SENS --> HM

    DM --> DB
    HM --> DB
```

### Component Interaction Flow

```mermaid
sequenceDiagram
    participant User
    participant WearableApp
    participant GestureEngine
    participant VoiceEngine
    participant ModalityManager
    participant Backend
    participant MQTT
    participant STM32Device

    User->>WearableApp: Finger snap gesture
    WearableApp->>GestureEngine: Process gesture data
    GestureEngine->>ModalityManager: Gesture recognized (90% confidence)

    User->>WearableApp: "Turn on light" (voice)
    WearableApp->>VoiceEngine: Process voice command
    VoiceEngine->>ModalityManager: Voice command recognized

    ModalityManager->>ModalityManager: Apply priority (Voice > Gesture)
    ModalityManager->>Backend: Send control command
    Backend->>MQTT: Publish device command
    MQTT->>STM32Device: Receive command
    STM32Device->>STM32Device: Execute action
    STM32Device->>MQTT: Publish status update
    MQTT->>Backend: Status received
    Backend->>WearableApp: Update UI status
```

## Components and Interfaces

### 1. Wearable Device Application (Xiaomi Vela JS)

**Technology Stack:**

- Xiaomi Vela JS Framework
- JavaScript/TypeScript
- Canvas API for gesture visualization
- WebRTC for audio processing
- Bluetooth LE for direct device communication

**Core Modules:**

#### Gesture Recognition Module

```javascript
interface GestureRecognizer {
  initialize(): Promise<void>;
  startRecognition(): void;
  stopRecognition(): void;
  onGestureDetected(callback: (gesture: GestureType, confidence: number) => void): void;
  calibrateGesture(gestureType: GestureType): Promise<void>;
}

enum GestureType {
  FINGER_SNAP = 'finger_snap',
  HEAD_NOD = 'head_nod',
  HEAD_SHAKE = 'head_shake',
  CUSTOM_GESTURE = 'custom_gesture'
}
```

#### Voice Control Module

```javascript
interface VoiceController {
  startListening(): Promise<void>;
  stopListening(): void;
  setWakeWord(word: string): void;
  onCommandRecognized(callback: (command: VoiceCommand) => void): void;
  addCustomCommand(command: string, action: DeviceAction): void;
}

interface VoiceCommand {
  command: string;
  confidence: number;
  timestamp: number;
  parameters?: Record<string, any>;
}
```

#### Health Monitoring Module

```javascript
interface HealthMonitor {
  startMonitoring(): void;
  stopMonitoring(): void;
  getSittingDuration(): number;
  getLastHandWashTime(): Date;
  onHealthAlert(callback: (alert: HealthAlert) => void): void;
  triggerHapticFeedback(pattern: HapticPattern): void;
}

interface HealthAlert {
  type: "sitting_reminder" | "handwash_reminder";
  message: string;
  severity: "low" | "medium" | "high";
}
```

### 2. Backend Management Platform

**Technology Stack:**

- Python Flask
- MQTT Client (paho-mqtt)
- WebSocket (Flask-SocketIO)
- SQLite/PostgreSQL for device state
- Redis for caching and session management

**Core Services:**

#### Device Manager

```python
class DeviceManager:
    def __init__(self):
        self.devices = {}
        self.mqtt_client = None

    def register_device(self, device_info: DeviceInfo) -> bool:
        """Register a new device in the system"""
        pass

    def control_device(self, device_id: str, action: DeviceAction) -> CommandResult:
        """Send control command to device"""
        pass

    def get_device_status(self, device_id: str) -> DeviceStatus:
        """Get current device status"""
        pass

    def update_device_status(self, device_id: str, status: DeviceStatus):
        """Update device status from MQTT feedback"""
        pass
```

#### Modality Manager

```python
class ModalityManager:
    PRIORITY_ORDER = ['voice', 'gesture', 'action']

    def process_input(self, inputs: List[ModalInput]) -> DeviceCommand:
        """Process multiple modal inputs and determine final command"""
        # Apply priority rules
        # Resolve conflicts
        # Generate unified command
        pass

    def set_user_preferences(self, user_id: str, preferences: UserPreferences):
        """Configure user-specific modality preferences"""
        pass
```

#### Health Service

```python
class HealthService:
    def __init__(self):
        self.user_sessions = {}

    def track_sitting_time(self, user_id: str, sensor_data: SensorData):
        """Track user sitting duration"""
        pass

    def detect_handwash_need(self, user_id: str, context: ContextData) -> bool:
        """Determine if handwash reminder is needed"""
        pass

    def send_health_reminder(self, user_id: str, reminder_type: str):
        """Send health reminder to user device"""
        pass
```

### 3. STM32 Hardware Simulation

**Technology Stack:**

- ESP32 (STM32-compatible)
- FreeRTOS
- ESP-IDF Framework
- MQTT Client
- GPIO Control
- Sensor Integration

**Device Types:**

#### Smart Light Controller

```c
typedef struct {
    char device_id[32];
    char room_id[32];
    bool status;
    uint8_t brightness;
    uint32_t color;
    uint64_t last_updated;
} light_device_t;

void light_control_init(void);
void light_set_status(bool on);
void light_set_brightness(uint8_t level);
void light_set_color(uint32_t rgb);
void light_publish_status(void);
```

#### Air Conditioner Controller

```c
typedef struct {
    char device_id[32];
    char room_id[32];
    bool status;
    float target_temperature;
    float current_temperature;
    ac_mode_t mode;
    uint64_t last_updated;
} ac_device_t;

void ac_control_init(void);
void ac_set_status(bool on);
void ac_set_temperature(float temp);
void ac_set_mode(ac_mode_t mode);
float ac_read_temperature(void);
```

## Data Models

### Device Information Model

```typescript
interface DeviceInfo {
  id: string;
  name: string;
  type: DeviceType;
  room: string;
  capabilities: DeviceCapability[];
  status: DeviceStatus;
  lastUpdated: Date;
  connectionType: "mqtt" | "bluetooth" | "wifi";
}

enum DeviceType {
  LIGHT = "light",
  AIR_CONDITIONER = "air_conditioner",
  MEDIA_PLAYER = "media_player",
  CURTAIN = "curtain",
  SOCKET = "socket",
}

interface DeviceCapability {
  name: string;
  type: "boolean" | "number" | "string" | "enum";
  range?: [number, number];
  options?: string[];
}
```

### User Interaction Model

```typescript
interface UserInteraction {
  id: string;
  userId: string;
  timestamp: Date;
  modality: "voice" | "gesture" | "action";
  input: ModalInput;
  confidence: number;
  result: InteractionResult;
  responseTime: number;
}

interface ModalInput {
  type: string;
  data: any;
  metadata: {
    deviceId: string;
    location: string;
    context: string;
  };
}
```

### Health Monitoring Model

```typescript
interface HealthData {
  userId: string;
  timestamp: Date;
  sittingDuration: number; // minutes
  lastHandWash: Date;
  heartRate?: number;
  steps?: number;
  alerts: HealthAlert[];
}

interface UserPreferences {
  userId: string;
  modalityPriority: string[];
  customGestures: CustomGesture[];
  customVoiceCommands: CustomVoiceCommand[];
  healthSettings: HealthSettings;
}
```

## Error Handling

### Communication Error Handling

1. **MQTT Connection Failures**

   - Automatic reconnection with exponential backoff
   - Command queuing during disconnection
   - Fallback to alternative communication protocols

2. **Device Unresponsive**

   - Timeout detection (5 seconds)
   - Retry mechanism (up to 3 attempts)
   - User notification of device status

3. **Recognition Failures**
   - Confidence threshold validation
   - Alternative modality suggestion
   - User feedback collection for improvement

### Data Validation

```python
class InputValidator:
    @staticmethod
    def validate_gesture_data(data: dict) -> ValidationResult:
        """Validate gesture recognition data"""
        required_fields = ['type', 'confidence', 'timestamp']
        # Validation logic
        pass

    @staticmethod
    def validate_voice_command(command: str) -> ValidationResult:
        """Validate voice command format and content"""
        # Command parsing and validation
        pass

    @staticmethod
    def validate_device_command(command: DeviceCommand) -> ValidationResult:
        """Validate device control command"""
        # Device capability checking
        pass
```

## Testing Strategy

### Unit Testing

1. **Gesture Recognition Testing**

   - Mock sensor data generation
   - Accuracy measurement across different conditions
   - Performance benchmarking

2. **Voice Command Testing**

   - Audio sample processing
   - Natural language understanding validation
   - Response time measurement

3. **Device Communication Testing**
   - MQTT message validation
   - Protocol switching scenarios
   - Error condition simulation

### Integration Testing

1. **End-to-End Workflow Testing**

   - Complete user interaction flows
   - Multi-modal input scenarios
   - Cross-device synchronization

2. **Performance Testing**

   - Response time validation (<500ms for voice)
   - Gesture recognition accuracy (≥90%)
   - System stability under load

3. **Hardware Integration Testing**
   - STM32 device simulation
   - Communication protocol validation
   - Real-time status synchronization

### User Acceptance Testing

1. **Usability Testing**

   - User interface evaluation
   - Interaction method effectiveness
   - Learning curve assessment

2. **Accessibility Testing**
   - Multi-modal accessibility
   - Alternative input methods
   - User customization validation

### Testing Framework

```python
class SystemTestFramework:
    def __init__(self):
        self.mock_devices = []
        self.test_scenarios = []

    def setup_test_environment(self):
        """Initialize test environment with mock devices"""
        pass

    def run_gesture_accuracy_test(self) -> TestResult:
        """Test gesture recognition accuracy"""
        pass

    def run_voice_response_time_test(self) -> TestResult:
        """Test voice command response time"""
        pass

    def run_multi_modal_integration_test(self) -> TestResult:
        """Test multi-modal input integration"""
        pass
```

## Security Considerations

### Authentication and Authorization

- Device registration with secure tokens
- User authentication for wearable apps
- Role-based access control for device management

### Communication Security

- MQTT over TLS for secure messaging
- Bluetooth LE encryption for direct device communication
- API endpoint protection with JWT tokens

### Data Privacy

- Local processing for sensitive health data
- Encrypted storage of user preferences
- Minimal data collection and retention policies

## Performance Optimization

### Low Latency Design

- Local gesture processing on wearable devices
- Edge computing for voice recognition
- Direct Bluetooth communication for critical commands
- MQTT QoS optimization for reliable delivery

### Resource Management

- Efficient memory usage on constrained devices
- Battery optimization for wearable applications
- CPU usage optimization for real-time processing

### Scalability Considerations

- Horizontal scaling for backend services
- Device connection pooling
- Load balancing for MQTT broker
- Caching strategies for frequently accessed data
