/**
 * 家庭设备和房间类型定义
 */

export interface Room {
  id: string;
  name: string;
  alias?: string;
  description?: string;
  devices?: Device[];
}

export interface Device {
  id: string;
  name: string;
  type: string;
  roomId: string;
  status?: 'online' | 'offline';
  properties?: Record<string, any>;
  capabilities?: string[];
}

export interface HomeData {
  rooms: Room[];
  devices: Device[];
}

/**
 * 设备控制指令
 */
export interface DeviceControlCommand {
  deviceId: string;
  action: string;
  value?: any;
  timestamp?: number;
}

/**
 * 设备状态
 */
export interface DeviceState {
  deviceId: string;
  properties: Record<string, any>;
  lastUpdated: number;
}