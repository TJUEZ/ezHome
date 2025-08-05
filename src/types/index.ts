// 设备类型定义
export type DeviceType = 'light' | 'sensor' | 'camera' | 'speaker' | 'display' | 'other' | 'led' | 'switch' | 'dimmer' | 'air_conditioner' | 'fan';

// OneNet设备配置
export interface OneNetDeviceConfig {
  author_key: string;  // 用户密钥
  user_id: string;     // 用户ID
  product_id: string;  // 产品ID
  device_name: string; // 设备名称
  version?: string;   // API版本
}

// 设备相关类型定义
export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  status: 'online' | 'offline';
  value?: number | boolean | string;
  lastUpdate: Date;
  topic: string;
  description?: string;
  lastSeen?: Date;
  isConnected: boolean;
  capabilities?: string[];
  brightness?: number;
  // OneNet相关配置
  oneNetConfig?: OneNetDeviceConfig;
  isOneNetDevice?: boolean;
}

// 传感器数据类型
export interface SensorData {
  temperature: number;
  humidity: number;
  timestamp: Date;
}

// MQTT消息类型
export interface MQTTMessage {
  topic: string;
  payload: any;
  timestamp: Date;
}

// 语音识别结果类型
export interface VoiceRecognitionResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
  timestamp: Date;
}

// 手势识别结果类型
export interface GestureRecognitionResult {
  gesture: string;
  confidence: number;
  landmarks?: Array<{x: number; y: number; z: number}>;
  timestamp?: Date;
}

// 动作识别结果类型
export interface MotionRecognitionResult {
  action: string;
  confidence: number;
  accelerometer: {x: number; y: number; z: number};
  timestamp?: Date;
}

// AI处理结果类型
export interface AIProcessingResult {
  intent: string;
  action: string;
  deviceId?: string;
  deviceType?: string;
  entities: Record<string, any>;
  confidence: number;
  originalText: string;
}

// 应用状态类型
export interface AppState {
  devices: Device[];
  sensorData: SensorData;
  isConnected: boolean;
  currentPage: string;
  aiEnabled: boolean;
}

// 用户偏好设置类型
export interface UserPreferences {
  voiceEnabled: boolean;
  gestureEnabled: boolean;
  motionEnabled: boolean;
  theme: 'light' | 'dark';
  language: 'zh' | 'en';
  motionSensitivity?: number;
  gestureSensitivity?: number;
  voiceFeedback?: boolean;
  speechRate?: number;
  volume?: number;
}

// 平台类型
export type Platform = 'web' | 'mobile' | 'desktop' | 'wearable';

// 控制命令类型
export interface ControlCommand {
  deviceId: string;
  action: string;
  value?: any;
  source: 'voice' | 'gesture' | 'motion' | 'manual';
}