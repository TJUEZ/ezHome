import { create } from 'zustand';
import { Device, SensorData, UserPreferences, AppState } from '../types';

interface AppStore extends AppState {
  // 状态更新方法
  updateDevices: (devices: Device[]) => void;
  updateDevice: (deviceId: string, updates: Partial<Device>) => void;
  updateSensorData: (data: SensorData) => void;
  setConnectionStatus: (connected: boolean) => void;
  setCurrentPage: (page: string) => void;
  toggleAI: () => void;
  
  // 用户偏好设置
  preferences: UserPreferences;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  
  // AI功能状态
  voiceListening: boolean;
  gestureDetecting: boolean;
  motionDetecting: boolean;
  setVoiceListening: (listening: boolean) => void;
  setGestureDetecting: (detecting: boolean) => void;
  setMotionDetecting: (detecting: boolean) => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  // 初始状态
  devices: [],
  sensorData: {
    temperature: 0,
    humidity: 0,
    timestamp: new Date()
  },
  isConnected: false,
  currentPage: 'home',
  aiEnabled: true,
  
  // 用户偏好设置初始值
  preferences: {
    voiceEnabled: true,
    gestureEnabled: true,
    motionEnabled: true,
    theme: 'light',
    language: 'zh'
  },
  
  // AI功能状态初始值
  voiceListening: false,
  gestureDetecting: false,
  motionDetecting: false,
  
  // 状态更新方法实现
  updateDevices: (devices) => set({ devices }),
  
  updateDevice: (deviceId, updates) => set((state) => ({
    devices: state.devices.map(device => 
      device.id === deviceId ? { ...device, ...updates } : device
    )
  })),
  
  updateSensorData: (data) => set({ sensorData: data }),
  
  setConnectionStatus: (connected) => set({ isConnected: connected }),
  
  setCurrentPage: (page) => set({ currentPage: page }),
  
  toggleAI: () => set((state) => ({ aiEnabled: !state.aiEnabled })),
  
  updatePreferences: (prefs) => set((state) => ({
    preferences: { ...state.preferences, ...prefs }
  })),
  
  setVoiceListening: (listening) => set({ voiceListening: listening }),
  
  setGestureDetecting: (detecting) => set({ gestureDetecting: detecting }),
  
  setMotionDetecting: (detecting) => set({ motionDetecting: detecting })
}));