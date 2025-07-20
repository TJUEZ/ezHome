/**
 * 多模态输入接口定义
 * 统一语音、手势、动作等输入方式的接口
 */

// 多模态输入基础接口
export interface IModalInput {
  type: ModalityType;
  confidence: number;
  timestamp: Date;
  data: any;
  metadata?: Record<string, any>;
}

// 模态类型枚举
export enum ModalityType {
  VOICE = "voice",
  GESTURE = "gesture", 
  ACTION = "action",
  TOUCH = "touch",
  EYE_TRACKING = "eye_tracking"
}

// 语音输入接口
export interface VoiceInput extends IModalInput {
  type: ModalityType.VOICE;
  data: {
    transcript: string;
    language: string;
    duration: number;
    audioData?: ArrayBuffer;
  };
}

// 手势输入接口
export interface GestureInput extends IModalInput {
  type: ModalityType.GESTURE;
  data: {
    gestureType: GestureType;
    landmarks?: HandLandmark[];
    boundingBox?: BoundingBox;
    movement?: GestureMovement;
  };
}

// 动作输入接口
export interface ActionInput extends IModalInput {
  type: ModalityType.ACTION;
  data: {
    actionType: ActionType;
    sensorData: SensorData;
    duration: number;
  };
}

// 手势类型枚举
export enum GestureType {
  FINGER_SNAP = "finger_snap",
  POINT = "point",
  SWIPE_LEFT = "swipe_left",
  SWIPE_RIGHT = "swipe_right",
  SWIPE_UP = "swipe_up",
  SWIPE_DOWN = "swipe_down",
  PINCH = "pinch",
  SPREAD = "spread",
  FIST = "fist",
  OPEN_PALM = "open_palm",
  CUSTOM = "custom"
}

// 动作类型枚举
export enum ActionType {
  HEAD_NOD = "head_nod",
  HEAD_SHAKE = "head_shake",
  HEAD_TILT_LEFT = "head_tilt_left",
  HEAD_TILT_RIGHT = "head_tilt_right",
  WRIST_ROTATION = "wrist_rotation",
  ARM_RAISE = "arm_raise",
  CUSTOM = "custom"
}

// 手部关键点接口
export interface HandLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

// 边界框接口
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// 手势运动接口
export interface GestureMovement {
  deltaX: number;
  deltaY: number;
  speed: number;
  direction: string;
  acceleration?: number;
}

// 传感器数据接口
export interface SensorData {
  accelerometer?: {
    x: number;
    y: number;
    z: number;
  };
  gyroscope?: {
    x: number;
    y: number;
    z: number;
  };
  magnetometer?: {
    x: number;
    y: number;
    z: number;
  };
  timestamp: Date;
}

// 语音识别引擎接口
export interface IVoiceRecognitionEngine {
  name: string;
  isAvailable(): boolean;
  
  // 初始化和生命周期
  initialize(config: VoiceConfig): Promise<boolean>;
  start(): Promise<boolean>;
  stop(): Promise<boolean>;
  pause(): Promise<boolean>;
  resume(): Promise<boolean>;
  
  // 配置管理
  setLanguage(language: string): Promise<boolean>;
  setWakeWord(wakeWord: string): Promise<boolean>;
  addCustomCommand(command: string, callback: () => void): Promise<boolean>;
  
  // 事件回调
  onResult(callback: (result: VoiceResult) => void): void;
  onError(callback: (error: Error) => void): void;
  onStart(callback: () => void): void;
  onEnd(callback: () => void): void;
}

// 语音配置接口
export interface VoiceConfig {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
  wakeWord?: string;
  sensitivity?: number;
  timeout?: number;
}

// 语音识别结果接口
export interface VoiceResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
  alternatives?: VoiceAlternative[];
  timestamp: Date;
}

// 语音识别备选结果接口
export interface VoiceAlternative {
  transcript: string;
  confidence: number;
}

// 手势识别引擎接口
export interface IGestureRecognitionEngine {
  name: string;
  isAvailable(): boolean;
  
  // 初始化和生命周期
  initialize(config: GestureConfig): Promise<boolean>;
  start(): Promise<boolean>;
  stop(): Promise<boolean>;
  
  // 手势训练
  trainCustomGesture(name: string, samples: GestureInput[]): Promise<boolean>;
  removeCustomGesture(name: string): Promise<boolean>;
  
  // 配置管理
  setSensitivity(sensitivity: number): Promise<boolean>;
  setDetectionRegion(region: BoundingBox): Promise<boolean>;
  
  // 事件回调
  onGestureDetected(callback: (gesture: GestureResult) => void): void;
  onError(callback: (error: Error) => void): void;
}

// 手势配置接口
export interface GestureConfig {
  sensitivity?: number;
  detectionRegion?: BoundingBox;
  enabledGestures?: GestureType[];
  customGestures?: CustomGesture[];
  minConfidence?: number;
}

// 自定义手势接口
export interface CustomGesture {
  name: string;
  type: GestureType.CUSTOM;
  trainingData: GestureInput[];
  threshold: number;
}

// 手势识别结果接口
export interface GestureResult {
  gestureType: GestureType;
  confidence: number;
  landmarks?: HandLandmark[];
  boundingBox?: BoundingBox;
  timestamp: Date;
}

// 动作识别引擎接口
export interface IActionRecognitionEngine {
  name: string;
  isAvailable(): boolean;
  
  // 初始化和生命周期
  initialize(config: ActionConfig): Promise<boolean>;
  start(): Promise<boolean>;
  stop(): Promise<boolean>;
  
  // 动作训练
  trainCustomAction(name: string, samples: ActionInput[]): Promise<boolean>;
  removeCustomAction(name: string): Promise<boolean>;
  
  // 传感器校准
  calibrateSensors(): Promise<boolean>;
  
  // 事件回调
  onActionDetected(callback: (action: ActionResult) => void): void;
  onError(callback: (error: Error) => void): void;
}

// 动作配置接口
export interface ActionConfig {
  sensitivity?: number;
  enabledActions?: ActionType[];
  customActions?: CustomAction[];
  minConfidence?: number;
  sensorSampleRate?: number;
}

// 自定义动作接口
export interface CustomAction {
  name: string;
  type: ActionType.CUSTOM;
  trainingData: ActionInput[];
  threshold: number;
}

// 动作识别结果接口
export interface ActionResult {
  actionType: ActionType;
  confidence: number;
  sensorData: SensorData;
  duration: number;
  timestamp: Date;
}

// 多模态融合管理器接口
export interface IModalityManager {
  // 输入处理
  processInput(input: IModalInput): Promise<ProcessedInput>;
  processBatchInputs(inputs: IModalInput[]): Promise<ProcessedInput[]>;
  
  // 优先级管理
  setPriority(modality: ModalityType, priority: number): void;
  getPriority(modality: ModalityType): number;
  
  // 冲突解决
  resolveConflict(inputs: IModalInput[]): Promise<IModalInput>;
  
  // 融合策略
  setFusionStrategy(strategy: FusionStrategy): void;
  
  // 事件回调
  onInputProcessed(callback: (input: ProcessedInput) => void): void;
  onConflictDetected(callback: (inputs: IModalInput[]) => void): void;
}

// 处理后的输入接口
export interface ProcessedInput {
  originalInput: IModalInput;
  command?: string;
  parameters?: Record<string, any>;
  confidence: number;
  timestamp: Date;
  processingTime: number;
}

// 融合策略枚举
export enum FusionStrategy {
  PRIORITY_BASED = "priority_based",
  CONFIDENCE_BASED = "confidence_based", 
  WEIGHTED_AVERAGE = "weighted_average",
  MAJORITY_VOTE = "majority_vote",
  CUSTOM = "custom"
}