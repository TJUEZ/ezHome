/**
 * Device interface definitions for the smart home system
 */

export interface DeviceState {
  id: string;
  name: string;
  type: "light" | "air_conditioner" | "fan" | "tv" | "sensor" | "curtain";
  room: string;
  roomId: string;
  status: {
    power: boolean;
    online: boolean;
    lastUpdated: number;
    properties: {
      temperature?: number;
      brightness?: number;
      speed?: number;
      [key: string]: any;
    };
  };
  capabilities: string[];
  position?: {
    x: number;
    y: number;
  };
}

export interface DeviceCommand {
  deviceId: string;
  action: string;
  value?: any;
  timestamp: number;
  source: "stm32" | "cloud" | "wearable";
}

export interface IDeviceController {
  getDeviceState(deviceId: string): Promise<DeviceState | null>;
  getAllDevices(): Promise<DeviceState[]>;
  executeCommand(command: DeviceCommand): Promise<boolean>;
  onStateChange(callback: (deviceId: string, newState: DeviceState) => void): void;
}