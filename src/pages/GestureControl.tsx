import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  CameraOff,
  Hand,
  Eye,
  EyeOff,
  Settings,
  Lightbulb,
  Power,
  RotateCcw,
  Activity,
  Wifi,
  WifiOff,
  AlertCircle,
  CheckCircle,
  Info
} from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { useDeviceStore } from '../stores/deviceStore';
import { usePreferencesStore } from '../stores/preferencesStore';
import { gestureService } from '../services/gestureService';
import { mqttService } from '../services/mqttService';
import { GestureRecognitionResult } from '../types';

interface GestureCommand {
  gesture: string;
  icon: string;
  description: string;
  action: string;
  deviceType?: string;
}

export default function GestureControl() {
  const { gestureDetecting, setGestureDetecting } = useAppStore();
  const { devices, updateDevice } = useDeviceStore();
  const { preferences } = usePreferencesStore();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentGesture, setCurrentGesture] = useState<GestureRecognitionResult | null>(null);
  const [gestureHistory, setGestureHistory] = useState<GestureRecognitionResult[]>([]);
  const [showVideo, setShowVideo] = useState(true);
  const [error, setError] = useState<string>('');
  const [isConnected, setIsConnected] = useState(false);
  const [sensitivity, setSensitivity] = useState(preferences.gestureSensitivity);
  const [commandExecutions, setCommandExecutions] = useState<{[key: string]: number}>({});
  
  // 手势命令配置
  const gestureCommands: GestureCommand[] = [
    {
      gesture: 'thumbs_up',
      icon: '👍',
      description: '开启照明设备',
      action: 'turn_on',
      deviceType: 'light'
    },
    {
      gesture: 'fist',
      icon: '✊',
      description: '关闭照明设备',
      action: 'turn_off',
      deviceType: 'light'
    },
    {
      gesture: 'peace',
      icon: '✌️',
      description: '查询设备状态',
      action: 'query_status'
    },
    {
      gesture: 'open_hand',
      icon: '✋',
      description: '重置所有设备',
      action: 'reset_all'
    },
    {
      gesture: 'point',
      icon: '👉',
      description: '切换设备状态',
      action: 'toggle',
      deviceType: 'light'
    },
    {
      gesture: 'ok_sign',
      icon: '👌',
      description: '确认操作',
      action: 'confirm'
    }
  ];
  
  useEffect(() => {
    initializeServices();
    
    return () => {
      gestureService.stopDetection();
    };
  }, []);
  
  useEffect(() => {
    // 更新手势识别灵敏度
    if (isInitialized) {
      gestureService.setSensitivity(sensitivity);
    }
  }, [sensitivity, isInitialized]);
  
  const initializeServices = async () => {
    try {
      // 初始化MQTT连接
      const mqttConnected = await mqttService.connect();
      setIsConnected(mqttConnected);
      
      // 初始化手势识别服务
      const gestureInitialized = await gestureService.initialize();
      if (gestureInitialized) {
        setIsInitialized(true);
        gestureService.setResultCallback(handleGestureResult);
        gestureService.setSensitivity(sensitivity);
        setError('');
      } else {
        setError('手势识别初始化失败，请检查摄像头权限');
      }
    } catch (error) {
      console.error('服务初始化错误:', error);
      setError('服务初始化失败，请刷新页面重试');
    }
  };
  
  const handleGestureResult = (result: GestureRecognitionResult) => {
    setCurrentGesture(result);
    
    // 添加到历史记录
    setGestureHistory(prev => {
      const newHistory = [result, ...prev.slice(0, 9)];
      return newHistory;
    });
    
    // 处理手势命令
    if (result.confidence >= sensitivity) {
      processGestureCommand(result);
    }
  };
  
  const processGestureCommand = async (result: GestureRecognitionResult) => {
    const command = gestureCommands.find(cmd => cmd.gesture === result.gesture);
    if (!command) {
      console.log(`未识别的手势: ${result.gesture}`);
      return;
    }
    
    // 更新命令执行计数
    setCommandExecutions(prev => ({
      ...prev,
      [result.gesture]: (prev[result.gesture] || 0) + 1
    }));
    
    try {
      switch (command.action) {
        case 'turn_on':
          await executeDeviceControl('turn_on', command.deviceType);
          break;
        case 'turn_off':
          await executeDeviceControl('turn_off', command.deviceType);
          break;
        case 'toggle':
          await executeDeviceToggle(command.deviceType);
          break;
        case 'query_status':
          await queryDeviceStatus();
          break;
        case 'reset_all':
          await resetAllDevices();
          break;
        case 'confirm':
          console.log('操作已确认');
          break;
        default:
          console.log(`未处理的命令: ${command.action}`);
      }
    } catch (error) {
      console.error('处理手势命令失败:', error);
      setError(`执行命令失败: ${command.description}`);
    }
  };
  
  const executeDeviceControl = async (action: string, deviceType?: string) => {
    const targetDevices = deviceType 
      ? devices.filter(d => d.type === deviceType)
      : devices;
    
    for (const device of targetDevices) {
      try {
        const success = mqttService.controlDevice(device.id, action);
        if (success) {
          const newValue = action === 'turn_on';
          updateDevice(device.id, { 
            value: newValue, 
            lastUpdate: new Date(),
            status: 'online'
          });
          console.log(`设备 ${device.name} ${action} 成功`);
        }
      } catch (error) {
        console.error(`控制设备 ${device.name} 失败:`, error);
      }
    }
  };
  
  const executeDeviceToggle = async (deviceType?: string) => {
    const targetDevices = deviceType 
      ? devices.filter(d => d.type === deviceType)
      : devices;
    
    for (const device of targetDevices) {
      try {
        const currentValue = device.value;
        const newValue = !currentValue;
        const action = newValue ? 'turn_on' : 'turn_off';
        
        const success = mqttService.controlDevice(device.id, action);
        if (success) {
          updateDevice(device.id, { 
            value: newValue, 
            lastUpdate: new Date(),
            status: 'online'
          });
          console.log(`设备 ${device.name} 切换到 ${newValue ? '开启' : '关闭'}`);
        }
      } catch (error) {
        console.error(`切换设备 ${device.name} 失败:`, error);
      }
    }
  };
  
  const queryDeviceStatus = async () => {
    const onlineDevices = devices.filter(d => d.status === 'online').length;
    const totalDevices = devices.length;
    console.log(`设备状态查询: ${onlineDevices}/${totalDevices} 设备在线`);
    
    // 可以在这里添加语音反馈或UI提示
    setError('');
  };
  
  const resetAllDevices = async () => {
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
    console.log('所有设备已重置');
  };
  
  const startGestureDetection = async () => {
    if (!isInitialized || !videoRef.current || !canvasRef.current) {
      setError('手势检测未准备就绪，请检查摄像头权限');
      return;
    }
    
    try {
      const success = await gestureService.startDetection(
        videoRef.current,
        canvasRef.current
      );
      
      if (success) {
        setGestureDetecting(true);
        setError('');
      } else {
        setError('启动手势检测失败，请检查摄像头权限');
      }
    } catch (error) {
      console.error('启动手势检测错误:', error);
      setError('摄像头访问被拒绝或不可用');
    }
  };
  
  const stopGestureDetection = () => {
    gestureService.stopDetection();
    setGestureDetecting(false);
    setCurrentGesture(null);
  };
  
  const toggleGestureDetection = () => {
    if (gestureDetecting) {
      stopGestureDetection();
    } else {
      if (preferences.gestureEnabled) {
        startGestureDetection();
      } else {
        setError('手势功能已在设置中禁用');
      }
    }
  };
  
  const toggleVideoDisplay = () => {
    setShowVideo(!showVideo);
  };
  
  const clearHistory = () => {
    setGestureHistory([]);
    setCommandExecutions({});
  };
  
  const getGestureCommand = (gesture: string) => {
    return gestureCommands.find(cmd => cmd.gesture === gesture);
  };
  
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* 页面标题 */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-2">手势控制中心</h1>
          <p className="text-gray-600">通过手势识别控制您的智能设备</p>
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
              <h3 className="text-xl font-semibold text-gray-800">摄像头控制</h3>
              <div className="flex items-center space-x-2">
                <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
                  isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                  <span>{isConnected ? '已连接' : '未连接'}</span>
                </div>
                <motion.button
                  className={`p-2 rounded-lg transition-colors ${
                    showVideo
                      ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                  }`}
                  onClick={toggleVideoDisplay}
                  whileTap={{ scale: 0.95 }}
                >
                  {showVideo ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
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

            {/* 视频显示区域 */}
            <div className="relative mb-6">
              <div className={`relative bg-gray-900 rounded-lg overflow-hidden transition-all duration-300 ${
                showVideo ? 'h-80' : 'h-20'
              }`}>
                <video
                  ref={videoRef}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    showVideo ? 'opacity-100' : 'opacity-0'
                  }`}
                  autoPlay
                  muted
                  playsInline
                />
                <canvas
                  ref={canvasRef}
                  className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
                    showVideo ? 'opacity-100' : 'opacity-0'
                  }`}
                  width={640}
                  height={480}
                />

                {/* 控制按钮 */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                  <motion.button
                    className={`px-6 py-3 rounded-full font-medium transition-all flex items-center space-x-2 ${
                      gestureDetecting
                        ? 'bg-red-500 hover:bg-red-600 text-white'
                        : 'bg-blue-500 hover:bg-blue-600 text-white'
                    }`}
                    onClick={toggleGestureDetection}
                    disabled={!isInitialized}
                    whileTap={{ scale: 0.95 }}
                  >
                    {gestureDetecting ? (
                      <><CameraOff className="w-5 h-5" /><span>停止检测</span></>
                    ) : (
                      <><Camera className="w-5 h-5" /><span>开始检测</span></>
                    )}
                  </motion.button>
                </div>

                {/* 状态指示器 */}
                <div className="absolute top-4 right-4 flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${
                    gestureDetecting ? 'bg-red-500 animate-pulse' : 'bg-gray-400'
                  }`} />
                  <span className="text-white text-sm">
                    {gestureDetecting ? '检测中' : '已停止'}
                  </span>
                </div>

                {/* 灵敏度控制 */}
                {showVideo && (
                  <div className="absolute top-4 left-4 bg-black bg-opacity-50 rounded-lg p-3">
                    <label className="block text-white text-sm mb-2">检测灵敏度</label>
                    <input
                      type="range"
                      min="0.3"
                      max="0.9"
                      step="0.1"
                      value={sensitivity}
                      onChange={(e) => setSensitivity(Number(e.target.value))}
                      className="w-24 h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="text-white text-xs mt-1">
                      {(sensitivity * 100).toFixed(0)}%
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 当前手势显示 */}
            <AnimatePresence>
              {currentGesture && (
                <motion.div
                  className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 mb-4 border border-blue-200"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <span className="text-4xl">
                        {getGestureCommand(currentGesture.gesture)?.icon || '🤚'}
                      </span>
                      <div>
                        <p className="font-semibold text-gray-800">
                          {getGestureCommand(currentGesture.gesture)?.description || '未知手势'}
                        </p>
                        <p className={`text-sm font-medium ${
                          getConfidenceColor(currentGesture.confidence)
                        }`}>
                          置信度: {(currentGesture.confidence * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {currentGesture.confidence >= sensitivity ? (
                        <CheckCircle className="w-6 h-6 text-green-500" />
                      ) : (
                        <Info className="w-6 h-6 text-yellow-500" />
                      )}
                      <Hand className="w-6 h-6 text-blue-500" />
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
            {/* 手势指南 */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">手势指令</h3>
              <div className="space-y-3">
                {gestureCommands.map((command, index) => (
                  <motion.div
                    key={command.gesture}
                    className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 * index }}
                  >
                    <span className="text-2xl">{command.icon}</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-800">
                        {command.description}
                      </p>
                      <p className="text-xs text-gray-500">
                        执行次数: {commandExecutions[command.gesture] || 0}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* 手势历史 */}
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
                {gestureHistory.length > 0 ? (
                  gestureHistory.map((gesture, index) => {
                    const command = getGestureCommand(gesture.gesture);
                    return (
                      <motion.div
                        key={`${gesture.gesture}-${index}`}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{command?.icon || '🤚'}</span>
                          <div>
                            <p className="text-xs font-medium text-gray-700">
                              {command?.description || '未知手势'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {gesture.timestamp?.toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs font-medium ${
                          getConfidenceColor(gesture.confidence)
                        }`}>
                          {(gesture.confidence * 100).toFixed(0)}%
                        </span>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">暂无识别记录</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}