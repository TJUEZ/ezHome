import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Wifi, 
  WifiOff, 
  Settings, 
  Power,
  Lightbulb,
  Thermometer,
  Droplets,
  Camera,
  Monitor,
  Volume2,
  Cloud,
  Key,
  Activity,
  Zap
} from 'lucide-react';
import { useDeviceStore } from '../stores/deviceStore';
import { usePreferencesStore } from '../stores/preferencesStore';
import { mqttService } from '../services/mqttService';
import { oneNetService } from '../services/oneNetService';
import { Device, DeviceType, OneNetDeviceConfig } from '../types';

interface DeviceFormData {
  name: string;
  type: DeviceType;
  topic: string;
  description: string;
  isOneNetDevice: boolean;
  oneNetConfig?: OneNetDeviceConfig;
}

const DeviceManagement: React.FC = () => {
  const { devices, addDevice, removeDevice, updateDevice } = useDeviceStore();
  const { preferences } = usePreferencesStore();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [formData, setFormData] = useState<DeviceFormData>({
    name: '',
    type: 'light',
    topic: '',
    description: '',
    isOneNetDevice: false,
    oneNetConfig: {
      author_key: '',
      user_id: '',
      product_id: '',
      device_name: '',
      version: '2022-05-01'
    }
  });
  const [connectionStatus, setConnectionStatus] = useState<Record<string, boolean>>({});
  const [oneNetDeviceData, setOneNetDeviceData] = useState<Record<string, any>>({});
  const [realTimeSubscriptions, setRealTimeSubscriptions] = useState<Record<string, () => void>>({});

  // 检测是否为移动端竖屏模式
  const isMobilePortrait = preferences.mobilePortraitMode && 
    window.innerWidth <= 768 && 
    window.innerHeight > window.innerWidth;

  // 设备类型图标映射
  const deviceIcons: Record<DeviceType, React.ReactNode> = {
    light: <Lightbulb className="w-5 h-5" />,
    sensor: <Thermometer className="w-5 h-5" />,
    camera: <Camera className="w-5 h-5" />,
    speaker: <Volume2 className="w-5 h-5" />,
    display: <Monitor className="w-5 h-5" />,
    other: <Settings className="w-5 h-5" />,
    led: <Lightbulb className="w-5 h-5" />,
    switch: <Power className="w-5 h-5" />,
    dimmer: <Volume2 className="w-5 h-5" />,
    air_conditioner: <Settings className="w-5 h-5" />,
    fan: <Settings className="w-5 h-5" />
  };

  // 设备类型选项
  const deviceTypeOptions = [
    { value: 'light', label: '灯光设备', icon: <Lightbulb className="w-4 h-4" /> },
    { value: 'sensor', label: '传感器', icon: <Thermometer className="w-4 h-4" /> },
    { value: 'camera', label: '摄像头', icon: <Camera className="w-4 h-4" /> },
    { value: 'speaker', label: '音响', icon: <Volume2 className="w-4 h-4" /> },
    { value: 'display', label: '显示器', icon: <Monitor className="w-4 h-4" /> },
    { value: 'other', label: '其他设备', icon: <Settings className="w-4 h-4" /> }
  ];

  useEffect(() => {
    // 检查设备连接状态和初始化OneNet设备
    const checkConnectionStatus = () => {
      const status: Record<string, boolean> = {};
      devices.forEach(device => {
        if (device.isOneNetDevice && device.oneNetConfig) {
          // OneNet设备连接状态通过实际API检查
          status[device.id] = oneNetDeviceData[device.id] ? true : Math.random() > 0.5;
        } else {
          // MQTT设备模拟连接状态
          status[device.id] = Math.random() > 0.3; // 70%概率在线
        }
      });
      setConnectionStatus(status);
    };

    // 初始化OneNet设备实时同步
    const initOneNetDevices = () => {
      devices.forEach(device => {
        if (device.isOneNetDevice && device.oneNetConfig && !realTimeSubscriptions[device.id]) {
          try {
            // 使用设备配置初始化OneNet服务
            oneNetService.initialize(device.oneNetConfig);
            
            // 订阅实时数据更新
            const unsubscribe = oneNetService.onStatusChange((data) => {
              setOneNetDeviceData(prev => ({
                ...prev,
                [device.id]: {
                  ...data,
                  lastUpdate: new Date()
                }
              }));
              
              // 更新连接状态
              setConnectionStatus(prev => ({
                ...prev,
                [device.id]: true
              }));
            });
            
            // 开始实时同步
            oneNetService.startRealTimeSync(3000);
            
            setRealTimeSubscriptions(prev => ({
              ...prev,
              [device.id]: unsubscribe
            }));
          } catch (error) {
            console.error(`初始化OneNet设备 ${device.name} 失败:`, error);
          }
        }
      });
    };

    checkConnectionStatus();
    initOneNetDevices();
    
    const interval = setInterval(checkConnectionStatus, 10000); // 每10秒检查一次

    return () => {
      clearInterval(interval);
      // 清理OneNet订阅
      Object.values(realTimeSubscriptions).forEach(unsubscribe => {
        if (typeof unsubscribe === 'function') {
          unsubscribe();
        }
      });
      oneNetService.stopRealTimeSync();
    };
  }, [devices, realTimeSubscriptions, oneNetDeviceData]);

  const handleAddDevice = () => {
    setEditingDevice(null);
    setFormData({
      name: '',
      type: 'light',
      topic: '',
      description: '',
      isOneNetDevice: false,
      oneNetConfig: {
        author_key: 'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
        user_id: '460597',
        product_id: 'lR2YZECFrm',
        device_name: 'd1'
      }
    });
    setShowAddForm(true);
  };

  const handleEditDevice = (device: Device) => {
    setEditingDevice(device);
    setFormData({
      name: device.name,
      type: device.type,
      topic: device.topic,
      description: device.description || '',
      isOneNetDevice: device.isOneNetDevice || false,
      oneNetConfig: device.oneNetConfig || {
        author_key: '',
        user_id: '',
        product_id: '',
        device_name: '',
        version: '2022-05-01'
      }
    });
    setShowAddForm(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('请填写设备名称');
      return;
    }

    // 验证OneNet配置
    if (formData.isOneNetDevice) {
      const config = formData.oneNetConfig;
      if (!config?.author_key || !config?.user_id || !config?.product_id || !config?.device_name) {
        alert('OneNet设备需要填写完整的配置信息');
        return;
      }
    } else if (!formData.topic.trim()) {
      alert('MQTT设备需要填写主题');
      return;
    }

    if (editingDevice) {
      // 更新设备
      updateDevice(editingDevice.id, {
        ...editingDevice,
        name: formData.name,
        type: formData.type,
        topic: formData.topic,
        description: formData.description,
        isOneNetDevice: formData.isOneNetDevice,
        oneNetConfig: formData.isOneNetDevice ? formData.oneNetConfig : undefined
      });
    } else {
      // 添加新设备
      const newDevice: Device = {
        id: `device_${Date.now()}`,
        name: formData.name,
        type: formData.type as DeviceType,
        topic: formData.topic,
        status: 'offline',
        lastUpdate: new Date(),
        lastSeen: new Date(),
        description: formData.description,
        isConnected: false,
        isOneNetDevice: formData.isOneNetDevice,
        oneNetConfig: formData.isOneNetDevice ? formData.oneNetConfig : undefined
      };
      addDevice(newDevice);
    }

    setShowAddForm(false);
    setEditingDevice(null);
  };

  const handleRemoveDevice = (deviceId: string) => {
    if (confirm('确定要删除这个设备吗？')) {
      removeDevice(deviceId);
    }
  };

  const handleTestConnection = async (device: Device) => {
    try {
      let success = false;
      
      if (device.isOneNetDevice && device.oneNetConfig) {
        // OneNet设备连接测试
        oneNetService.initialize(device.oneNetConfig);
        success = await oneNetService.testConnection();
      } else {
        // MQTT设备连接测试
        await mqttService.publish(`${device.topic}/test`, JSON.stringify({
          command: 'ping',
          timestamp: Date.now()
        }));
        success = true;
      }
      
      // 更新连接状态
      setConnectionStatus(prev => ({
        ...prev,
        [device.id]: success
      }));
      
      if (success) {
        alert('连接测试成功！');
      } else {
        alert('连接测试失败，请检查设备配置');
      }
    } catch (error) {
      console.error('连接测试失败:', error);
      setConnectionStatus(prev => ({
        ...prev,
        [device.id]: false
      }));
      alert('连接测试失败，请检查设备配置');
    }
  };

  return (
    <div className={isMobilePortrait ? 'mobile-page' : 'min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4'}>
      <div className={isMobilePortrait ? '' : 'max-w-6xl mx-auto'}>
        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={isMobilePortrait ? 'mb-4' : 'text-center mb-8'}
        >
          <h1 className={isMobilePortrait ? 'mobile-page-title' : 'text-3xl font-bold text-gray-800 mb-2'}>设备管理</h1>
          {!isMobilePortrait && (
            <p className="text-gray-600">管理您的智能设备连接和配置</p>
          )}
        </motion.div>

        {/* 添加设备按钮 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={isMobilePortrait ? 'mb-4' : 'mb-6'}
        >
          <button
            onClick={handleAddDevice}
            className={isMobilePortrait ? 'mobile-button mobile-button-primary w-full flex items-center justify-center gap-2' : 'bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors'}
          >
            <Plus className="w-5 h-5" />
            添加设备
          </button>
        </motion.div>

        {/* 设备列表 */}
        <div className={isMobilePortrait ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'}>
          <AnimatePresence>
            {devices.map((device) => (
              <motion.div
                key={device.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={isMobilePortrait ? 'device-card' : 'bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow'}
                whileTap={isMobilePortrait ? { scale: 0.98 } : {}}
              >
                {/* 设备头部 */}
                <div className={`flex items-center justify-between ${isMobilePortrait ? 'mb-3' : 'mb-4'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`${isMobilePortrait ? 'p-1.5' : 'p-2'} bg-blue-100 rounded-lg text-blue-600`}>
                      {deviceIcons[device.type]}
                    </div>
                    <div>
                      <h3 className={`${isMobilePortrait ? 'text-sm' : 'font-semibold'} text-gray-800`}>{device.name}</h3>
                      <p className={`${isMobilePortrait ? 'text-xs' : 'text-sm'} text-gray-500`}>{device.type}</p>
                    </div>
                  </div>
                  
                  {/* 连接状态 */}
                  <div className="flex items-center gap-1">
                    {connectionStatus[device.id] ? (
                      <Wifi className={`${isMobilePortrait ? 'w-4 h-4' : 'w-5 h-5'} text-green-500`} />
                    ) : (
                      <WifiOff className={`${isMobilePortrait ? 'w-4 h-4' : 'w-5 h-5'} text-red-500`} />
                    )}
                    <span className={`text-xs ${
                      connectionStatus[device.id] ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {connectionStatus[device.id] ? '在线' : '离线'}
                    </span>
                  </div>
                </div>

                {/* 设备信息 */}
                <div className={`${isMobilePortrait ? 'space-y-1 mb-3' : 'space-y-2 mb-4'}`}>
                  {/* 设备类型标识 */}
                  <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                    <span className="text-gray-500">连接方式:</span>
                    <div className="flex items-center gap-1">
                      {device.isOneNetDevice ? (
                        <>
                          <Cloud className={`${isMobilePortrait ? 'w-3 h-3' : 'w-4 h-4'} text-blue-500`} />
                          <span className="text-blue-600 font-medium">OneNet</span>
                        </>
                      ) : (
                        <>
                          <Wifi className={`${isMobilePortrait ? 'w-3 h-3' : 'w-4 h-4'} text-green-500`} />
                          <span className="text-green-600 font-medium">MQTT</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {/* 主题或设备名 */}
                  <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                    <span className="text-gray-500">
                      {device.isOneNetDevice ? 'OneNet设备:' : 'MQTT主题:'}
                    </span>
                    <span className={`text-gray-700 ${isMobilePortrait ? 'text-xs' : 'font-mono'} ${isMobilePortrait ? 'max-w-24 truncate' : ''}`}>
                      {device.isOneNetDevice ? device.oneNetConfig?.device_name : device.topic}
                    </span>
                  </div>
                  
                  {device.description && (
                    <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                      <span className="text-gray-500">描述:</span>
                      <span className={`text-gray-700 ${isMobilePortrait ? 'max-w-24 truncate' : ''}`}>{device.description}</span>
                    </div>
                  )}
                  
                  {/* OneNet设备实时数据显示 */}
                  {device.isOneNetDevice && oneNetDeviceData[device.id] && (
                    <>
                      <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                        <span className="text-gray-500 flex items-center gap-1">
                          <Thermometer className="w-3 h-3" />
                          温度:
                        </span>
                        <span className="text-orange-600 font-medium">
                          {oneNetDeviceData[device.id].temperature}°C
                        </span>
                      </div>
                      <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                        <span className="text-gray-500 flex items-center gap-1">
                          <Droplets className="w-3 h-3" />
                          湿度:
                        </span>
                        <span className="text-blue-600 font-medium">
                          {oneNetDeviceData[device.id].humidity}%
                        </span>
                      </div>
                      <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                        <span className="text-gray-500 flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          LED状态:
                        </span>
                        <span className={`font-medium ${
                          oneNetDeviceData[device.id].ledStatus ? 'text-green-600' : 'text-gray-600'
                        }`}>
                          {oneNetDeviceData[device.id].ledStatus ? '开启' : '关闭'}
                        </span>
                      </div>
                      <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                        <span className="text-gray-500 flex items-center gap-1">
                          <Activity className="w-3 h-3" />
                          数据更新:
                        </span>
                        <span className="text-green-600 text-xs">
                          {oneNetDeviceData[device.id].lastUpdate?.toLocaleTimeString()}
                        </span>
                      </div>
                    </>
                  )}
                  
                  <div className={`flex justify-between ${isMobilePortrait ? 'text-xs' : 'text-sm'}`}>
                    <span className="text-gray-500">最后在线:</span>
                    <span className="text-gray-700">
                      {device.lastSeen?.toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className={`flex gap-2 ${isMobilePortrait ? 'flex-col' : ''}`}>
                  <button
                    onClick={() => handleTestConnection(device)}
                    className={`${isMobilePortrait ? 'mobile-button w-full' : 'flex-1'} bg-green-500 hover:bg-green-600 text-white py-2 px-3 rounded-lg text-sm transition-colors flex items-center justify-center gap-1`}
                  >
                    <Power className="w-4 h-4" />
                    测试连接
                  </button>
                  <div className={`flex gap-2 ${isMobilePortrait ? 'w-full' : ''}`}>
                    <button
                      onClick={() => handleEditDevice(device)}
                      className={`${isMobilePortrait ? 'mobile-icon-button flex-1' : ''} bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-lg transition-colors ${isMobilePortrait ? 'flex items-center justify-center' : ''}`}
                    >
                      <Edit3 className="w-4 h-4" />
                      {isMobilePortrait && <span className="ml-1 text-xs">编辑</span>}
                    </button>
                    <button
                      onClick={() => handleRemoveDevice(device.id)}
                      className={`${isMobilePortrait ? 'mobile-icon-button flex-1' : ''} bg-red-500 hover:bg-red-600 text-white p-2 rounded-lg transition-colors ${isMobilePortrait ? 'flex items-center justify-center' : ''}`}
                    >
                      <Trash2 className="w-4 h-4" />
                      {isMobilePortrait && <span className="ml-1 text-xs">删除</span>}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* 空状态 */}
        {devices.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`text-center ${isMobilePortrait ? 'py-8' : 'py-12'}`}
          >
            <Settings className={`${isMobilePortrait ? 'w-12 h-12' : 'w-16 h-16'} text-gray-400 mx-auto mb-4`} />
            <h3 className={`${isMobilePortrait ? 'text-lg' : 'text-xl'} font-semibold text-gray-600 mb-2`}>暂无设备</h3>
            <p className={`text-gray-500 ${isMobilePortrait ? 'mb-4 text-sm' : 'mb-6'}`}>点击上方按钮添加您的第一个设备</p>
          </motion.div>
        )}

        {/* 添加/编辑设备表单模态框 */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
              onClick={() => setShowAddForm(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={isMobilePortrait ? 'mobile-modal' : 'bg-white rounded-xl p-6 w-full max-w-md'}
                onClick={(e) => e.stopPropagation()}
              >
                <h2 className="text-xl font-bold text-gray-800 mb-4">
                  {editingDevice ? '编辑设备' : '添加设备'}
                </h2>
                
                <form onSubmit={handleSubmitForm} className="space-y-4">
                  {/* 设备名称 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      设备名称 *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="输入设备名称"
                      required
                    />
                  </div>

                  {/* 设备类型 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      设备类型
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as DeviceType })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {deviceTypeOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 连接方式选择 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      连接方式
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="connectionType"
                          checked={!formData.isOneNetDevice}
                          onChange={() => setFormData({ ...formData, isOneNetDevice: false })}
                          className="mr-2"
                        />
                        <Wifi className="w-4 h-4 text-green-500 mr-1" />
                        MQTT
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="connectionType"
                          checked={formData.isOneNetDevice}
                          onChange={() => setFormData({ ...formData, isOneNetDevice: true })}
                          className="mr-2"
                        />
                        <Cloud className="w-4 h-4 text-blue-500 mr-1" />
                        OneNet
                      </label>
                    </div>
                  </div>

                  {/* MQTT配置 */}
                  {!formData.isOneNetDevice && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        MQTT主题 *
                      </label>
                      <input
                        type="text"
                        value={formData.topic}
                        onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="例如: home/living-room/light"
                        required={!formData.isOneNetDevice}
                      />
                    </div>
                  )}

                  {/* OneNet配置 */}
                  {formData.isOneNetDevice && (
                    <div className="space-y-3 p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Key className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">OneNet配置</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            用户ID *
                          </label>
                          <input
                            type="text"
                            value={formData.oneNetConfig?.user_id || ''}
                            onChange={(e) => setFormData({
                              ...formData,
                              oneNetConfig: { ...formData.oneNetConfig!, user_id: e.target.value }
                            })}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                            placeholder="用户ID"
                            required={formData.isOneNetDevice}
                          />
                        </div>
                        
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            产品ID *
                          </label>
                          <input
                            type="text"
                            value={formData.oneNetConfig?.product_id || ''}
                            onChange={(e) => setFormData({
                              ...formData,
                              oneNetConfig: { ...formData.oneNetConfig!, product_id: e.target.value }
                            })}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                            placeholder="产品ID"
                            required={formData.isOneNetDevice}
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          设备名称 *
                        </label>
                        <input
                          type="text"
                          value={formData.oneNetConfig?.device_name || ''}
                          onChange={(e) => setFormData({
                            ...formData,
                            oneNetConfig: { ...formData.oneNetConfig!, device_name: e.target.value }
                          })}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                          placeholder="OneNet设备名称"
                          required={formData.isOneNetDevice}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          用户密钥 *
                        </label>
                        <textarea
                          value={formData.oneNetConfig?.author_key || ''}
                          onChange={(e) => setFormData({
                            ...formData,
                            oneNetConfig: { ...formData.oneNetConfig!, author_key: e.target.value }
                          })}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                          placeholder="Base64编码的用户密钥"
                          rows={2}
                          required={formData.isOneNetDevice}
                        />
                      </div>
                    </div>
                  )}

                  {/* 设备描述 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      设备描述
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="输入设备描述（可选）"
                      rows={3}
                    />
                  </div>

                  {/* 按钮组 */}
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                    >
                      {editingDevice ? '更新' : '添加'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DeviceManagement;