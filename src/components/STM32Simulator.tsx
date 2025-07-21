import React, { useState, useCallback } from 'react';
import { HomeLayoutEditor } from './HomeLayoutEditor';
import { STM32HardwarePanel } from './STM32HardwarePanel';
import { DeviceLibrary } from './DeviceLibrary';
import { CodeGenerator } from './CodeGenerator';
import { LayoutManager } from './LayoutManager';
import { Home, Cpu, Library, Code, Settings, ArrowLeft } from 'lucide-react';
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

type ActiveTab = 'home' | 'devices' | 'code' | 'layout';

export const STM32Simulator: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [isSimulationRunning, setIsSimulationRunning] = useState(false);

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
  }, [handleUpdateDevice]);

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
            </div>
          </div>
        </div>
        
        {/* 标签页导航 */}
        <div className="flex border-t border-gray-200">
          {(['home', 'devices', 'code', 'layout'] as ActiveTab[]).map(tab => {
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