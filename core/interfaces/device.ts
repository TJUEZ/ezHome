/**
 * 统一设备控制接口和数据模型
 * 定义系统中所有设备相关的核心接口
 */

// 基础设备信息接口
export interface DeviceInfo {
  id: string;
  name: string;
  type: DeviceType;
  room: string;
  roomId: string;
  capabilities: DeviceCapability[];
  status: DeviceStatus;
  lastUpdated: Date;
  connectionType: ConnectionType;
  metadata?: Record<string, any>;
}

// 设备类型枚举
export enum DeviceType {
  LIGHT = "light",
  AIR_CONDITIONER = "air_conditioner", 
  AC = "ac", // 兼容现有代码
  MEDIA_PLAYER = "media_player",
  CURTAIN = "curtain",
  SOCKET = "socket",
  FAN = "fan",
  SENSOR = "sensor"
}

// 连接类型枚举
export enum ConnectionType {
  MQTT = "mqtt",
  BLUETOOTH = "bluetooth", 
  WIFI = "wifi",
  WEBSOCKET = "websocket"
}

// 设备能力接口
export interface DeviceCapability {
  name: string;
  type: "boolean" | "number" | "string" | "enum";
  range?: [number, number];
  options?: string[];
  unit?: string;
  readonly?: boolean;
}

// 设备状态接口
export interface DeviceStatus {
  online: boolean;
  power: boolean;
  properties: Record<string, any>;
  lastSeen: Date;
  errorCode?: string;
  errorMessage?: string;
}

// 设备控制命令接口
export interface DeviceCommand {
  deviceId: string;
  action: string;
  value?: any;
  timestamp: number;
  source: CommandSource;
  priority: CommandPriority;
}

// 命令来源枚举
export enum CommandSource {
  VOICE = "voice",
  GESTURE = "gesture", 
  ACTION = "action",
  UI = "ui",
  AUTOMATION = "automation"
}

// 命令优先级枚举
export enum CommandPriority {
  LOW = 1,
  NORMAL = 2,
  HIGH = 3,
  EMERGENCY = 4
}

// 设备控制结果接口
export interface CommandResult {
  success: boolean;
  deviceId: string;
  command: DeviceCommand;
  executedAt: Date;
  responseTime: number;
  error?: string;
  newStatus?: DeviceStatus;
}

// 设备控制器接口
export interface IDeviceController {
  // 设备管理
  registerDevice(device: DeviceInfo): Promise<boolean>;
  unregisterDevice(deviceId: string): Promise<boolean>;
  getDevice(deviceId: string): Promise<DeviceInfo | null>;
  getAllDevices(): Promise<DeviceInfo[]>;
  getDevicesByRoom(roomId: string): Promise<DeviceInfo[]>;
  getDevicesByType(type: DeviceType): Promise<DeviceInfo[]>;
  
  // 设备控制
  executeCommand(command: DeviceCommand): Promise<CommandResult>;
  executeBatchCommands(commands: DeviceCommand[]): Promise<CommandResult[]>;
  
  // 状态管理
  getDeviceStatus(deviceId: string): Promise<DeviceStatus | null>;
  updateDeviceStatus(deviceId: string, status: Partial<DeviceStatus>): Promise<boolean>;
  
  // 事件监听
  onDeviceStatusChanged(callback: (deviceId: string, status: DeviceStatus) => void): void;
  onDeviceConnected(callback: (deviceId: string) => void): void;
  onDeviceDisconnected(callback: (deviceId: string) => void): void;
}

// 房间信息接口
export interface RoomInfo {
  id: string;
  name: string;
  alias?: string[];
  description?: string;
  devices: string[]; // 设备ID列表
  metadata?: Record<string, any>;
}

// 房间管理器接口
export interface IRoomManager {
  createRoom(room: Omit<RoomInfo, 'devices'>): Promise<string>;
  updateRoom(roomId: string, updates: Partial<RoomInfo>): Promise<boolean>;
  deleteRoom(roomId: string): Promise<boolean>;
  getRoom(roomId: string): Promise<RoomInfo | null>;
  getAllRooms(): Promise<RoomInfo[]>;
  addDeviceToRoom(roomId: string, deviceId: string): Promise<boolean>;
  removeDeviceFromRoom(roomId: string, deviceId: string): Promise<boolean>;
}