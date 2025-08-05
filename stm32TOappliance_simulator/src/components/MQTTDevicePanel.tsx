/**
 * MQTT设备控制面板
 * 显示和控制MQTT连接的智能家电设备
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Wifi,
  WifiOff,
  Power,
  Settings,
  Activity,
  Thermometer,
  Sun,
  Wind,
} from 'lucide-react';
import MQTTDeviceSimulator, {
  DeviceState,
} from '../services/MQTTDeviceSimulator';

interface MQTTDevicePanelProps {
  className?: string;
}

const MQTTDevicePanel: React.FC<MQTTDevicePanelProps> = ({
  className = '',
}) => {
  const [simulator, setSimulator] = useState<MQTTDeviceSimulator | null>(null);
  const [devices, setDevices] = useState<DeviceState[]>([]);
  const [connectionStatus, setConnectionStatus] = useState({
    connected: false,
    clientId: '',
    deviceCount: 0,
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // 添加日志
  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => {
      const newLogs = [`[${timestamp}] ${message}`, ...prev];
      return newLogs.slice(0, 50);
    });
  }, []);

  // 初始化MQTT模拟器
  useEffect(() => {
    const mqttSimulator = new MQTTDeviceSimulator();
    setSimulator(mqttSimulator);

    setDevices(mqttSimulator.getDevices());
    addLog('MQTT Device Simulator initialized');

    return () => {
      mqttSimulator.disconnect();
    };
  }, [addLog]);

  // 连接到MQTT代理
  const connectToMQTT = async () => {
    if (!simulator || isConnecting) return;

    setIsConnecting(true);
    addLog('Attempting to connect to MQTT broker...');

    try {
      const success = await simulator.connect();

      if (success) {
        addLog('Successfully connected to MQTT broker');
        updateStatus();

        const statusInterval = setInterval(() => {
          updateStatus();
          setDevices(simulator.getDevices());
        }, 2000);

        return () => clearInterval(statusInterval);
      } else {
        addLog('Failed to connect to MQTT broker');
      }
    } catch (error) {
      addLog(`Connection error: ${error}`);
    } finally {
      setIsConnecting(false);
    }
  };

  // 断开MQTT连接
  const disconnectFromMQTT = async () => {
    if (!simulator) return;

    await simulator.disconnect();
    addLog('Disconnected from MQTT broker');
    updateStatus();
  };

  // 更新连接状态
  const updateStatus = () => {
    if (simulator) {
      setConnectionStatus(simulator.getConnectionStatus());
    }
  };

  // 手动控制设备
  const controlDevice = (deviceId: string, action: string, value?: any) => {
    if (!simulator) return;

    const success = simulator.manualControl(deviceId, action, value);
    if (success) {
      addLog(`Device ${deviceId}: ${action}${value ? ` = ${value}` : ''}`);
      setDevices(simulator.getDevices());
    } else {
      addLog(`Failed to control device ${deviceId}`);
    }
  };

  // 获取设备图标
  const getDeviceIcon = (type: string, status: string) => {
    const isOn = status === 'on' || status === 'open';
    const iconClass = `w-5 h-5 ${isOn ? 'text-blue-500' : 'text-gray-400'}`;

    switch (type) {
      case 'light':
        return <Sun className={iconClass} />;
      case 'ac':
        return <Thermometer className={iconClass} />;
      case 'curtain':
        return <Settings className={iconClass} />;
      case 'fan':
        return <Wind className={iconClass} />;
      default:
        return <Activity className={iconClass} />;
    }
  };

  // 获取房间显示名称
  const getRoomDisplayName = (room: string) => {
    const roomNames: Record<string, string> = {
      living_room: '客厅',
      bedroom: '卧室',
      kitchen: '厨房',
      bathroom: '浴室',
    };
    return roomNames[room] || room;
  };

  // 按房间分组设备
  const devicesByRoom = devices.reduce((acc, device) => {
    if (!acc[device.room]) {
      acc[device.room] = [];
    }
    acc[device.room].push(device);
    return acc;
  }, {} as Record<string, DeviceState[]>);

  return (
    <div className={`bg-white rounded-lg shadow-lg p-6 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Activity className="w-6 h-6 text-blue-500" />
          MQTT设备模拟器
        </h2>

        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
              connectionStatus.connected
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {connectionStatus.connected ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
            {connectionStatus.connected ? '已连接' : '未连接'}
          </div>

          {connectionStatus.connected ? (
            <button
              onClick={disconnectFromMQTT}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              断开连接
            </button>
          ) : (
            <button
              onClick={connectToMQTT}
              disabled={isConnecting}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {isConnecting ? '连接中...' : '连接MQTT'}
            </button>
          )}
        </div>
      </div>

      {connectionStatus.connected && (
        <div className="bg-blue-50 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-600">客户端ID:</span>
              <span className="ml-2 text-gray-800">
                {connectionStatus.clientId}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-600">设备数量:</span>
              <span className="ml-2 text-gray-800">
                {connectionStatus.deviceCount}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-600">MQTT代理:</span>
              <span className="ml-2 text-gray-800">ws://localhost:8083</span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">设备控制</h3>

          {Object.entries(devicesByRoom).map(([room, roomDevices]) => (
            <div key={room} className="mb-6">
              <h4 className="text-md font-medium text-gray-700 mb-3">
                {getRoomDisplayName(room)}
              </h4>

              <div className="space-y-3">
                {roomDevices.map((device) => (
                  <div key={device.id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {getDeviceIcon(device.type, device.status)}
                        <div>
                          <h5 className="font-medium text-gray-800">
                            {device.name}
                          </h5>
                          <p className="text-sm text-gray-600">
                            状态:{' '}
                            {device.status === 'on'
                              ? '开启'
                              : device.status === 'off'
                              ? '关闭'
                              : device.status}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => controlDevice(device.id, 'toggle')}
                          className={`p-2 rounded-lg transition-colors ${
                            device.status === 'on' || device.status === 'open'
                              ? 'bg-blue-500 text-white hover:bg-blue-600'
                              : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {device.type === 'light' && (
                        <div className="flex items-center gap-3">
                          <label className="text-sm text-gray-600 w-16">
                            亮度:
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={device.parameters.brightness || 0}
                            onChange={(e) =>
                              controlDevice(
                                device.id,
                                'set_brightness',
                                parseInt(e.target.value)
                              )
                            }
                            className="flex-1"
                          />
                          <span className="text-sm text-gray-600 w-12">
                            {device.parameters.brightness || 0}%
                          </span>
                        </div>
                      )}

                      {device.type === 'air_conditioner' && (
                        <>
                          <div className="flex items-center gap-3">
                            <label className="text-sm text-gray-600 w-16">
                              温度:
                            </label>
                            <input
                              type="range"
                              min="16"
                              max="30"
                              value={device.parameters.targetTemp || 24}
                              onChange={(e) =>
                                controlDevice(
                                  device.id,
                                  'set_temp',
                                  parseInt(e.target.value)
                                )
                              }
                              className="flex-1"
                            />
                            <span className="text-sm text-gray-600 w-12">
                              {device.parameters.targetTemp || 24}°C
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <label className="text-sm text-gray-600 w-16">
                              模式:
                            </label>
                            <select
                              value={device.parameters.mode || 'cool'}
                              onChange={(e) =>
                                controlDevice(
                                  device.id,
                                  'set_mode',
                                  e.target.value
                                )
                              }
                              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                            >
                              <option value="cool">制冷</option>
                              <option value="heat">制热</option>
                              <option value="auto">自动</option>
                              <option value="fan">送风</option>
                            </select>
                          </div>
                        </>
                      )}

                      {device.type === 'curtain' && (
                        <div className="flex items-center gap-3">
                          <label className="text-sm text-gray-600 w-16">
                            位置:
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={device.parameters.position || 0}
                            onChange={(e) =>
                              controlDevice(
                                device.id,
                                'set_position',
                                parseInt(e.target.value)
                              )
                            }
                            className="flex-1"
                          />
                          <span className="text-sm text-gray-600 w-12">
                            {device.parameters.position || 0}%
                          </span>
                        </div>
                      )}

                      {device.type === 'fan' && (
                        <div className="flex items-center gap-3">
                          <label className="text-sm text-gray-600 w-16">
                            速度:
                          </label>
                          <input
                            type="range"
                            min="1"
                            max="5"
                            value={device.parameters.speed || 1}
                            onChange={(e) =>
                              controlDevice(
                                device.id,
                                'set_speed',
                                parseInt(e.target.value)
                              )
                            }
                            className="flex-1"
                          />
                          <span className="text-sm text-gray-600 w-12">
                            {device.parameters.speed || 1}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">MQTT日志</h3>
          <div className="bg-gray-900 text-green-400 rounded-lg p-4 h-96 overflow-y-auto font-mono text-sm">
            {logs.length === 0 ? (
              <div className="text-gray-500">暂无日志...</div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="mb-1">
                  {log}
                </div>
              ))
            )}
          </div>

          <button
            onClick={() => setLogs([])}
            className="mt-3 px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600 transition-colors"
          >
            清除日志
          </button>
        </div>
      </div>
    </div>
  );
};

export default MQTTDevicePanel;
