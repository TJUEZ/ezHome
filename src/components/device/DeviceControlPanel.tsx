import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Power, Thermometer, Droplets, Lightbulb } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { usePreferencesStore } from '../../stores/preferencesStore';
import { mqttService } from '../../services/mqttService';
import { Device, SensorData } from '../../types';

interface DeviceControlPanelProps {
  className?: string;
}

export const DeviceControlPanel: React.FC<DeviceControlPanelProps> = ({ className }) => {
  const {
    devices,
    sensorData,
    isConnected,
    updateDevice,
    updateSensorData,
    setConnectionStatus
  } = useAppStore();
  
  const { preferences } = usePreferencesStore();
  const [loading, setLoading] = useState(false);
  
  // 检测是否为移动端竖屏模式
  const isMobilePortrait = preferences.mobilePortraitMode && 
    window.innerWidth <= 768 && 
    window.innerHeight > window.innerWidth;
  
  useEffect(() => {
    // 初始化MQTT连接
    initializeMQTT();
    
    // 模拟初始设备数据
    if (devices.length === 0) {
      initializeDevices();
    }
    
    return () => {
      mqttService.disconnect();
    };
  }, []);
  
  const initializeMQTT = async () => {
    try {
      const connected = await mqttService.connect();
      setConnectionStatus(connected);
      
      if (connected) {
        // 订阅MQTT消息
        mqttService.subscribe((message) => {
          handleMQTTMessage(message);
        });
      }
    } catch (error) {
      console.error('MQTT连接失败:', error);
      setConnectionStatus(false);
    }
  };
  
  const initializeDevices = () => {
    const initialDevices: Device[] = [
      {
        id: 'led_001',
        name: 'LED灯',
        type: 'led',
        status: 'online',
        value: false,
        lastUpdate: new Date(),
        topic: 'home/led_001',
        isConnected: true
      },
      {
        id: 'temp_sensor_001',
        name: '温度传感器',
        type: 'sensor',
        status: 'online',
        value: 25.5,
        lastUpdate: new Date(),
        topic: 'home/temp_sensor_001',
        isConnected: true
      },
      {
        id: 'humidity_sensor_001',
        name: '湿度传感器',
        type: 'sensor',
        status: 'online',
        value: 60,
        lastUpdate: new Date(),
        topic: 'home/humidity_sensor_001',
        isConnected: true
      }
    ];
    
    useAppStore.getState().updateDevices(initialDevices);
  };
  
  const handleMQTTMessage = (message: any) => {
    try {
      const { topic, payload } = message;
      
      if (topic.includes('sensor/data')) {
        // 处理传感器数据
        const newSensorData: SensorData = {
          temperature: payload.temperature || sensorData.temperature,
          humidity: payload.humidity || sensorData.humidity,
          timestamp: new Date()
        };
        updateSensorData(newSensorData);
      } else if (topic.includes('device/status')) {
        // 处理设备状态更新
        const { deviceId, status, value } = payload;
        updateDevice(deviceId, { status, value, lastUpdate: new Date() });
      }
    } catch (error) {
      console.error('处理MQTT消息失败:', error);
    }
  };
  
  const handleDeviceControl = async (deviceId: string, action: string, value?: any) => {
    setLoading(true);
    
    try {
      // 发送MQTT控制命令
      const success = mqttService.controlDevice(deviceId, action, value);
      
      if (success) {
        // 乐观更新UI
        updateDevice(deviceId, { value, lastUpdate: new Date() });
      } else {
        console.error('设备控制失败');
      }
    } catch (error) {
      console.error('设备控制错误:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const toggleLED = (deviceId: string, currentValue: boolean) => {
    handleDeviceControl(deviceId, currentValue ? 'turn_off' : 'turn_on', !currentValue);
  };
  
  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'led':
        return <Lightbulb className="w-6 h-6" />;
      case 'sensor':
        return <Thermometer className="w-6 h-6" />;
      default:
        return <Power className="w-6 h-6" />;
    }
  };
  
  const getStatusColor = (status: string) => {
    return status === 'online' ? 'text-green-500' : 'text-red-500';
  };
  
  return (
    <div className={`${isMobilePortrait ? 'mobile-card' : 'bg-white rounded-lg shadow-lg p-6'} ${className}`}>
      {/* 连接状态 */}
      <div className={`flex items-center justify-between ${isMobilePortrait ? 'mb-4' : 'mb-6'}`}>
        <h2 className={`${isMobilePortrait ? 'mobile-card-title' : 'text-xl font-bold text-gray-800'}`}>
          设备控制面板
        </h2>
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${
            isConnected ? 'bg-green-500' : 'bg-red-500'
          }`} />
          <span className={`text-sm ${
            isConnected ? 'text-green-600' : 'text-red-600'
          }`}>
            {isConnected ? '已连接' : '未连接'}
          </span>
        </div>
      </div>
      
      {/* 传感器数据 */}
      <div className={`${isMobilePortrait ? 'mobile-grid mobile-grid-1 gap-3 mb-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4 mb-6'}`}>
        <motion.div
          className={`bg-blue-50 rounded-lg ${isMobilePortrait ? 'p-3' : 'p-4'}`}
          whileHover={isMobilePortrait ? {} : { scale: 1.02 }}
          whileTap={isMobilePortrait ? { scale: 0.98 } : {}}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center space-x-3">
            <Thermometer className={`${isMobilePortrait ? 'w-6 h-6' : 'w-8 h-8'} text-blue-500`} />
            <div>
              <p className="text-sm text-gray-600">温度</p>
              <p className={`${isMobilePortrait ? 'text-xl' : 'text-2xl'} font-bold text-blue-600`}>
                {sensorData.temperature.toFixed(1)}°C
              </p>
            </div>
          </div>
        </motion.div>
        
        <motion.div
          className={`bg-cyan-50 rounded-lg ${isMobilePortrait ? 'p-3' : 'p-4'}`}
          whileHover={isMobilePortrait ? {} : { scale: 1.02 }}
          whileTap={isMobilePortrait ? { scale: 0.98 } : {}}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center space-x-3">
            <Droplets className={`${isMobilePortrait ? 'w-6 h-6' : 'w-8 h-8'} text-cyan-500`} />
            <div>
              <p className="text-sm text-gray-600">湿度</p>
              <p className={`${isMobilePortrait ? 'text-xl' : 'text-2xl'} font-bold text-cyan-600`}>
                {sensorData.humidity.toFixed(0)}%
              </p>
            </div>
          </div>
        </motion.div>
      </div>
      
      {/* 设备列表 */}
      <div className={isMobilePortrait ? 'space-y-3' : 'space-y-4'}>
        <h3 className={`${isMobilePortrait ? 'text-base' : 'text-lg'} font-semibold text-gray-700`}>
          设备列表
        </h3>
        
        {devices.map((device) => (
          <motion.div
            key={device.id}
            className={`${isMobilePortrait ? 'device-card' : 'border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow'}`}
            whileHover={isMobilePortrait ? {} : { y: -2 }}
            whileTap={isMobilePortrait ? { scale: 0.98 } : {}}
            transition={{ duration: 0.2 }}
          >
            <div className={`flex items-center ${isMobilePortrait ? 'flex-col space-y-3' : 'justify-between'}`}>
              <div className={`flex items-center ${isMobilePortrait ? 'w-full justify-between' : 'space-x-3'}`}>
                <div className={`flex items-center ${isMobilePortrait ? 'space-x-2' : 'space-x-3'}`}>
                  <div className={getStatusColor(device.status)}>
                    {getDeviceIcon(device.type)}
                  </div>
                  <div>
                    <h4 className={`font-medium text-gray-800 ${isMobilePortrait ? 'text-sm' : ''}`}>
                      {device.name}
                    </h4>
                    <p className={`${isMobilePortrait ? 'text-xs' : 'text-sm'} text-gray-500`}>
                      状态: <span className={getStatusColor(device.status)}>{device.status}</span>
                    </p>
                  </div>
                </div>
                
                {device.type === 'sensor' && (
                  <div className="text-right">
                    <p className={`${isMobilePortrait ? 'text-base' : 'text-lg'} font-semibold text-gray-800`}>
                      {typeof device.value === 'number' ? device.value.toFixed(1) : device.value}
                      {device.name.includes('温度') ? '°C' : '%'}
                    </p>
                    <p className={`${isMobilePortrait ? 'text-xs' : 'text-xs'} text-gray-500`}>
                      {device.lastUpdate.toLocaleTimeString()}
                    </p>
                  </div>
                )}
              </div>
              
              {device.type === 'led' && (
                <div className={`${isMobilePortrait ? 'w-full' : 'flex items-center space-x-3'}`}>
                  <motion.button
                    className={`${isMobilePortrait ? 'mobile-button w-full' : 'px-4 py-2 rounded-lg'} font-medium transition-colors ${
                      device.value
                        ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                        : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                    }`}
                    onClick={() => toggleLED(device.id, device.value as boolean)}
                    disabled={loading || device.status === 'offline'}
                    whileTap={{ scale: 0.95 }}
                  >
                    {device.value ? '关闭' : '开启'}
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
      
      {devices.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">暂无设备数据</p>
        </div>
      )}
    </div>
  );
};