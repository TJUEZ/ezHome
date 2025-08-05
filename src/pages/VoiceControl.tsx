import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  MessageSquare,
  Lightbulb,
  Thermometer,
  Settings,
  Trash2,
  Plus,
  Send,
  Bot,
  User,
  Loader
} from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { useDeviceStore } from '../stores/deviceStore';
import { usePreferencesStore } from '../stores/preferencesStore';
import { VoiceRecognitionResult, AIProcessingResult } from '../types';
import { voiceService } from '../services/voiceService';
import { aiService } from '../services/aiService';
import { mqttService } from '../services/mqttService';

interface VoiceCommand {
  id: string;
  text: string;
  description: string;
  category: 'lighting' | 'climate' | 'general';
  action: string;
  deviceId?: string;
}

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isProcessing?: boolean;
}

export default function VoiceControl() {
  const { devices } = useDeviceStore();
  const { preferences } = usePreferencesStore();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [volume, setVolume] = useState(preferences.volume * 100);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // 预设语音命令
  const [presetCommands] = useState<VoiceCommand[]>([
    {
      id: 'cmd_1',
      text: '打开客厅灯',
      description: '开启客厅LED灯',
      category: 'lighting',
      action: 'turn_on',
      deviceId: 'led_living_room'
    },
    {
      id: 'cmd_2',
      text: '关闭所有灯',
      description: '关闭所有照明设备',
      category: 'lighting',
      action: 'turn_off_all'
    },
    {
      id: 'cmd_3',
      text: '查看温度',
      description: '获取当前温度信息',
      category: 'climate',
      action: 'get_temperature'
    },
    {
      id: 'cmd_4',
      text: '查看湿度',
      description: '获取当前湿度信息',
      category: 'climate',
      action: 'get_humidity'
    },
    {
      id: 'cmd_5',
      text: '设备状态报告',
      description: '获取所有设备状态',
      category: 'general',
      action: 'device_status'
    }
  ]);

  useEffect(() => {
    // 初始化语音服务
    initializeVoiceService();
    
    // 添加欢迎消息
    setChatMessages([{
      id: 'welcome',
      type: 'assistant',
      content: '您好！我是智能家居语音助手。您可以通过语音或文字与我交流，控制您的智能设备。',
      timestamp: new Date()
    }]);

    return () => {
      stopListening();
    };
  }, []);

  useEffect(() => {
    // 自动滚动到最新消息
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const initializeVoiceService = async () => {
    try {
      await voiceService.initialize();
    } catch (error) {
      console.error('语音服务初始化失败:', error);
      addChatMessage('assistant', '抱歉，语音识别服务初始化失败。您仍可以使用文字输入与我交流。');
    }
  };

  const startListening = async () => {
    try {
      setIsListening(true);
      setTranscript('');
      setConfidence(0);
      
      await voiceService.startListening({
        onResult: handleVoiceResult,
        onError: handleVoiceError,
        continuous: false,
        interimResults: true
      });
    } catch (error) {
      console.error('开始语音识别失败:', error);
      setIsListening(false);
      addChatMessage('assistant', '语音识别启动失败，请检查麦克风权限。');
    }
  };

  const stopListening = () => {
    setIsListening(false);
    voiceService.stopListening();
  };

  const handleVoiceResult = (result: VoiceRecognitionResult) => {
    setTranscript(result.transcript);
    setConfidence(result.confidence);
    
    if (result.isFinal && result.transcript.trim()) {
      processVoiceCommand(result.transcript);
      setIsListening(false);
    }
  };

  const handleVoiceError = (error: any) => {
    console.error('语音识别错误:', error);
    setIsListening(false);
    addChatMessage('assistant', '语音识别出现错误，请重试。');
  };

  const processVoiceCommand = async (text: string) => {
    addChatMessage('user', text);
    setIsProcessing(true);
    
    // 添加处理中的消息
    const processingMessageId = `processing_${Date.now()}`;
    setChatMessages(prev => [...prev, {
      id: processingMessageId,
      type: 'assistant',
      content: '正在处理您的指令...',
      timestamp: new Date(),
      isProcessing: true
    }]);

    try {
      // 使用AI服务处理语音命令
      const aiResult = await aiService.processVoiceCommand(text, devices);
      
      // 移除处理中的消息
      setChatMessages(prev => prev.filter(msg => msg.id !== processingMessageId));
      
      // 执行命令
      const response = await executeCommand(aiResult);
      addChatMessage('assistant', response);
      
      // 语音反馈
      if (audioEnabled && preferences.voiceFeedback) {
        await voiceService.speak(response, volume);
      }
    } catch (error) {
      console.error('处理语音命令失败:', error);
      setChatMessages(prev => prev.filter(msg => msg.id !== processingMessageId));
      addChatMessage('assistant', '抱歉，处理您的指令时出现错误，请重试。');
    } finally {
      setIsProcessing(false);
    }
  };

  const executeCommand = async (aiResult: AIProcessingResult): Promise<string> => {
    const { intent, action, deviceId, entities } = aiResult;
    
    switch (intent) {
      case 'device_control':
        if (deviceId && action) {
          const device = devices.find(d => d.id === deviceId);
          if (device) {
            try {
              await mqttService.publish(`${device.topic}/control`, JSON.stringify({
                action,
                timestamp: new Date().toISOString()
              }));
              return `已${action === 'turn_on' ? '开启' : '关闭'}${device.name}`;
            } catch (error) {
              return `控制${device.name}失败，请检查设备连接。`;
            }
          }
          return '未找到指定的设备。';
        }
        break;
        
      case 'device_query':
        if (action === 'get_temperature') {
          const tempSensor = devices.find(d => d.type === 'sensor' && d.name.includes('温度'));
          return tempSensor ? `当前温度为 ${tempSensor.value}°C` : '未找到温度传感器。';
        }
        if (action === 'get_humidity') {
          const humiditySensor = devices.find(d => d.type === 'sensor' && d.name.includes('湿度'));
          return humiditySensor ? `当前湿度为 ${humiditySensor.value}%` : '未找到湿度传感器。';
        }
        if (action === 'device_status') {
          const onlineDevices = devices.filter(d => d.status === 'online').length;
          const totalDevices = devices.length;
          return `系统中共有 ${totalDevices} 个设备，其中 ${onlineDevices} 个在线。`;
        }
        break;
        
      case 'general':
        return '我是您的智能家居助手，可以帮您控制设备、查询状态。请告诉我您需要什么帮助。';
        
      default:
        return '抱歉，我没有理解您的指令。请尝试说"打开客厅灯"或"查看温度"等命令。';
    }
    
    return '指令执行完成。';
  };

  const addChatMessage = (type: 'user' | 'assistant', content: string) => {
    const newMessage: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random()}`,
      type,
      content,
      timestamp: new Date()
    };
    setChatMessages(prev => [...prev, newMessage]);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && !isProcessing) {
      processVoiceCommand(inputText.trim());
      setInputText('');
    }
  };

  const executePresetCommand = (command: VoiceCommand) => {
    processVoiceCommand(command.text);
  };

  const clearChat = () => {
    setChatMessages([{
      id: 'welcome_new',
      type: 'assistant',
      content: '对话已清空。有什么可以帮助您的吗？',
      timestamp: new Date()
    }]);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'lighting': return <Lightbulb className="w-4 h-4" />;
      case 'climate': return <Thermometer className="w-4 h-4" />;
      default: return <Settings className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'lighting': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'climate': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* 页面标题 */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-2">语音控制中心</h1>
          <p className="text-gray-600">通过语音或文字与智能助手交流，控制您的智能设备</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 语音控制面板 */}
          <motion.div
            className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6 border border-gray-100"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {/* 语音控制区域 */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-800">语音交互</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setAudioEnabled(!audioEnabled)}
                    className={`p-2 rounded-lg transition-colors ${
                      audioEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={clearChat}
                    className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 语音识别状态 */}
              <div className="text-center mb-6">
                <motion.button
                  className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isListening
                      ? 'bg-red-500 text-white shadow-lg'
                      : 'bg-blue-500 text-white hover:bg-blue-600 shadow-md'
                  }`}
                  onClick={isListening ? stopListening : startListening}
                  disabled={isProcessing}
                  whileTap={{ scale: 0.95 }}
                  animate={isListening ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ repeat: isListening ? Infinity : 0, duration: 1 }}
                >
                  {isProcessing ? (
                    <Loader className="w-8 h-8 animate-spin" />
                  ) : isListening ? (
                    <MicOff className="w-8 h-8" />
                  ) : (
                    <Mic className="w-8 h-8" />
                  )}
                  
                  {isListening && (
                    <motion.div
                      className="absolute inset-0 rounded-full border-4 border-red-300"
                      animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                      transition={{ repeat: Infinity, duration: 1 }}
                    />
                  )}
                </motion.button>
                
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">
                    {isListening ? '正在聆听...' : isProcessing ? '正在处理...' : '点击开始语音输入'}
                  </p>
                  
                  {transcript && (
                    <div className="bg-gray-50 rounded-lg p-3 mb-2">
                      <p className="text-gray-800">{transcript}</p>
                      {confidence > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          置信度: {(confidence * 100).toFixed(0)}%
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 文字输入 */}
              <form onSubmit={handleTextSubmit} className="flex space-x-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="或者在这里输入文字指令..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isProcessing}
                />
                <motion.button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
                  disabled={!inputText.trim() || isProcessing}
                  whileTap={{ scale: 0.95 }}
                >
                  <Send className="w-5 h-5" />
                </motion.button>
              </form>
            </div>

            {/* 对话历史 */}
            <div className="border-t pt-6">
              <h4 className="text-lg font-semibold text-gray-800 mb-4">对话记录</h4>
              <div
                ref={chatContainerRef}
                className="h-64 overflow-y-auto space-y-3 bg-gray-50 rounded-lg p-4"
              >
                <AnimatePresence>
                  {chatMessages.map((message) => (
                    <motion.div
                      key={message.id}
                      className={`flex items-start space-x-3 ${
                        message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                      }`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className={`p-2 rounded-full ${
                        message.type === 'user' ? 'bg-blue-500' : 'bg-green-500'
                      }`}>
                        {message.type === 'user' ? (
                          <User className="w-4 h-4 text-white" />
                        ) : (
                          <Bot className="w-4 h-4 text-white" />
                        )}
                      </div>
                      
                      <div className={`flex-1 max-w-xs ${
                        message.type === 'user' ? 'text-right' : 'text-left'
                      }`}>
                        <div className={`inline-block p-3 rounded-lg ${
                          message.type === 'user'
                            ? 'bg-blue-500 text-white'
                            : 'bg-white text-gray-800 border border-gray-200'
                        }`}>
                          <p className="text-sm">{message.content}</p>
                          {message.isProcessing && (
                            <div className="flex items-center space-x-1 mt-2">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {message.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* 预设命令面板 */}
          <motion.div
            className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h3 className="text-xl font-semibold text-gray-800 mb-4">快捷命令</h3>
            <p className="text-sm text-gray-600 mb-4">点击下方命令快速执行</p>
            
            <div className="space-y-3">
              {presetCommands.map((command, index) => (
                <motion.button
                  key={command.id}
                  className={`w-full p-3 rounded-lg border text-left transition-all hover:shadow-md ${
                    getCategoryColor(command.category)
                  }`}
                  onClick={() => executePresetCommand(command)}
                  disabled={isProcessing}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 * index }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center space-x-3">
                    {getCategoryIcon(command.category)}
                    <div className="flex-1">
                      <p className="font-medium">{command.text}</p>
                      <p className="text-xs opacity-75">{command.description}</p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>

            {/* 音量控制 */}
            {audioEnabled && (
              <div className="mt-6 pt-4 border-t border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  语音反馈音量
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>静音</span>
                  <span>{volume}%</span>
                  <span>最大</span>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}