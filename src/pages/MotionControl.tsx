import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Smartphone,
  Activity,
  Zap,
  RotateCcw,
  Waves,
  Play,
  Pause,
  Settings,
  Wifi,
  WifiOff,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  BarChart3,
  Gauge
} from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { useDeviceStore } from '../stores/deviceStore';
import { usePreferencesStore } from '../stores/preferencesStore';
import { motionService } from '../services/motionService';
import { mqttService } from '../services/mqttService';
import { MotionRecognitionResult } from '../types';

interface MotionCommand {
  action: string;
  icon: React.ReactNode;
  description: string;
  command: string;
  color: string;
}

export default function MotionControl() {
  const { motionDetecting, setMotionDetecting, isConnected } = useAppStore();
  const { devices, updateDevice } = useDeviceStore();
  const { preferences } = usePreferencesStore();
  
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentMotion, setCurrentMotion] = useState<MotionRecognitionResult | null>(null);
  const [motionHistory, setMotionHistory] = useState<MotionRecognitionResult[]>([]);
  const [accelerometerData, setAccelerometerData] = useState({ x: 0, y: 0, z: 0 });
  const [error, setError] = useState<string>('');
  const [sensitivity, setSensitivity] = useState(preferences.motionSensitivity || 0.7);
  const [commandExecutions, setCommandExecutions] = useState<{[key: string]: number}>({});
  const [motionIntensity, setMotionIntensity] = useState(0);
  const [calibrationData, setCalibrationData] = useState({ x: 0, y: 0, z: 0 });
  
  // 动作命令配置
  const motionCommands: MotionCommand[] = [
    {
      action: 'shake',
      icon: <Zap className="w-6 h-6" />,
      description: '摇晃设备 - 开关照明',
      command: 'toggle_lights',
      color: 'text-yellow-500'
    },
    {
      action: 'tap',
      icon: <Activity className="w-6 h-6" />,
      description: '轻敲设备 - 查询温度',
      command: 'query_temperature',
      color: 'text-blue-500'
    },
    {
      action: 'rotate',
      icon: <RotateCcw className="w-6 h-6" />,
      description: '旋转设备 - 调节亮度',
      command: 'adjust_brightness',
      color: 'text-green-500'
    },
    {
      action: 'wave',
      icon: <Waves className="w-6 h-6" />,
      description: '挥手动作 - 查询状态',
      command: 'query_status',
      color: 'text-purple-500'
    },
    {
      action: 'flip',
      icon: <Smartphone className="w-6 h-6" />,
      description: '翻转设备 - 重置设备',
      command: 'reset_devices',
      color: 'text-red-500'
    },
    {
      action: 'tilt',
      icon: <TrendingUp className="w-6 h-6" />,
      description: '倾斜设备 - 场景切换',
      command: 'switch_scene',
      color: 'text-indigo-500'
    }
  ];
  
  useEffect(() => {
    initializeMotionService();
    
    return () => {
      motionService.stopDetection();
    };
  }, []);
  
  useEffect(() => {
    // 定期更新加速度数据显示
    let interval: NodeJS.Timeout;
    
    if (motionDetecting) {
      interval = setInterval(() => {
        const data = motionService.getCurrentAcceleration();
        if (data) {
          setAccelerometerData(data);
          
          // 计算运动强度
          const magnitude = Math.sqrt(
            Math.pow(data.x - calibrationData.x, 2) +
            Math.pow(data.y - calibrationData.y, 2) +
            Math.pow(data.z - calibrationData.z, 2)
          );
          setMotionIntensity(magnitude);
        }
      }, 100);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [motionDetecting, calibrationData]);
  
  useEffect(() => {
    // 更新动作识别灵敏度
    if (isInitialized) {
      motionService.setSensitivity(sensitivity);
    }
  }, [sensitivity, isInitialized]);
  
  const initializeMotionService = async () => {
    try {
      const initialized = await motionService.initialize();
      if (initialized) {
        setIsInitialized(true);
        
        // 设置动作识别回调
        motionService.setResultCallback(handleMotionResult);
        motionService.setSensitivity(sensitivity);
        
        // 校准设备
        await calibrateDevice();
        
        setError('');
      } else {
        setError('动作识别初始化失败 - 设备可能不支持运动传感器');
      }
    } catch (error) {
      console.error('动作识别初始化错误:', error);
      setError('动作识别服务不可用，请确保在HTTPS环境下使用');
    }
  };
  
  const calibrateDevice = async () => {
    // 获取当前静止状态的加速度作为校准基准
    const data = motionService.getCurrentAcceleration();
    if (data) {
      setCalibrationData(data);
      console.log('设备校准完成:', data);
    }
  };
  
  const handleMotionResult = (result: MotionRecognitionResult) => {
    if (result.confidence < sensitivity) {
      return; // 置信度低于阈值，忽略
    }
    
    setCurrentMotion(result);
    
    // 添加到历史记录
    setMotionHistory(prev => {
      const newHistory = [result, ...prev.slice(0, 9)];
      return newHistory;
    });
    
    // 更新命令执行计数
    setCommandExecutions(prev => ({
      ...prev,
      [result.action]: (prev[result.action] || 0) + 1
    }));
    
    // 处理动作命令
    processMotionCommand(result);
  };
  
  const processMotionCommand = async (result: MotionRecognitionResult) => {
    const command = motionCommands.find(cmd => cmd.action === result.action);
    if (!command) {
      console.log(`未识别的动作: ${result.action}`);
      return;
    }
    
    try {
      switch (command.command) {
        case 'toggle_lights':
          await toggleLights();
          break;
        case 'query_temperature':
          await queryTemperature();
          break;
        case 'adjust_brightness':
          await adjustBrightness();
          break;
        case 'query_status':
          await queryAllDevices();
          break;
        case 'reset_devices':
          await resetAllDevices();
          break;
        case 'switch_scene':
          await switchScene();
          break;
        default:
          console.log(`未处理的命令: ${command.command}`);
      }
    } catch (error) {
      console.error('处理动作命令失败:', error);
      setError(`执行命令失败: ${command.description}`);
    }
  };
  
  const toggleLights = async () => {
    const lightDevices = devices.filter(d => d.type === 'light' || d.type === 'led');
    
    for (const device of lightDevices) {
      try {
        const newValue = !device.value;
        const action = newValue ? 'turn_on' : 'turn_off';
        
        const success = mqttService.controlDevice(device.id, action);
        if (success) {
          updateDevice(device.id, { 
            value: newValue, 
            lastUpdate: new Date(),
            status: 'online'
          });
          console.log(`摇晃控制: ${device.name} ${newValue ? '开启' : '关闭'}`);
        }
      } catch (error) {
        console.error(`控制设备 ${device.name} 失败:`, error);
      }
    }
  };
  
  const queryTemperature = async () => {
    // 这里应该从传感器数据获取温度
    const temperature = 23.5; // 模拟温度数据
    console.log(`轻敲查询: 当前温度 ${temperature.toFixed(1)}°C`);
    
    // 语音播报温度
    if (preferences.voiceFeedback && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(
        `当前温度是 ${temperature.toFixed(1)} 摄氏度`
      );
      utterance.lang = 'zh-CN';
      utterance.rate = preferences.speechRate || 1.0;
      utterance.volume = (preferences.volume || 50) / 100;
      speechSynthesis.speak(utterance);
    }
  };
  
  const adjustBrightness = async () => {
    // 根据旋转强度调节亮度
    const brightnessLevel = Math.min(Math.max(motionIntensity * 10, 10), 100);
    console.log(`旋转动作: 调节亮度到 ${brightnessLevel.toFixed(0)}%`);
    
    // 发送亮度调节命令到支持调光的设备
    const dimmableDevices = devices.filter(d => d.type === 'dimmer' || d.capabilities?.includes('brightness'));
    
    for (const device of dimmableDevices) {
      try {
        const success = mqttService.controlDevice(device.id, 'set_brightness', brightnessLevel);
        if (success) {
          updateDevice(device.id, { 
            brightness: brightnessLevel,
            lastUpdate: new Date()
          });
        }
      } catch (error) {
        console.error(`调节设备 ${device.name} 亮度失败:`, error);
      }
    }
  };
  
  const queryAllDevices = async () => {
    const onlineDevices = devices.filter(d => d.status === 'online').length;
    const totalDevices = devices.length;
    
    console.log(`挥手查询: ${onlineDevices}/${totalDevices} 设备在线`);
    
    // 语音播报设备状态
    if (preferences.voiceFeedback && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(
        `当前有 ${onlineDevices} 个设备在线，共 ${totalDevices} 个设备`
      );
      utterance.lang = 'zh-CN';
      utterance.rate = preferences.speechRate || 1.0;
      utterance.volume = (preferences.volume || 50) / 100;
      speechSynthesis.speak(utterance);
    }
  };
  
  const resetAllDevices = async () => {
    console.log('翻转重置: 重置所有设备');
    
    for (const device of devices) {
      if (device.type === 'light' || device.type === 'led') {
        try {
          const success = mqttService.controlDevice(device.id, 'turn_off');
          if (success) {
            updateDevice(device.id, { 
              value: false, 
              lastUpdate: new Date(),
              status: 'online'
            });
          }
        } catch (error) {
          console.error(`重置设备 ${device.name} 失败:`, error);
        }
      }
    }
  };
  
  const switchScene = async () => {
    // 场景切换逻辑
    console.log('倾斜动作: 切换场景模式');
    
    // 可以实现不同的场景模式，如：工作模式、休息模式、睡眠模式等
    const scenes = ['work', 'relax', 'sleep'];
    const currentSceneIndex = Math.floor(Math.random() * scenes.length);
    const selectedScene = scenes[currentSceneIndex];
    
    console.log(`切换到场景: ${selectedScene}`);
  };
  
  const startMotionDetection = async () => {
    if (!isInitialized) {
      setError('动作检测未准备就绪');
      return;
    }
    
    try {
      const success = await motionService.startDetection();
      
      if (success) {
        setMotionDetecting(true);
        setError('');
      } else {
        setError('启动动作检测失败 - 可能需要HTTPS环境或用户授权');
      }
    } catch (error) {
      console.error('启动动作检测错误:', error);
      setError('设备运动权限被拒绝或不可用');
    }
  };
  
  const stopMotionDetection = () => {
    motionService.stopDetection();
    setMotionDetecting(false);
    setCurrentMotion(null);
    setAccelerometerData({ x: 0, y: 0, z: 0 });
    setMotionIntensity(0);
  };
  
  const toggleMotionDetection = () => {
    if (motionDetecting) {
      stopMotionDetection();
    } else {
      if (preferences.motionEnabled) {
        startMotionDetection();
      } else {
        setError('动作功能已在设置中禁用');
      }
    }
  };
  
  const clearHistory = () => {
    setMotionHistory([]);
    setCommandExecutions({});
  };
  
  const getMotionCommand = (action: string) => {
    return motionCommands.find(cmd => cmd.action === action);
  };
  
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  const getAccelerationMagnitude = () => {
    const { x, y, z } = accelerometerData;
    return Math.sqrt(x * x + y * y + z * z);
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* 页面标题 */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-2">动作识别控制</h1>
          <p className="text-gray-600">通过设备运动传感器控制您的智能设备</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 主控制面板 */}
          <motion.div
            className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6 border border-gray-100"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {/* 控制栏 */}
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-800">运动传感器</h3>
              <div className="flex items-center space-x-2">
                <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
                  isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                  <span>{isConnected ? '已连接' : '未连接'}</span>
                </div>
                <motion.button
                  className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                  onClick={calibrateDevice}
                  whileTap={{ scale: 0.95 }}
                >
                  <Settings className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            {/* 错误提示 */}
            <AnimatePresence>
              {error && (
                <motion.div
                  className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-center space-x-2"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <p className="text-red-600 text-sm">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 控制按钮 */}
            <div className="flex justify-center mb-6">
              <motion.button
                className={`px-8 py-4 rounded-xl font-medium transition-all flex items-center space-x-3 ${
                  motionDetecting
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                }`}
                onClick={toggleMotionDetection}
                disabled={!isInitialized}
                whileTap={{ scale: 0.95 }}
              >
                {motionDetecting ? (
                  <><Pause className="w-6 h-6" /><span>停止检测</span></>
                ) : (
                  <><Play className="w-6 h-6" /><span>开始检测</span></>
                )}
              </motion.button>
            </div>

            {/* 加速度数据显示 */}
            {motionDetecting && (
              <motion.div
                className="grid grid-cols-3 gap-4 mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="bg-red-50 rounded-lg p-4 text-center border border-red-100">
                  <p className="text-sm text-gray-600 mb-1">X轴加速度</p>
                  <p className="text-2xl font-bold text-red-600">
                    {accelerometerData.x.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">m/s²</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 text-center border border-green-100">
                  <p className="text-sm text-gray-600 mb-1">Y轴加速度</p>
                  <p className="text-2xl font-bold text-green-600">
                    {accelerometerData.y.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">m/s²</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 text-center border border-blue-100">
                  <p className="text-sm text-gray-600 mb-1">Z轴加速度</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {accelerometerData.z.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">m/s²</p>
                </div>
              </motion.div>
            )}

            {/* 运动强度指示器 */}
            {motionDetecting && (
              <motion.div
                className="mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Gauge className="w-5 h-5 text-purple-500" />
                    <span className="text-sm font-medium text-gray-700">运动强度</span>
                  </div>
                  <span className="text-sm font-bold text-purple-600">
                    {motionIntensity.toFixed(2)} m/s²
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <motion.div
                    className="bg-gradient-to-r from-purple-500 to-indigo-500 h-3 rounded-full"
                    style={{
                      width: `${Math.min(motionIntensity * 20, 100)}%`
                    }}
                    transition={{ duration: 0.1 }}
                  />
                </div>
              </motion.div>
            )}

            {/* 灵敏度调节 */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">检测灵敏度</span>
                <span className="text-sm font-bold text-blue-600">
                  {(sensitivity * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.3"
                max="0.9"
                step="0.1"
                value={sensitivity}
                onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* 当前动作显示 */}
            <AnimatePresence>
              {currentMotion && (
                <motion.div
                  className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 mb-4 border border-purple-200"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="text-purple-500">
                        {getMotionCommand(currentMotion.action)?.icon || <Activity className="w-6 h-6" />}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">
                          {getMotionCommand(currentMotion.action)?.description || '未知动作'}
                        </p>
                        <p className={`text-sm font-medium ${
                          getConfidenceColor(currentMotion.confidence)
                        }`}>
                          置信度: {(currentMotion.confidence * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {currentMotion.confidence >= sensitivity ? (
                        <CheckCircle className="w-6 h-6 text-green-500" />
                      ) : (
                        <AlertCircle className="w-6 h-6 text-yellow-500" />
                      )}
                      <Smartphone className="w-6 h-6 text-purple-500" />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* 侧边栏 */}
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {/* 动作指南 */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">动作指令</h3>
              <div className="space-y-3">
                {motionCommands.map((command, index) => (
                  <motion.div
                    key={command.action}
                    className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 * index }}
                  >
                    <div className={command.color}>
                      {command.icon}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">
                        {command.description}
                      </p>
                      <p className="text-xs text-gray-500">
                        执行次数: {commandExecutions[command.action] || 0}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* 动作历史 */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">识别历史</h3>
                <motion.button
                  className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                  onClick={clearHistory}
                  whileTap={{ scale: 0.95 }}
                >
                  <RotateCcw className="w-4 h-4" />
                </motion.button>
              </div>
              
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {motionHistory.length > 0 ? (
                  motionHistory.map((motionItem, index) => {
                    const command = getMotionCommand(motionItem.action);
                    return (
                      <motion.div
                        key={`${motionItem.action}-${index}`}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <div className="flex items-center space-x-2">
                          <div className={command?.color || 'text-gray-500'}>
                            {command?.icon || <Activity className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="text-xs font-medium text-gray-700">
                              {command?.description || '未知动作'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {motionItem.timestamp?.toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs font-medium ${
                          getConfidenceColor(motionItem.confidence)
                        }`}>
                          {(motionItem.confidence * 100).toFixed(0)}%
                        </span>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">暂无识别记录</p>
                  </div>
                )}
              </div>
            </div>

            {/* 使用提示 */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-200">
              <h4 className="text-sm font-semibold text-gray-800 mb-2">使用提示</h4>
              <div className="space-y-2 text-xs text-gray-600">
                <p>• 动作检测需要HTTPS环境和设备运动权限</p>
                <p>• 建议在稳定环境下进行校准以提高识别精度</p>
                <p>• 动作幅度适中，避免过于剧烈的运动</p>
                <p>• 可通过调节灵敏度来适应不同的使用场景</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}