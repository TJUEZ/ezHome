import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Power, Thermometer, Droplets, Lightbulb, Wifi, WifiOff, Activity } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { usePreferencesStore } from '../../stores/preferencesStore';
import { oneNetService } from '../../services/onenetService';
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
  const [localSensorData, setLocalSensorData] = useState<SensorData>({
    temperature: 0,
    humidity: 0,
    timestamp: new Date()
  });
  const [ledStatus, setLedStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  // 检测是否为移动端竖屏模式
  const isMobilePortrait = preferences.mobilePortraitMode && 
    window.innerWidth <= 768 && 
    window.innerHeight > window.innerWidth;
  
  useEffect(() => {
    // 初始化OneNet连接
    initializeOneNetConnection();
    
    // 定时获取设备数据
    const interval = setInterval(() => {
      fetchDeviceData();
    }, 3000);
    
    return () => {
      clearInterval(interval);
      oneNetService.stopRealTimeSync();
    };
  }, []);
  
  const initializeOneNetConnection = async () => {
    try {
      setError(null);
      
      // 使用默认配置初始化OneNet服务
      const defaultConfig = {
        author_key: 'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
        user_id: '460597',
        product_id: 'lR2YZECFrm',
        device_name: 'd1'
      };
      oneNetService.initialize(defaultConfig);
      
      // 测试连接
      const connected = await oneNetService.testConnection();
      setConnectionStatus(connected);
      
      if (connected) {
        setRetryCount(0);
        
        // 获取初始数据
        await fetchDeviceData();
        
        // 启动实时同步
        oneNetService.startRealTimeSync(3000);
        oneNetService.onStatusChange((data) => {
          setLocalSensorData({
            temperature: Number(data.temperature) || 0,
            humidity: Number(data.humidity) || 0,
            timestamp: new Date()
          });
          setLedStatus(data.ledStatus);
          setError(null); // 清除错误状态
        });
      } else {
        throw new Error('OneNet连接测试失败');
      }
    } catch (error) {
      console.error('OneNet连接失败:', error);
      setConnectionStatus(false);
      setError(error instanceof Error ? error.message : '连接失败');
      
      // 自动重试机制（最多重试3次）
      if (retryCount < 3) {
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
          initializeOneNetConnection();
        }, 5000);
      }
    }
  };
  
  const fetchDeviceData = async () => {
    try {
      const data = await oneNetService.getSensorData();
      setLocalSensorData({
        temperature: Number(data.temperature) || 0,
        humidity: Number(data.humidity) || 0,
        timestamp: new Date()
      });
      setLedStatus(data.ledStatus);
      setError(null); // 清除错误状态
      
      // 更新设备列表
      const updatedDevices: Device[] = [
        {
          id: 'onenet_led',
          name: 'OneNet LED',
          type: 'led',
          status: 'online',
          value: data.ledStatus,
          lastUpdate: new Date(),
          topic: 'OneNet设备',
          isConnected: true
        },
        {
          id: 'onenet_temp',
          name: '温度传感器',
          type: 'sensor',
          status: 'online',
          value: data.temperature,
          lastUpdate: new Date(),
          topic: 'OneNet设备',
          isConnected: true
        },
        {
          id: 'onenet_humidity',
          name: '湿度传感器',
          type: 'sensor',
          status: 'online',
          value: data.humidity,
          lastUpdate: new Date(),
          topic: 'OneNet设备',
          isConnected: true
        }
      ];
      
      useAppStore.getState().updateDevices(updatedDevices);
    } catch (error) {
      console.error('获取设备数据失败:', error);
      setConnectionStatus(false);
      setError('数据获取失败，请检查网络连接');
    }
  };
  

  
  const handleDeviceControl = async (deviceId: string, action: string, value?: any) => {
    setLoading(true);
    setError(null);
    
    try {
      let success = false;
      
      if (deviceId === 'onenet_led') {
        // OneNet LED控制
        success = await oneNetService.controlLED(value);
        
        if (success) {
          setLedStatus(value);
          // 更新设备状态
          updateDevice(deviceId, { value, lastUpdate: new Date() });
          console.log('LED ' + (value ? 'ON' : 'OFF') + ' !');
          
          // 显示成功提示
          setError(null);
        }
      }
      
      if (!success) {
        throw new Error('设备控制失败');
      }
    } catch (error) {
      console.error('设备控制错误:', error);
      const errorMessage = error instanceof Error ? error.message : '设备控制失败';
      setError(`控制失败: ${errorMessage}`);
      
      // 如果控制失败，尝试重新连接
      if (!isConnected) {
        setTimeout(() => {
          initializeOneNetConnection();
        }, 2000);
      }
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
          OneNet设备控制
        </h2>
        <div className="flex items-center space-x-2">
          {isConnected ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-500" />
          )}
          <div className={`w-3 h-3 rounded-full ${
            isConnected ? 'bg-green-500' : 'bg-red-500'
          }`} />
          <span className={`text-sm ${
            isConnected ? 'text-green-600' : 'text-red-600'
          }`}>
            {isConnected ? 'OneNet已连接' : 'OneNet未连接'}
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
                {(Number(localSensorData.temperature) || 0).toFixed(1)}°C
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
                {(Number(localSensorData.humidity) || 0).toFixed(0)}%
              </p>
            </div>
          </div>
        </motion.div>
      </div>
      
      {/* LED控制区域 */}
      <div className="mb-6">
        <h3 className={`${isMobilePortrait ? 'mobile-section-title' : 'text-lg font-semibold text-gray-700 mb-4'}`}>
          LED控制
        </h3>
        <div className="grid grid-cols-1 gap-3">
          <motion.div
            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center space-x-3">
              <Lightbulb className={`w-5 h-5 ${
                ledStatus ? 'text-yellow-500' : 'text-gray-400'
              }`} />
              <span className={`${isMobilePortrait ? 'mobile-device-name' : 'text-base font-medium text-gray-700'}`}>
                OneNet LED
              </span>
              <span className={`${isMobilePortrait ? 'text-xs' : 'text-sm'} text-gray-500`}>
                {ledStatus ? '开启' : '关闭'}
              </span>
            </div>
            <motion.button
              onClick={() => toggleLED('onenet_led', ledStatus)}
              disabled={loading || !isConnected}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                ledStatus
                  ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                  : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
              } disabled:opacity-50 disabled:cursor-not-allowed ${
                isMobilePortrait ? 'mobile-control-button' : 'text-sm'
              }`}
              whileTap={{ scale: 0.95 }}
            >
              {loading ? '控制中...' : (ledStatus ? '关闭' : '开启')}
            </motion.button>
          </motion.div>
        </div>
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
      
      {/* 错误提示 */}
       {error && (
         <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
           <div className="flex items-center justify-between">
             <div className="flex items-center space-x-2 text-red-600">
               <Activity className="w-4 h-4" />
               <span className={`${isMobilePortrait ? 'text-xs' : 'text-sm'} font-medium`}>
                 {error}
               </span>
             </div>
             <motion.button
               onClick={() => initializeOneNetConnection()}
               disabled={loading}
               className={`px-3 py-1 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition-colors disabled:opacity-50 ${
                 isMobilePortrait ? 'text-xs' : 'text-sm'
               }`}
               whileTap={{ scale: 0.95 }}
             >
               重连
             </motion.button>
           </div>
           {retryCount > 0 && (
             <p className={`${isMobilePortrait ? 'text-xs' : 'text-sm'} text-red-500 mt-2`}>
               重试次数: {retryCount}/3
             </p>
           )}
         </div>
       )}
      
      {/* 连接状态和最后更新时间 */}
      <div className="text-center space-y-2 mt-6">
        {!isConnected && !error && (
          <div className="flex items-center justify-center space-x-2 text-red-500">
            <Activity className="w-4 h-4" />
            <span className={`${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
              正在尝试重新连接OneNet...
            </span>
          </div>
        )}
        <p className={`${isMobilePortrait ? 'text-xs' : 'text-sm'} text-gray-500`}>
          最后更新: {localSensorData.timestamp.toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
};