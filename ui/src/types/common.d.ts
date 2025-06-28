// 通用类型定义

// 设备相关类型
export interface Device {
  id: string;
  name: string;
  type: 'light' | 'ac' | 'air_conditioner' | 'curtain' | 'fan' | 'socket';
  roomId: string;
  status: boolean;
  value?: number;
  createdAt: string;
  last_updated?: number;
}

export interface Room {
  id: string;
  name: string;
  createdAt: string;
}

// 语音服务相关类型
export interface VoiceDebugInfo {
  isListening: boolean;
  transcript: string;
  lastCommand: string;
  status: string;
  engine: string;
  error?: string;
  isWakeWordActive?: boolean;
}

export interface VoiceCommand {
  action: string;
  value?: string | number;
  deviceId?: string;
  roomId?: string;
}

// 回调函数类型
export type ControlDeviceCallback = (deviceId: string, action: string, value?: string | number) => void;
export type DebugUpdateCallback = (debugInfo: VoiceDebugInfo) => void;
export type ErrorCallback = (error: string) => void;

// 语音引擎接口
export interface VoiceEngine {
  name: string;
  isAvailable(): boolean;
  initialize(): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  setCallbacks(callbacks: {
    onResult: (transcript: string) => void;
    onError: ErrorCallback;
  }): void;
}

// 手势识别相关类型
export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandResults {
  multiHandLandmarks: HandLandmark[][];
  multiHandedness: Array<{ label: string; score: number }>;
}

export interface GestureMovement {
  deltaX: number;
  deltaY: number;
  speed: number;
  direction: string;
}

// Annyang 相关类型
declare global {
  interface Window {
    annyang?: {
      addCommands(commands: Record<string, () => void>): void;
      start(): void;
      abort(): void;
      pause(): void;
      resume(): void;
      addCallback(event: string, callback: (error?: any) => void): void;
      removeCommands(): void;
      setLanguage(language: string): void;
    };
  }
}