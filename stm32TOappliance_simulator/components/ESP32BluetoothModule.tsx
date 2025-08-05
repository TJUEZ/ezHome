import React, { useState, useEffect } from 'react';
import {
  Bluetooth,
  Wifi,
  Signal,

  CheckCircle,
  Settings,
} from 'lucide-react';

interface ESP32BluetoothModuleProps {
  isConnected: boolean;
  onConnectionChange: (connected: boolean) => void;
  onDataReceived: (data: any) => void;
  deviceName?: string;
}

interface BluetoothDevice {
  id: string;
  name: string;
  rssi: number;
  connected: boolean;
}

interface NetworkConfig {
  ssid: string;
  password: string;
  connected: boolean;
  ip: string;
}

export const ESP32BluetoothModule: React.FC<ESP32BluetoothModuleProps> = ({

  onConnectionChange,
  onDataReceived,
  deviceName = 'ESP32-SmartHome',
}) => {
  const [bluetoothEnabled, setBluetoothEnabled] = useState(false);
  const [wifiEnabled, setWifiEnabled] = useState(false);
  const [discoveredDevices, setDiscoveredDevices] = useState<BluetoothDevice[]>(
    []
  );
  const [connectedDevice, setConnectedDevice] =
    useState<BluetoothDevice | null>(null);
  const [networkConfig, setNetworkConfig] = useState<NetworkConfig>({
    ssid: '',
    password: '',
    connected: false,
    ip: '',
  });
  const [signalStrength] = useState(-50);
  const [isScanning, setIsScanning] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  // 模拟蓝牙设备发现
  useEffect(() => {
    if (bluetoothEnabled && isScanning) {
      const interval = setInterval(() => {
        const mockDevices: BluetoothDevice[] = [
          { id: 'phone-001', name: '智能手环', rssi: -45, connected: false },
          { id: 'tablet-002', name: 'iPad Pro', rssi: -60, connected: false },
          {
            id: 'laptop-003',
            name: 'MacBook Air',
            rssi: -55,
            connected: false,
          },
          { id: 'watch-004', name: 'Apple Watch', rssi: -40, connected: false },
        ];

        setDiscoveredDevices(mockDevices);
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [bluetoothEnabled, isScanning]);

  // 模拟WiFi连接状态
  useEffect(() => {
    if (wifiEnabled && networkConfig.ssid && networkConfig.password) {
      const timer = setTimeout(() => {
        setNetworkConfig((prev) => ({
          ...prev,
          connected: true,
          ip: '192.168.1.' + Math.floor(Math.random() * 200 + 10),
        }));
        onConnectionChange(true);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [
    wifiEnabled,
    networkConfig.ssid,
    networkConfig.password,
    onConnectionChange,
  ]);

  const handleBluetoothToggle = () => {
    setBluetoothEnabled(!bluetoothEnabled);
    if (bluetoothEnabled) {
      setConnectedDevice(null);
      setDiscoveredDevices([]);
      setIsScanning(false);
    }
  };

  const handleWifiToggle = () => {
    setWifiEnabled(!wifiEnabled);
    if (!wifiEnabled) {
      setNetworkConfig((prev) => ({ ...prev, connected: false, ip: '' }));
      onConnectionChange(false);
    }
  };

  const handleDeviceConnect = (device: BluetoothDevice) => {
    setConnectedDevice(device);
    setDiscoveredDevices((prev) =>
      prev.map((d) => ({ ...d, connected: d.id === device.id }))
    );

    // 模拟接收数据
    const mockData = {
      type: 'device_control',
      command: 'toggle_light',
      deviceId: 'light-1',
      timestamp: Date.now(),
    };
    onDataReceived(mockData);
  };

  const handleScanToggle = () => {
    setIsScanning(!isScanning);
    if (!isScanning) {
      setDiscoveredDevices([]);
    }
  };

  const getSignalIcon = () => {
    if (signalStrength > -50)
      return <Signal className="w-4 h-4 text-green-500" />;
    if (signalStrength > -70)
      return <Signal className="w-4 h-4 text-yellow-500" />;
    return <Signal className="w-4 h-4 text-red-500" />;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Bluetooth className="w-5 h-5 text-blue-600" />
          ESP32 通信模块
        </h3>
        <button
          onClick={() => setShowConfig(!showConfig)}
          className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* 模块状态指示器 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <Bluetooth
              className={`w-4 h-4 ${bluetoothEnabled ? 'text-blue-500' : 'text-gray-400'}`}
            />
            <span className="text-sm font-medium">蓝牙</span>
          </div>
          <button
            onClick={handleBluetoothToggle}
            className={`w-10 h-6 rounded-full transition-colors ${
              bluetoothEnabled ? 'bg-blue-500' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full transition-transform ${
                bluetoothEnabled ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <Wifi
              className={`w-4 h-4 ${wifiEnabled ? 'text-green-500' : 'text-gray-400'}`}
            />
            <span className="text-sm font-medium">WiFi</span>
          </div>
          <button
            onClick={handleWifiToggle}
            className={`w-10 h-6 rounded-full transition-colors ${
              wifiEnabled ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 bg-white rounded-full transition-transform ${
                wifiEnabled ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 连接状态 */}
      <div className="p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">连接状态</span>
          {getSignalIcon()}
        </div>
        <div className="space-y-1 text-xs text-gray-600">
          <div>设备名称: {deviceName}</div>
          {connectedDevice && (
            <div className="flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-green-500" />
              蓝牙已连接: {connectedDevice.name}
            </div>
          )}
          {networkConfig.connected && (
            <div className="flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-green-500" />
              WiFi已连接: {networkConfig.ip}
            </div>
          )}
        </div>
      </div>

      {/* 蓝牙设备扫描 */}
      {bluetoothEnabled && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">蓝牙设备</span>
            <button
              onClick={handleScanToggle}
              className={`px-3 py-1 text-xs rounded-full transition-colors ${
                isScanning
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {isScanning ? '扫描中...' : '开始扫描'}
            </button>
          </div>

          <div className="max-h-32 overflow-y-auto space-y-1">
            {discoveredDevices.map((device) => (
              <div
                key={device.id}
                className="flex items-center justify-between p-2 bg-white border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => handleDeviceConnect(device)}
              >
                <div>
                  <div className="text-sm font-medium">{device.name}</div>
                  <div className="text-xs text-gray-500">
                    RSSI: {device.rssi}dBm
                  </div>
                </div>
                {device.connected && (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WiFi配置 */}
      {showConfig && wifiEnabled && (
        <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700">WiFi配置</h4>
          <div className="space-y-2">
            <input
              type="text"
              placeholder="WiFi名称 (SSID)"
              value={networkConfig.ssid}
              onChange={(e) =>
                setNetworkConfig((prev) => ({ ...prev, ssid: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="password"
              placeholder="WiFi密码"
              value={networkConfig.password}
              onChange={(e) =>
                setNetworkConfig((prev) => ({
                  ...prev,
                  password: e.target.value,
                }))
              }
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* 数据传输指示器 */}
      <div className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
        <span className="text-xs text-blue-700">数据传输</span>
        <div className="flex space-x-1">
          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
          <div
            className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"
            style={{ animationDelay: '0.2s' }}
          />
          <div
            className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"
            style={{ animationDelay: '0.4s' }}
          />
        </div>
      </div>
    </div>
  );
};
