# Design Document

## Overview

The Smart IoT Mini Program Migration project transforms the existing web-based smart-iot-app into a WeChat Mini Program while preserving all core functionality. The design leverages WeChat Mini Program's native APIs for voice recognition, camera access, and device motion, while maintaining the intelligent control management system that prioritizes different interaction modes.

The architecture follows WeChat Mini Program best practices with TypeScript support, component-based design, and proper state management. The system maintains the same OneNet platform integration for STM32 device control while adapting the user interface and interaction patterns to the mobile-first Mini Program environment.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "WeChat Mini Program"
        UI[User Interface Layer]
        SM[Smart Control Manager]
        API[API Service Layer]
        UTILS[Utility Services]
    end

    subgraph "Recognition Modules"
        VOICE[Voice Recognition]
        GESTURE[Gesture Recognition]
        MOTION[Motion Recognition]
    end

    subgraph "WeChat APIs"
        WX_VOICE[wx.createRecorderManager]
        WX_CAMERA[wx.createCameraContext]
        WX_MOTION[wx.onAccelerometerChange]
        WX_HTTP[wx.request]
    end

    subgraph "External Services"
        ONENET[OneNet IoT Platform]
        STM32[STM32 Device]
    end

    UI --> SM
    SM --> VOICE
    SM --> GESTURE
    SM --> MOTION

    VOICE --> WX_VOICE
    GESTURE --> WX_CAMERA
    MOTION --> WX_MOTION

    API --> WX_HTTP
    API --> ONENET
    ONENET --> STM32
```

### Component Architecture

```mermaid
graph TB
    subgraph "Pages"
        INDEX[index - Main Control]
        SETTINGS[settings - Configuration]
        LOGS[logs - Activity History]
    end

    subgraph "Components"
        DEVICE_STATUS[device-status]
        CONTROL_PANEL[control-panel]
        VOICE_CTRL[voice-control]
        GESTURE_CTRL[gesture-control]
        MOTION_CTRL[motion-control]
        STATUS_CARD[status-card]
    end

    subgraph "Services"
        SMART_MGR[SmartControlManager]
        API_SVC[ApiService]
        AUTH_SVC[AuthService]
        STORAGE_SVC[StorageService]
    end

    INDEX --> DEVICE_STATUS
    INDEX --> CONTROL_PANEL
    CONTROL_PANEL --> VOICE_CTRL
    CONTROL_PANEL --> GESTURE_CTRL
    CONTROL_PANEL --> MOTION_CTRL

    DEVICE_STATUS --> STATUS_CARD

    VOICE_CTRL --> SMART_MGR
    GESTURE_CTRL --> SMART_MGR
    MOTION_CTRL --> SMART_MGR

    SMART_MGR --> API_SVC
    API_SVC --> AUTH_SVC
    API_SVC --> STORAGE_SVC
```

## Components and Interfaces

### Core Services

#### SmartControlManager

```typescript
interface SmartControlManager {
  // Initialization
  init(): Promise<void>;

  // Recognition Control
  startRecognition(type: 'voice' | 'gesture' | 'motion'): Promise<boolean>;
  stopRecognition(type: 'voice' | 'gesture' | 'motion'): void;
  pauseOtherRecognitions(activeType: string): void;
  resumeOtherRecognitions(activeType: string): void;

  // Status Management
  getStatus(): ControlStatus;
  updateActivity(type: string): void;

  // Command Execution
  executeCommand(command: string, source: string): void;
}

interface ControlStatus {
  initialized: boolean;
  active: {
    voice: boolean;
    gesture: boolean;
    motion: boolean;
  };
  priority: string[];
  errorCounts: Record<string, number>;
  lastActivity: Record<string, number>;
}
```

#### ApiService

```typescript
interface ApiService {
  // Device Control
  fetchDeviceData(): Promise<DeviceData>;
  controlLED(state: boolean): Promise<void>;

  // Authentication
  generateToken(): Promise<string>;
  refreshToken(): Promise<string>;

  // Error Handling
  handleApiError(error: any): void;
  retryRequest(request: () => Promise<any>, maxRetries: number): Promise<any>;
}

interface DeviceData {
  temperature: number | string;
  humidity: number | string;
  led: boolean;
  timestamp: number;
}
```

### Recognition Modules

#### Voice Recognition

```typescript
interface VoiceRecognition {
  // WeChat API Integration
  startListening(): Promise<void>;
  stopListening(): void;

  // Command Processing
  processVoiceResult(result: string): void;
  executeVoiceCommand(command: string): void;

  // Status Management
  updateStatus(message: string, type: string): void;
  handleError(error: any): void;
}
```

#### Gesture Recognition

```typescript
interface GestureRecognition {
  // Camera Integration
  initCamera(): Promise<void>;
  startDetection(): Promise<void>;
  stopDetection(): void;

  // Gesture Processing
  processFrame(frame: ImageData): void;
  detectGesture(landmarks: any[]): string | null;
  executeGestureCommand(gesture: string): void;

  // Training System
  startTraining(gestureType: string): void;
  recordGesture(): void;
  finishTraining(): void;
}
```

#### Motion Recognition

```typescript
interface MotionRecognition {
  // Sensor Integration
  startSensorMonitoring(): Promise<void>;
  stopSensorMonitoring(): void;

  // Motion Detection
  processMotionData(data: AccelerometerData): void;
  detectMotionPattern(history: MotionData[]): string | null;
  executeMotionCommand(motion: string): void;

  // Calibration
  calibrateSensors(): Promise<void>;
  updateThresholds(thresholds: MotionThresholds): void;
}
```

### UI Components

#### Device Status Component

```typescript
interface DeviceStatusComponent {
  data: {
    temperature: string;
    humidity: string;
    ledState: boolean;
    connectionStatus: 'connected' | 'disconnected' | 'connecting';
    lastUpdate: string;
  };

  methods: {
    refreshData(): void;
    toggleLED(): void;
    updateDisplay(): void;
  };
}
```

#### Control Panel Component

```typescript
interface ControlPanelComponent {
  data: {
    smartControlStatus: string;
    recognitionStates: {
      voice: boolean;
      gesture: boolean;
      motion: boolean;
    };
  };

  methods: {
    toggleRecognition(type: string): void;
    showTrainingModal(): void;
    updateControlStatus(): void;
  };
}
```

## Data Models

### Device State Model

```typescript
interface DeviceState {
  temperature: number | string;
  humidity: number | string;
  led: boolean;
  lastUpdate: Date;
  connectionStatus: 'connected' | 'disconnected' | 'connecting';
}
```

### Recognition State Model

```typescript
interface RecognitionState {
  voice: {
    active: boolean;
    status: string;
    lastCommand: string;
    errorCount: number;
  };
  gesture: {
    active: boolean;
    status: string;
    lastGesture: string;
    cameraReady: boolean;
    trainingMode: boolean;
  };
  motion: {
    active: boolean;
    status: string;
    lastMotion: string;
    sensorData: {
      x: number;
      y: number;
      z: number;
    };
  };
}
```

### Configuration Model

```typescript
interface AppConfig {
  oneNet: {
    authorKey: string;
    version: string;
    userId: string;
    productId: string;
    deviceName: string;
  };
  recognition: {
    voiceTimeout: number;
    gestureThreshold: number;
    motionThreshold: number;
    debounceTime: number;
  };
  ui: {
    refreshInterval: number;
    animationDuration: number;
    theme: 'light' | 'dark';
  };
}
```

## Error Handling

### Error Classification System

```typescript
enum ErrorType {
  NETWORK = 'network',
  PERMISSION = 'permission',
  API = 'api',
  RECOGNITION = 'recognition',
  DEVICE = 'device',
  UNKNOWN = 'unknown',
}

interface ErrorHandler {
  classifyError(error: any): ErrorType;
  handleError(error: any, context: string): void;
  showUserFriendlyMessage(errorType: ErrorType): void;
  retryOperation(
    operation: () => Promise<any>,
    maxRetries: number
  ): Promise<any>;
}
```

### Recovery Strategies

- **Network Errors**: Exponential backoff retry with offline mode
- **Permission Errors**: Guide user through permission granting process
- **API Errors**: Token refresh and request retry
- **Recognition Errors**: Automatic restart with error counting
- **Device Errors**: Connection status monitoring and reconnection

## Testing Strategy

### Unit Testing

- **Services**: Mock WeChat APIs and test business logic
- **Components**: Test component state management and user interactions
- **Utilities**: Test helper functions and data transformations

### Integration Testing

- **API Integration**: Test OneNet platform communication
- **Recognition Systems**: Test multi-modal interaction coordination
- **Error Handling**: Test error scenarios and recovery mechanisms

### User Acceptance Testing

- **Voice Commands**: Test all supported voice commands
- **Gesture Recognition**: Test gesture detection accuracy
- **Motion Controls**: Test device motion responsiveness
- **Device Control**: Test LED control and data refresh functionality

### WeChat Mini Program Testing

- **Simulator Testing**: Test in WeChat Developer Tools
- **Real Device Testing**: Test on actual mobile devices
- **Performance Testing**: Monitor memory usage and response times
- **Compatibility Testing**: Test across different WeChat versions

## Security Considerations

### Authentication Security

- Secure token generation and storage
- Token refresh mechanism
- API request signing and validation

### Permission Management

- Proper permission request flow
- Graceful handling of permission denials
- User education about required permissions

### Data Protection

- Secure storage of sensitive configuration
- Encrypted communication with IoT platform
- No sensitive data logging

## Performance Optimization

### Resource Management

- Efficient camera resource usage
- Proper cleanup of recognition services
- Memory leak prevention

### Network Optimization

- Request batching and caching
- Offline capability for basic functions
- Optimized payload sizes

### UI Performance

- Smooth animations and transitions
- Efficient list rendering
- Proper image optimization

## WeChat Mini Program Specific Considerations

### API Limitations

- Voice recognition session limits
- Camera access restrictions
- Network request limitations

### Platform Integration

- WeChat sharing capabilities
- Mini Program lifecycle management
- Platform-specific UI guidelines

### Deployment Requirements

- Code size optimization
- Asset compression
- Review process compliance
