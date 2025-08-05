import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Device } from '../types';

interface DeviceState {
  devices: Device[];
  selectedDevice: Device | null;
  isLoading: boolean;
  error: string | null;
}

interface DeviceActions {
  addDevice: (device: Device) => void;
  removeDevice: (deviceId: string) => void;
  updateDevice: (deviceId: string, updates: Partial<Device>) => void;
  selectDevice: (device: Device | null) => void;
  setDevices: (devices: Device[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

type DeviceStore = DeviceState & DeviceActions;

export const useDeviceStore = create<DeviceStore>()(
  persist(
    (set, get) => ({
      // State
      devices: [],
      selectedDevice: null,
      isLoading: false,
      error: null,

      // Actions
      addDevice: (device: Device) => {
        set((state) => ({
          devices: [...state.devices, device],
          error: null
        }));
      },

      removeDevice: (deviceId: string) => {
        set((state) => ({
          devices: state.devices.filter(device => device.id !== deviceId),
          selectedDevice: state.selectedDevice?.id === deviceId ? null : state.selectedDevice,
          error: null
        }));
      },

      updateDevice: (deviceId: string, updates: Partial<Device>) => {
        set((state) => ({
          devices: state.devices.map(device => 
            device.id === deviceId 
              ? { ...device, ...updates, lastSeen: new Date() }
              : device
          ),
          selectedDevice: state.selectedDevice?.id === deviceId 
            ? { ...state.selectedDevice, ...updates, lastSeen: new Date() }
            : state.selectedDevice,
          error: null
        }));
      },

      selectDevice: (device: Device | null) => {
        set({ selectedDevice: device });
      },

      setDevices: (devices: Device[]) => {
        set({ devices, error: null });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setError: (error: string | null) => {
        set({ error });
      },

      clearError: () => {
        set({ error: null });
      }
    }),
    {
      name: 'device-store',
      partialize: (state) => ({
        devices: state.devices,
        selectedDevice: state.selectedDevice
      })
    }
  )
);

// Helper functions
export const getDeviceById = (deviceId: string): Device | undefined => {
  const { devices } = useDeviceStore.getState();
  return devices.find(device => device.id === deviceId);
};

export const getDevicesByType = (type: string): Device[] => {
  const { devices } = useDeviceStore.getState();
  return devices.filter(device => device.type === type);
};

export const getOnlineDevices = (): Device[] => {
  const { devices } = useDeviceStore.getState();
  return devices.filter(device => device.status === 'online');
};

export const getOfflineDevices = (): Device[] => {
  const { devices } = useDeviceStore.getState();
  return devices.filter(device => device.status === 'offline');
};

// OneNet specific helper functions
export const getOneNetDevices = (): Device[] => {
  const { devices } = useDeviceStore.getState();
  return devices.filter(device => device.isOneNetDevice === true);
};

export const getMQTTDevices = (): Device[] => {
  const { devices } = useDeviceStore.getState();
  return devices.filter(device => device.isOneNetDevice !== true);
};

export const getOneNetDeviceByProductId = (productId: string): Device[] => {
  const { devices } = useDeviceStore.getState();
  return devices.filter(device => 
    device.isOneNetDevice === true && 
    device.oneNetConfig?.product_id === productId
  );
};

export const validateOneNetDevice = (device: Device): boolean => {
  if (!device.isOneNetDevice) return true;
  
  const config = device.oneNetConfig;
  return !!(config?.author_key && config?.user_id && config?.product_id && config?.device_name);
};