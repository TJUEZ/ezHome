import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Thermometer,
  Droplets,
  Lightbulb,
  Power,
  Wifi,
  WifiOff,
  Activity,
  Settings,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { useDeviceStore } from '../stores/deviceStore';
import { Device, SensorData } from '../types';
import { mqttService } from '../services/mqttService';

export default function Home() {
  const { sensorData, updateSensorData, isConnected, setConnectionStatus } = useAppStore();
  const { devices, updateDevice, addDevice } = useDeviceStore();
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // 初始化MQTT连接和设备
  useEffect(() => {
    initializeMQTT();
    initializeDevices();
    
    // 定时更新传感器数据
    const interval = setInterval(() => {
      updateSensorDataSimulation();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const initializeMQTT = async () => {
    try {
      await mqttService.connect();
      setConnectionStatus(true);
      setConnectionStatus(true);
      
      // 订阅传感器数据主题
      mqttService.subscribe(handleMQTTMessage);
    } catch (error) {
      console.error('MQTT连接失败:', error);
      setConnectionStatus(false);
      setConnectionStatus(false);
    }
  };

  const initializeDevices = () => {
    const initialDevices: Device[] = [
      {
        id: 'led_living_room',
        name: '客厅LED灯',
        type: 'led',
        status: 'online',
        value: false,
        lastUpdate: new Date(),
        topic: 'home/devices/led_living_room',
        isConnected: true,
        description: '客厅主照明灯'
      },
      {
        id: 'led_bedroom',
        name: '卧室LED灯',
        type: 'led',
        status: 'online',
        value: true,
        lastUpdate: new Date(),
        topic: 'home/devices/led_bedroom',
        isConnected: true,
        description: '卧室照明灯'
      },
      {
        id: 'temp_sensor_main',
        name: '主温度传感器',
        type: 'sensor',
        status: 'online',
        value: 23.5,
        lastUpdate: new Date(),
        topic: 'home/sensors/temperature',
        isConnected: true,
        description: '客厅温度监测'
      },
      {
        id: 'humidity_sensor_main',
        name: '主湿度传感器',
        type: 'sensor',
        status: 'online',
        value: 65,
        lastUpdate: new Date(),
        topic: 'home/sensors/humidity',
        isConnected: true,
        description: '客厅湿度监测'
      }
    ];
    
    // 只添加不存在的设备
    initialDevices.forEach(device => {
      if (!devices.find(d => d.id === device.id)) {
        addDevice(device);
      }
    });
  };

  const handleMQTTMessage = (message: any) => {
    try {
      const { topic, payload } = message;
      
      if (topic.includes('sensors/temperature')) {
        const newSensorData: SensorData = {
          ...sensorData,
          temperature: payload.value || payload.temperature || sensorData.temperature,
          timestamp: new Date()
        };
        updateSensorData(newSensorData);
      } else if (topic.includes('sensors/humidity')) {
        const newSensorData: SensorData = {
          ...sensorData,
          humidity: payload.value || payload.humidity || sensorData.humidity,
          timestamp: new Date()
        };
        updateSensorData(newSensorData);
      } else if (topic.includes('devices') && topic.includes('status')) {
        const deviceId = topic.split('/')[2];
        updateDevice(deviceId, {
          status: payload.status || 'online',
          value: payload.value,
          lastUpdate: new Date()
        });
      }
      
      setLastUpdate(new Date());
    } catch (error) {
      console.error('处理MQTT消息失败:', error);
    }
  };

  const updateSensorDataSimulation = () => {
    // 模拟传感器数据变化
    const tempVariation = (Math.random() - 0.5) * 2; // ±1度变化
    const humidityVariation = (Math.random() - 0.5) * 10; // ±5%变化
    
    const newSensorData: SensorData = {
      temperature: Math.max(15, Math.min(35, sensorData.temperature + tempVariation)),
      humidity: Math.max(30, Math.min(80, sensorData.humidity + humidityVariation)),
      timestamp: new Date()
    };
    
    updateSensorData(newSensorData);
    setLastUpdate(new Date());
  };

  const handleDeviceControl = async (deviceId: string, action: string, value?: any) => {
    setLoading(true);
    
    try {
      const device = devices.find(d => d.id === deviceId);
      if (!device) return;
      
      // 发送MQTT控制命令
      const controlPayload = {
        action,
        value,
        timestamp: new Date().toISOString()
      };
      
      const success = await mqttService.publish(
        `${device.topic}/control`,
        JSON.stringify(controlPayload)
      );
      
      if (success) {
        // 乐观更新UI
        updateDevice(deviceId, {
          value,
          lastUpdate: new Date()
        });
      }
    } catch (error) {
      console.error('设备控制错误:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleLED = (deviceId: string, currentValue: boolean) => {
    const newValue = !currentValue;
    handleDeviceControl(deviceId, newValue ? 'turn_on' : 'turn_off', newValue);
  };

  const refreshData = () => {
    updateSensorDataSimulation();
  };

  const getTemperatureTrend = () => {
    const temp = sensorData.temperature;
    if (temp > 25) return { icon: TrendingUp, color: 'text-red-500', text: '偏高' };
    if (temp < 20) return { icon: TrendingDown, color: 'text-blue-500', text: '偏低' };
    return { icon: Minus, color: 'text-green-500', text: '正常' };
  };

  const getHumidityTrend = () => {
    const humidity = sensorData.humidity;
    if (humidity > 70) return { icon: TrendingUp, color: 'text-blue-500', text: '偏高' };
    if (humidity < 40) return { icon: TrendingDown, color: 'text-orange-500', text: '偏低' };
    return { icon: Minus, color: 'text-green-500', text: '适宜' };
  };

  const ledDevices = devices.filter(d => d.type === 'led');
  const sensorDevices = devices.filter(d => d.type === 'sensor');
  const tempTrend = getTemperatureTrend();
  const humidityTrend = getHumidityTrend();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* 页面标题和连接状态 */}
        <div className="flex items-center justify-between">
          <motion.h1 
            className="text-3xl font-bold text-gray-800"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            智能家居控制中心
          </motion.h1>
          
          <div className="flex items-center space-x-4">
            <motion.button
              onClick={refreshData}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              whileTap={{ scale: 0.95 }}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>刷新</span>
            </motion.button>
            
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                isConnected ? 'bg-green-500' : 'bg-red-500'
              }`} />
              <span className={`text-sm font-medium ${
                isConnected ? 'text-green-600' : 'text-red-600'
              }`}>
                {isConnected ? '已连接' : '未连接'}
              </span>
              {isConnected ? 
                <Wifi className="w-4 h-4 text-green-500" /> : 
                <WifiOff className="w-4 h-4 text-red-500" />
              }
            </div>
          </div>
        </div>

        {/* 传感器数据卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ y: -5, shadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-red-100 rounded-lg">
                  <Thermometer className="w-8 h-8 text-red-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">温度</h3>
                  <p className="text-sm text-gray-500">实时监测</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <tempTrend.icon className={`w-5 h-5 ${tempTrend.color}`} />
                <span className={`text-sm font-medium ${tempTrend.color}`}>
                  {tempTrend.text}
                </span>
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-4xl font-bold text-red-600 mb-2">
                {sensorData.temperature.toFixed(1)}°C
              </div>
              <div className="text-sm text-gray-500">
                更新时间: {lastUpdate.toLocaleTimeString()}
              </div>
            </div>
          </motion.div>

          <motion.div
            className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ y: -5, shadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Droplets className="w-8 h-8 text-blue-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">湿度</h3>
                  <p className="text-sm text-gray-500">实时监测</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <humidityTrend.icon className={`w-5 h-5 ${humidityTrend.color}`} />
                <span className={`text-sm font-medium ${humidityTrend.color}`}>
                  {humidityTrend.text}
                </span>
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">
                {sensorData.humidity.toFixed(0)}%
              </div>
              <div className="text-sm text-gray-500">
                更新时间: {lastUpdate.toLocaleTimeString()}
              </div>
            </div>
          </motion.div>
        </div>

        {/* LED设备控制 */}
        <motion.div
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Lightbulb className="w-8 h-8 text-yellow-500" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-800">照明控制</h3>
              <p className="text-sm text-gray-500">管理所有LED设备</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ledDevices.map((device, index) => (
              <motion.div
                key={device.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.1 * index }}
                whileHover={{ scale: 1.02 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${
                      device.value ? 'bg-yellow-100' : 'bg-gray-100'
                    }`}>
                      <Lightbulb className={`w-5 h-5 ${
                        device.value ? 'text-yellow-500' : 'text-gray-400'
                      }`} />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-800">{device.name}</h4>
                      <p className="text-xs text-gray-500">{device.description}</p>
                    </div>
                  </div>
                  
                  <div className={`w-2 h-2 rounded-full ${
                    device.status === 'online' ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                </div>
                
                <motion.button
                  className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                    device.value
                      ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                  onClick={() => toggleLED(device.id, device.value as boolean)}
                  disabled={loading || device.status === 'offline'}
                  whileTap={{ scale: 0.95 }}
                >
                  <div className="flex items-center justify-center space-x-2">
                    <Power className="w-4 h-4" />
                    <span>{device.value ? '关闭' : '开启'}</span>
                  </div>
                </motion.button>
                
                <div className="mt-2 text-xs text-gray-500 text-center">
                  最后更新: {device.lastUpdate.toLocaleTimeString()}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* 系统状态 */}
        <motion.div
          className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Activity className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-800">系统状态</h3>
              <p className="text-sm text-gray-500">设备连接和运行状态</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{devices.filter(d => d.status === 'online').length}</div>
              <div className="text-sm text-gray-600">在线设备</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{devices.filter(d => d.status === 'offline').length}</div>
              <div className="text-sm text-gray-600">离线设备</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{sensorDevices.length}</div>
              <div className="text-sm text-gray-600">传感器</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{ledDevices.length}</div>
              <div className="text-sm text-gray-600">照明设备</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}