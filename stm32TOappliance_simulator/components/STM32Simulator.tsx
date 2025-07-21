import React, { useState, useCallback } from 'react';
import { HomeLayoutEditor } from './HomeLayoutEditor';
import { STM32HardwarePanel } from './STM32HardwarePanel';
import { DeviceLibrary } from './DeviceLibrary';
import { CodeGenerator } from './CodeGenerator';
import { LayoutManager } from './LayoutManager';
import { ESP32BluetoothModule } from './ESP32BluetoothModule';
import { MQTTCommunication } from './MQTTCommunication';
import { Home, Cpu, Library, Code, Settings, ArrowLeft, Bluetooth, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Device {
  id: string;
  type: 'light' | 'air_conditioner' | 'fan' | 'tv' | 'sensor';
  name: string;
  roomId: string;
  x: number;
  y: number;
  status: 'on' | 'off';
  properties?: {
    temperature?: number;
    [key: string]: any;
  };
}

interface Room {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

type ActiveTab = 'home' | 'devices' | 'code' | 'layout' | 'esp32' | 'mqtt';

export const STM32Simulator: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [isSimulationRunning, setIsSimulationRunning] = useState(false);
  const [esp32Connected, setEsp32Connected] = useState(false);
  const [mqttConnected, setMqttConnected] = useState(false);
  const [communicationData, setCommunicationData] = useState<any[]>([]);

  const handleAddDevice = useCallback((device: Device) => {
    setDevices(prev => [...prev, device]);
  }, []);

  const handleUpdateDevice = useCallback((deviceId: string, updates: Partial<Device>) => {
    setDevices(prev => prev.map(device => 
      device.id === deviceId ? { ...device, ...updates } : device
    ));
  }, []);

  const handleDeleteDevice = useCallback((deviceId: string) => {
    setDevices(prev => prev.filter(device => device.id !== deviceId));
  }, []);

  const handleAddRoom = useCallback((room: Room) => {
    setRooms(prev => [...prev, room]);
  }, []);

  const handleUpdateRoom = useCallback((roomId: string, updates: Partial<Room>) => {
    setRooms(prev => prev.map(room => 
      room.id === roomId ? { ...room, ...updates } : room
    ));
  }, []);

  const handleDeleteRoom = useCallback((roomId: string) => {
    // 删除房间时，也删除该房间内的所有设备
    setRooms(prev => prev.filter(room => room.id !== roomId));
    setDevices(prev => prev.filter(device => device.roomId !== roomId));
  }, []);

  const handleLoadLayout = useCallback((newDevices: Device[], newRooms: Room[]) => {
    setDevices(newDevices);
    setRooms(newRooms);
    setActiveTab('home'); // 加载布局后切换到主界面
  }, []);

  const handleToggleSimulation = useCallback(() => {
    setIsSimulationRunning(prev => !prev);
  }, []);

  const handleDeviceStatusChange = useCallback((deviceId: string, status: 'on' | 'off') => {
    handleUpdateDevice(deviceId, { status });
    
    // 如果MQTT已连接，发送设备状态更新消息
    if (mqttConnected) {
      const message = {
        type: 'device_status_update',
        deviceId,
        status,
        timestamp: Date.now()
      };
      setCommunicationData(prev => [message, ...prev.slice(0, 49)]); // 保留最近50条消息
    }
  }, [handleUpdateDevice, mqttConnected]);

  const handleESP32ConnectionChange = useCallback((connected: boolean) => {
    setEsp32Connected(connected);
  }, []);

  const handleMQTTConnectionChange = useCallback((connected: boolean) => {
    setMqttConnected(connected);
  }, []);

  const handleBluetoothDataReceived = useCallback((data: any) => {
    setCommunicationData(prev => [{ ...data, source: 'bluetooth' }, ...prev.slice(0, 49)]);
    
    // 处理蓝牙接收到的设备控制命令
    if (data.type === 'device_control' && data.deviceId) {
      const device = devices.find(d => d.id === data.deviceId);
      if (device) {
        const newStatus = data.command === 'toggle_light' ? (device.status === 'on' ? 'off' : 'on') : data.status;
        handleUpdateDevice(data.deviceId, { status: newStatus });
      }
    }
  }, [devices, handleUpdateDevice]);

  const handleMQTTMessageReceived = useCallback((message: any) => {
    setCommunicationData(prev => [{ ...message, source: 'mqtt' }, ...prev.slice(0, 49)]);
    
    // 处理MQTT接收到的消息
    try {
      const payload = JSON.parse(message.payload);
      if (payload.action && payload.deviceId) {
        const device = devices.find(d => d.id === payload.deviceId);
        if (device) {
          const newStatus = payload.action === 'toggle' ? (device.status === 'on' ? 'off' : 'on') : payload.status;
          handleUpdateDevice(payload.deviceId, { status: newStatus });
        }
      }
    } catch (error) {
      console.error('Error parsing MQTT message:', error);
    }
  }, [devices, handleUpdateDevice]);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="flex h-full">
            {/* 左侧：家庭平面图编辑器 */}
            <div className="flex-1 border-r border-gray-200">
              <HomeLayoutEditor
                devices={devices}
                rooms={rooms}
                onAddDevice={handleAddDevice}
                onUpdateDevice={handleUpdateDevice}
                onDeleteDevice={handleDeleteDevice}
                onAddRoom={handleAddRoom}
                onUpdateRoom={handleUpdateRoom}
                onDeleteRoom={handleDeleteRoom}
                onDeviceStatusChange={handleDeviceStatusChange}
              />
            </div>
            
            {/* 右侧：STM32硬件面板 */}
            <div className="w-1/2">
              <STM32HardwarePanel
                devices={devices}
                rooms={rooms}
                isSimulationRunning={isSimulationRunning}
                onToggleSimulation={handleToggleSimulation}
                onDeviceStatusChange={handleDeviceStatusChange}
              />
            </div>
          </div>
        );
      
      case 'devices':
        return (
          <DeviceLibrary
            onDeviceSelect={(deviceType: string) => {
              // 处理设备类型选择，切换到主界面
              setActiveTab('home');
              console.log('Selected device type:', deviceType);
            }}
          />
        );
      
      case 'code':
        return (
          <CodeGenerator
            devices={devices}
            rooms={rooms}
          />
        );
      
      case 'layout':
        return (
          <LayoutManager
            devices={devices}
            rooms={rooms}
            onLoadLayout={handleLoadLayout}
          />
        );
      
      case 'esp32':
        return (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ESP32BluetoothModule
                isConnected={esp32Connected}
                onConnectionChange={handleESP32ConnectionChange}
                onDataReceived={handleBluetoothDataReceived}
                deviceName="ESP32-SmartHome-STM32"
              />
              
              <div className="bg-white rounded-lg shadow-md p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">通信日志</h3>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {communicationData.slice(0, 20).map((data, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-lg text-sm ${
                        data.source === 'bluetooth' 
                          ? 'bg-blue-50 border-l-4 border-blue-500'
                          : 'bg-purple-50 border-l-4 border-purple-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-gray-700">
                          {data.source === 'bluetooth' ? '蓝牙' : 'MQTT'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(data.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-gray-600">
                        {JSON.stringify(data, null, 2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      
      case 'mqtt':
        return (
          <div className="p-6">
            <MQTTCommunication
              isConnected={mqttConnected}
              onConnectionChange={handleMQTTConnectionChange}
              onMessageReceived={handleMQTTMessageReceived}
              deviceId="stm32-simulator-001"
            />
          </div>
        );
      
      default:
        return null;
    }
  };

  const getTabIcon = (tab: ActiveTab) => {
    switch (tab) {
      case 'home':
        return Home;
      case 'devices':
        return Library;
      case 'code':
        return Code;
      case 'layout':
        return Settings;
      case 'esp32':
        return Bluetooth;
      case 'mqtt':
        return MessageSquare;
      default:
        return Home;
    }
  };

  const getTabLabel = (tab: ActiveTab) => {
    switch (tab) {
      case 'home':
        return '主界面';
      case 'devices':
        return '设备库';
      case 'code':
        return '代码生成';
      case 'layout':
        return '布局管理';
      case 'esp32':
        return 'ESP32蓝牙';
      case 'mqtt':
        return 'MQTT通信';
      default:
        return '';
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* 顶部导航栏 */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-4">
            <Link
              to="/"
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>返回首页</span>
            </Link>
            <div className="w-px h-6 bg-gray-300" />
            <div className="flex items-center space-x-3">
              <Cpu className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">STM32 家电模拟器</h1>
                <p className="text-sm text-gray-600">智能家居布局设计与代码生成</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-6">
            {/* 布局管理按钮 */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  const layoutData = {
                    devices,
                    rooms,
                    timestamp: new Date().toISOString()
                  };
                  const dataStr = JSON.stringify(layoutData, null, 2);
                  const dataBlob = new Blob([dataStr], { type: 'application/json' });
                  const url = URL.createObjectURL(dataBlob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `smart_home_layout_${new Date().toISOString().slice(0, 10)}.json`;
                  link.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-1"
              >
                <Settings className="w-4 h-4" />
                <span>保存布局</span>
              </button>
              <button
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = '.json';
                  input.onchange = (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (e) => {
                        try {
                          const layoutData = JSON.parse(e.target?.result as string);
                          if (layoutData.devices && layoutData.rooms) {
                            handleLoadLayout(layoutData.devices, layoutData.rooms);
                          } else {
                            alert('无效的布局文件格式');
                          }
                        } catch (error) {
                          alert('文件读取失败，请检查文件格式');
                        }
                      };
                      reader.readAsText(file);
                    }
                  };
                  input.click();
                }}
                className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors flex items-center space-x-1"
              >
                <Settings className="w-4 h-4" />
                <span>加载布局</span>
              </button>
            </div>
            
            {/* 状态指示器 */}
            <div className="flex items-center space-x-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full" />
                <span className="text-gray-600">房间: {rooms.length}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full" />
                <span className="text-gray-600">设备: {devices.length}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  isSimulationRunning ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                }`} />
                <span className="text-gray-600">
                  模拟: {isSimulationRunning ? '运行中' : '已停止'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  esp32Connected ? 'bg-blue-500' : 'bg-gray-400'
                }`} />
                <span className="text-gray-600">
                  ESP32: {esp32Connected ? '已连接' : '未连接'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  mqttConnected ? 'bg-purple-500' : 'bg-gray-400'
                }`} />
                <span className="text-gray-600">
                  MQTT: {mqttConnected ? '已连接' : '未连接'}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        {/* 标签页导航 */}
        <div className="flex border-t border-gray-200">
          {(['home', 'devices', 'code', 'layout', 'esp32', 'mqtt'] as ActiveTab[]).map(tab => {
            const Icon = getTabIcon(tab);
            const isActive = activeTab === tab;
            
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center space-x-2 px-6 py-3 border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-500 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{getTabLabel(tab)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 主要内容区域 */}
      <main className="flex-1 overflow-hidden">
        {renderTabContent()}
      </main>
    </div>
  );
};