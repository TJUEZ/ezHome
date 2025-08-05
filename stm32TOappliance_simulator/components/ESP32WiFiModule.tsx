import React, { useState, useEffect } from 'react';
import {
  Wifi,
  Signal,
  AlertCircle,
  CheckCircle,
  Settings,
  RefreshCw,
  Lock,
  Unlock,
} from 'lucide-react';

interface ESP32WiFiModuleProps {
  isConnected: boolean;
  onConnectionChange: (connected: boolean) => void;
  onWiFiConnectionChange?: (connected: boolean) => void;
  onDataReceived: (data: any) => void;
  deviceName: string;
}

interface WiFiNetwork {
  ssid: string;
  signal: number;
  security: 'open' | 'wpa' | 'wpa2' | 'wep';
  connected: boolean;
}

interface NetworkConfig {
  ssid: string;
  password: string;
  connected: boolean;
  ip: string;
  gateway: string;
  dns: string;
}

export const ESP32WiFiModule: React.FC<ESP32WiFiModuleProps> = ({
  onConnectionChange,
  onDataReceived,
  deviceName = 'ESP32-SmartHome',
}) => {
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [availableNetworks, setAvailableNetworks] = useState<WiFiNetwork[]>([]);
  const [networkConfig, setNetworkConfig] = useState<NetworkConfig>({
    ssid: '',
    password: '',
    connected: false,
    ip: '',
    gateway: '',
    dns: '',
  });
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState<WiFiNetwork | null>(
    null
  );
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [connectionError, setConnectionError] = useState('');

  // 真实WiFi网络扫描（结合模拟网络）
  const mockNetworks: WiFiNetwork[] = [
    { ssid: 'TP-LINK_Home', signal: -35, security: 'wpa2', connected: false },
    { ssid: 'Xiaomi_Router', signal: -45, security: 'wpa2', connected: false },
    { ssid: 'HUAWEI-WiFi', signal: -55, security: 'wpa2', connected: false },
    {
      ssid: 'ChinaNet-Office',
      signal: -60,
      security: 'wpa2',
      connected: false,
    },
    { ssid: 'Guest_Network', signal: -70, security: 'open', connected: false },
    { ssid: 'Smart_Home_5G', signal: -40, security: 'wpa2', connected: false },
    { ssid: 'iPhone热点', signal: -50, security: 'wpa2', connected: false },
    { ssid: 'MERCURY_WiFi', signal: -65, security: 'wpa', connected: false },
    {
      ssid: 'CloudPlatform_AP',
      signal: -30,
      security: 'wpa2',
      connected: false,
    }, // 云平台热点
    {
      ssid: 'IoT_TestNetwork',
      signal: -35,
      security: 'open',
      connected: false,
    }, // IoT测试网络
  ];

  // WiFi扫描功能（真实+模拟）
  const scanWiFiNetworks = async () => {
    setIsScanning(true);
    setConnectionError('');

    try {
      // 尝试通过云平台获取真实WiFi网络
      let scanResult: any = null;
      let realNetworks: WiFiNetwork[] = [];
      try {
        const response = await fetch('http://localhost:5000/api/wifi/scan');
        if (response.ok) {
          scanResult = await response.json();

          if (scanResult.success && scanResult.networks) {
            // 转换云平台返回的网络格式为组件需要的格式
            realNetworks = scanResult.networks.map((network: any) => ({
              ssid: network.ssid,
              signal: network.signal_strength || -50,
              security:
                network.security?.toLowerCase() === 'open' ? 'open' : 'wpa2',
              connected: network.connected || false,
              real: network.real || false,
              description: network.description,
              frequency: network.frequency,
            }));
          }
        }
      } catch (error) {
        console.log('无法连接到云平台WiFi扫描服务:', error);
      }

      setTimeout(() => {
        if (realNetworks.length > 0) {
          // 如果有真实网络，优先显示真实网络
          const realCount = realNetworks.filter((n) => (n as any).real).length;
          const demoCount = realNetworks.filter((n) => !(n as any).real).length;

          console.log(
            `WiFi扫描完成: ${realCount} 个真实网络, ${demoCount} 个演示网络`
          );

          // 按信号强度排序
          const sortedNetworks = realNetworks.sort(
            (a, b) => b.signal - a.signal
          );
          setAvailableNetworks(sortedNetworks);

          if (realCount === 0) {
            setConnectionError(
              '未检测到真实WiFi网络，显示演示网络（可能需要管理员权限）'
            );
          }
        } else {
          // 如果没有获取到网络，使用备用模拟网络
          console.log('使用备用模拟网络');
          const fallbackNetworks = mockNetworks.slice(0, 5).map((network) => ({
            ...network,
            signal: network.signal + Math.floor(Math.random() * 10) - 5,
            real: false,
          }));
          setAvailableNetworks(fallbackNetworks);
          setConnectionError('无法获取WiFi网络列表，显示模拟网络');
        }

        setIsScanning(false);
      }, 1500);
    } catch (error) {
      console.error('WiFi扫描错误:', error);
      setConnectionError('WiFi扫描失败');
      setIsScanning(false);
    }
  };

  // 连接WiFi网络（真实连接）
  const connectToNetwork = async (
    network: WiFiNetwork,
    password: string = ''
  ) => {
    setIsConnecting(true);
    setConnectionError('');

    try {
      // 尝试通过云平台建立WiFi连接
      let connectionSuccess = false;
      let assignedIP = '';

      if (
        network.ssid === 'CloudPlatform_AP' ||
        network.ssid === 'IoT_TestNetwork'
      ) {
        // 连接到云平台或IoT测试网络
        try {
          const response = await fetch(
          'http://localhost:5000/api/wifi/connect',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                ssid: network.ssid,
                password: password,
                device_id: deviceName,
              }),
            }
          );

          if (response.ok) {
            const data = await response.json();
            connectionSuccess = data.success;
            assignedIP =
              data.ip || `192.168.1.${Math.floor(Math.random() * 200) + 10}`;
          }
        } catch (error) {
          console.log('云平台连接失败，使用模拟连接');
        }
      }

      // 如果云平台连接失败，使用模拟连接
      if (!connectionSuccess) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        connectionSuccess = Math.random() > 0.15; // 85%成功率
        assignedIP = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 200) + 10}`;
      }

      if (connectionSuccess) {
        const newConfig: NetworkConfig = {
          ssid: network.ssid,
          password: password,
          connected: true,
          ip: assignedIP,
          gateway: assignedIP.substring(0, assignedIP.lastIndexOf('.')) + '.1',
          dns: '8.8.8.8',
        };

        setNetworkConfig(newConfig);
        setAvailableNetworks((prev) =>
          prev.map((n) => ({ ...n, connected: n.ssid === network.ssid }))
        );
        onConnectionChange(true);
        setShowPasswordInput(false);
        setSelectedNetwork(null);

        // 发送连接成功数据
        const connectionData = {
          type: 'wifi_connected',
          network: network.ssid,
          ip: newConfig.ip,
          gateway: newConfig.gateway,
          device_id: deviceName,
          timestamp: Date.now(),
        };
        onDataReceived(connectionData);

        // 如果连接到云平台网络，建立MQTT连接
        if (
          network.ssid === 'CloudPlatform_AP' ||
          network.ssid === 'IoT_TestNetwork'
        ) {
          setTimeout(() => {
            const mqttData = {
              type: 'mqtt_ready',
              broker: 'localhost:9883',
              device_id: deviceName,
              ip: newConfig.ip,
            };
            onDataReceived(mqttData);
          }, 1000);
        }
      } else {
        setConnectionError('连接失败，请检查密码或网络设置');
      }

      setIsConnecting(false);
    } catch (error) {
      console.error('WiFi连接错误:', error);
      setConnectionError('连接过程中发生错误');
      setIsConnecting(false);
    }
  };

  // 断开WiFi连接
  const disconnectWiFi = () => {
    setNetworkConfig({
      ssid: '',
      password: '',
      connected: false,
      ip: '',
      gateway: '',
      dns: '',
    });
    setAvailableNetworks((prev) =>
      prev.map((n) => ({ ...n, connected: false }))
    );
    onConnectionChange(false);
  };

  // WiFi开关切换
  const handleWifiToggle = () => {
    setWifiEnabled(!wifiEnabled);
    if (wifiEnabled) {
      disconnectWiFi();
      setAvailableNetworks([]);
    }
  };

  // 处理网络选择
  const handleNetworkSelect = (network: WiFiNetwork) => {
    if (network.security === 'open') {
      connectToNetwork(network);
    } else {
      setSelectedNetwork(network);
      setShowPasswordInput(true);
    }
  };

  // 获取信号强度图标
  const getSignalIcon = (signal: number) => {
    if (signal > -50) return <Signal className="w-4 h-4 text-green-500" />;
    if (signal > -70) return <Signal className="w-4 h-4 text-yellow-500" />;
    return <Signal className="w-4 h-4 text-red-500" />;
  };

  // 获取安全类型图标
  const getSecurityIcon = (security: string) => {
    return security === 'open' ? (
      <Unlock className="w-3 h-3 text-gray-400" />
    ) : (
      <Lock className="w-3 h-3 text-gray-600" />
    );
  };

  // 自动扫描
  useEffect(() => {
    if (wifiEnabled && availableNetworks.length === 0) {
      scanWiFiNetworks();
    }
  }, [wifiEnabled]);

  return (
    <div className="bg-white rounded-lg shadow-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Wifi className="w-5 h-5 text-green-600" />
          ESP32 WiFi模块
        </h3>
        <button
          onClick={() => setShowConfig(!showConfig)}
          className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* WiFi开关 */}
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

      {/* 连接状态 */}
      {wifiEnabled && (
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">连接状态</span>
            {networkConfig.connected && getSignalIcon(-45)}
          </div>
          <div className="space-y-1 text-xs text-gray-600">
            <div>设备名称: {deviceName}</div>
            {networkConfig.connected ? (
              <>
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  已连接: {networkConfig.ssid}
                </div>
                <div>IP地址: {networkConfig.ip}</div>
                <div>网关: {networkConfig.gateway}</div>
              </>
            ) : (
              <div className="flex items-center gap-1">
                <AlertCircle className="w-3 h-3 text-red-500" />
                未连接
              </div>
            )}
          </div>

          {networkConfig.connected && (
            <button
              onClick={disconnectWiFi}
              className="mt-2 px-3 py-1 text-xs bg-red-100 text-red-700 rounded-full hover:bg-red-200 transition-colors"
            >
              断开连接
            </button>
          )}
        </div>
      )}

      {/* WiFi网络列表 */}
      {wifiEnabled && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">可用网络</span>
            <button
              onClick={scanWiFiNetworks}
              disabled={isScanning}
              className={`px-3 py-1 text-xs rounded-full transition-colors flex items-center gap-1 ${
                isScanning
                  ? 'bg-blue-100 text-blue-700 cursor-not-allowed'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <RefreshCw
                className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`}
              />
              {isScanning ? '扫描中...' : '刷新'}
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1">
            {availableNetworks.map((network, index) => (
              <div
                key={`${network.ssid}-${index}`}
                className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                  network.connected
                    ? 'bg-green-50 border-green-200'
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() =>
                  !network.connected && handleNetworkSelect(network)
                }
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{network.ssid}</span>
                    {getSecurityIcon(network.security)}
                    {network.connected && (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                    {(network as any).real ? (
                      <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                        真实
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
                        演示
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    {network.security.toUpperCase()} • 信号强度:{' '}
                    {network.signal}dBm
                    {(network as any).frequency &&
                      ` • ${(network as any).frequency}`}
                  </div>
                  {(network as any).description && (
                    <div className="text-xs text-gray-400 mt-1">
                      {(network as any).description}
                    </div>
                  )}
                </div>
                {getSignalIcon(network.signal)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 密码输入对话框 */}
      {showPasswordInput && selectedNetwork && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-80 max-w-sm mx-4">
            <h4 className="text-lg font-semibold mb-4">
              连接到 {selectedNetwork.ssid}
            </h4>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  WiFi密码
                </label>
                <input
                  type="password"
                  placeholder="请输入WiFi密码"
                  value={networkConfig.password}
                  onChange={(e) =>
                    setNetworkConfig((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              {connectionError && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  {connectionError}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPasswordInput(false);
                    setSelectedNetwork(null);
                    setConnectionError('');
                  }}
                  className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  disabled={isConnecting}
                >
                  取消
                </button>
                <button
                  onClick={() =>
                    connectToNetwork(selectedNetwork, networkConfig.password)
                  }
                  disabled={isConnecting || !networkConfig.password}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isConnecting ? '连接中...' : '连接'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 高级配置 */}
      {showConfig && wifiEnabled && (
        <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700">高级配置</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-gray-500">MAC地址:</span>
              <div className="font-mono">AA:BB:CC:DD:EE:FF</div>
            </div>
            <div>
              <span className="text-gray-500">信道:</span>
              <div>自动</div>
            </div>
            <div>
              <span className="text-gray-500">加密方式:</span>
              <div>WPA2-PSK</div>
            </div>
            <div>
              <span className="text-gray-500">频段:</span>
              <div>2.4GHz</div>
            </div>
          </div>
        </div>
      )}

      {/* 数据传输指示器 */}
      {networkConfig.connected && (
        <div className="flex items-center justify-between p-2 bg-green-50 rounded-lg">
          <span className="text-xs text-green-700">数据传输</span>
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <div
              className="w-2 h-2 bg-green-400 rounded-full animate-pulse"
              style={{ animationDelay: '0.2s' }}
            />
            <div
              className="w-2 h-2 bg-green-400 rounded-full animate-pulse"
              style={{ animationDelay: '0.4s' }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
