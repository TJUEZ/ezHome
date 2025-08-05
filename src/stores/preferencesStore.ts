import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Preferences {
  // 常规设置
  language: string;
  notifications: boolean;
  deviceStatusNotifications: boolean;
  autoSave: boolean;

  // 显示设置
  theme: 'light' | 'dark' | 'auto';
  animations: boolean;
  reducedMotion: boolean;
  cardSize: 'small' | 'medium' | 'large';
  compactLayout: boolean;

  // 音频设置
  voiceFeedback: boolean;
  speechRate: number;
  volume: number;
  soundEffects: boolean;
  deviceSounds: boolean;

  // 设备适配
  lowPowerMode: boolean;
  backgroundSync: boolean;
  updateInterval: number;
  gestureSensitivity: number;
  motionSensitivity: number;
  
  // 移动端设置
  mobilePortraitMode: boolean;
  mobileOptimization: boolean;
  touchSensitivity: number;
  screenOrientation: 'auto' | 'portrait' | 'landscape';
  
  // AI功能开关
  voiceEnabled: boolean;
  gestureEnabled: boolean;
  motionEnabled: boolean;

  // 网络设置
  mqttHost: string;
  mqttPort: number;
  autoReconnect: boolean;
  connectionTimeout: number;
  keepAliveInterval: number;

  // 隐私安全
  analytics: boolean;
  crashReporting: boolean;
  dataEncryption: boolean;
}

interface PreferencesState {
  preferences: Preferences;
}

interface PreferencesActions {
  updatePreferences: (updates: Partial<Preferences>) => void;
  resetToDefaults: () => void;
  getPreference: <K extends keyof Preferences>(key: K) => Preferences[K];
}

type PreferencesStore = PreferencesState & PreferencesActions;

// 默认设置
const defaultPreferences: Preferences = {
  // 常规设置
  language: 'zh-CN',
  notifications: true,
  deviceStatusNotifications: true,
  autoSave: true,

  // 显示设置
  theme: 'light',
  animations: true,
  reducedMotion: false,
  cardSize: 'medium',
  compactLayout: false,

  // 音频设置
  voiceFeedback: true,
  speechRate: 1.0,
  volume: 0.8,
  soundEffects: true,
  deviceSounds: true,

  // 设备适配
  lowPowerMode: false,
  backgroundSync: true,
  updateInterval: 5,
  gestureSensitivity: 0.7,
  motionSensitivity: 0.7,
  
  // 移动端设置
  mobilePortraitMode: false,
  mobileOptimization: true,
  touchSensitivity: 0.8,
  screenOrientation: 'auto',
  
  // AI功能开关
  voiceEnabled: true,
  gestureEnabled: true,
  motionEnabled: true,

  // 网络设置
  mqttHost: 'localhost',
  mqttPort: 1883,
  autoReconnect: true,
  connectionTimeout: 30,
  keepAliveInterval: 60,

  // 隐私安全
  analytics: false,
  crashReporting: true,
  dataEncryption: true
};

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set, get) => ({
      // State
      preferences: defaultPreferences,

      // Actions
      updatePreferences: (updates: Partial<Preferences>) => {
        set((state) => ({
          preferences: {
            ...state.preferences,
            ...updates
          }
        }));
      },

      resetToDefaults: () => {
        set({ preferences: { ...defaultPreferences } });
      },

      getPreference: <K extends keyof Preferences>(key: K): Preferences[K] => {
        const { preferences } = get();
        return preferences[key];
      }
    }),
    {
      name: 'preferences-store',
      partialize: (state) => ({
        preferences: state.preferences
      })
    }
  )
);

// Helper functions
export const getTheme = (): 'light' | 'dark' | 'auto' => {
  const { preferences } = usePreferencesStore.getState();
  return preferences.theme;
};

export const getLanguage = (): string => {
  const { preferences } = usePreferencesStore.getState();
  return preferences.language;
};

export const isAnimationsEnabled = (): boolean => {
  const { preferences } = usePreferencesStore.getState();
  return preferences.animations && !preferences.reducedMotion;
};

export const isVoiceFeedbackEnabled = (): boolean => {
  const { preferences } = usePreferencesStore.getState();
  return preferences.voiceFeedback;
};

export const getMqttConfig = () => {
  const { preferences } = usePreferencesStore.getState();
  return {
    host: preferences.mqttHost,
    port: preferences.mqttPort,
    autoReconnect: preferences.autoReconnect,
    connectionTimeout: preferences.connectionTimeout,
    keepAliveInterval: preferences.keepAliveInterval
  };
};

export const getSensitivityConfig = () => {
  const { preferences } = usePreferencesStore.getState();
  return {
    gesture: preferences.gestureSensitivity,
    motion: preferences.motionSensitivity
  };
};