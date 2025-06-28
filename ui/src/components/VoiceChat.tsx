import React, { useState, useEffect, useRef } from 'react';
import './VoiceChat.css';
import DeviceCommandProcessor from '../services/DeviceCommandProcessor';

interface VoiceChatMessage {
  id: string;
  type: 'user' | 'system' | 'command' | 'feedback';
  content: string;
  timestamp: Date;
  status?: 'pending' | 'success' | 'error';
}

interface VoiceChatProps {
  isActive: boolean;
  onClose: () => void;
  voiceService: any;
  onControlDevice: (deviceId: string, action: string, value?: any) => void;
  devices?: any[];
  rooms?: any[];
}

const VoiceChat: React.FC<VoiceChatProps> = ({ isActive, onClose, voiceService, onControlDevice, devices, rooms }) => {
  const [messages, setMessages] = useState<VoiceChatMessage[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const commandProcessorRef = useRef<DeviceCommandProcessor | null>(null);
  
  // 触摸事件状态
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null);

  // 处理触摸开始
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    });
  };

  // 处理触摸移动
  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    });
  };

  // 处理触摸结束
  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distanceX = touchEnd.x - touchStart.x;
    const distanceY = touchEnd.y - touchStart.y;
    const isLeftSwipe = distanceX > 50;
    const isRightSwipe = distanceX < -50;
    const isUpSwipe = distanceY > 50;
    const isDownSwipe = distanceY < -50;
    
    // 检查是否为有效的左滑手势（水平距离大于垂直距离）
    if (isLeftSwipe && Math.abs(distanceX) > Math.abs(distanceY)) {
      console.log('检测到左滑手势，关闭语音聊天');
      onClose();
    }
  };

  useEffect(() => {
    if (devices && rooms) {
      // 初始化命令处理器
      if (!commandProcessorRef.current) {
        commandProcessorRef.current = new DeviceCommandProcessor(devices, rooms);
      } else {
        commandProcessorRef.current.updateDevices(devices, rooms);
      }
    }
  }, [devices, rooms]);

  useEffect(() => {
    if (isActive) {
      // 启动语音监听
      startVoiceListening();
    } else {
      // 停止语音监听
      stopVoiceListening();
    }

    return () => {
      stopVoiceListening();
    };
  }, [isActive]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const addMessage = (type: VoiceChatMessage['type'], content: string, status?: VoiceChatMessage['status']) => {
    const newMessage: VoiceChatMessage = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date(),
      status
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const updateLastMessage = (status: VoiceChatMessage['status']) => {
    setMessages(prev => {
      const updated = [...prev];
      if (updated.length > 0) {
        updated[updated.length - 1].status = status;
      }
      return updated;
    });
  };

  const startVoiceListening = async () => {
    if (!voiceService) {
      console.error('VoiceChat: 语音服务不可用');
      addMessage('system', '语音服务不可用', 'error');
      return;
    }

    try {
      // 检查麦克风权限
      if (voiceService.checkMicrophonePermission) {
        const permission = await voiceService.checkMicrophonePermission();
        if (permission === 'denied') {
          addMessage('system', '麦克风权限被拒绝，请在浏览器设置中允许麦克风访问', 'error');
          return;
        }
      }

      setIsListening(true);
      
      if (voiceService.startCommandListening) {
        voiceService.startCommandListening(
          (transcript: string, isFinal: boolean) => {
            console.log('VoiceChat收到语音结果:', transcript, '最终:', isFinal);
            // 确保监听状态保持为true，除非手动停止
            setIsListening(true);
            if (isFinal) {
              setCurrentTranscript('');
              handleVoiceCommand(transcript);
            } else {
              setCurrentTranscript(transcript);
            }
          },
          (error: string) => {
            console.error('VoiceChat语音识别错误:', error);
            
            // 根据错误类型决定是否停止监听
            if (error.includes('权限') || error.includes('不支持') || error.includes('denied')) {
              addMessage('system', `语音识别错误: ${error}`, 'error');
              setIsListening(false);
            } else if (error === 'aborted' || error.includes('aborted')) {
              // aborted错误通常是正常的停止，不显示错误消息
              console.log('语音识别被正常中止');
            } else {
              // 对于其他临时错误，显示警告但保持监听状态
              addMessage('system', `语音识别警告: ${error}`, 'error');
              console.log('临时错误，保持监听状态');
            }
          }
        );
        // 语音识别已启动，不显示提示消息
      } else {
        console.error('VoiceChat: startCommandListening方法不可用');
        addMessage('system', '语音识别服务不可用', 'error');
        setIsListening(false);
      }
    } catch (error) {
      console.error('启动语音监听失败:', error);
      addMessage('system', '启动语音监听失败，请检查麦克风权限', 'error');
      setIsListening(false);
    }
  };

  const stopVoiceListening = () => {
    setIsListening(false);
    setCurrentTranscript('');
    
    if (voiceService) {
      voiceService.stopListening().catch(error => {
        console.error('停止语音监听失败:', error);
      });
    }
  };

  const handleVoiceCommand = async (transcript: string) => {
    if (!transcript.trim()) return;

    // 添加用户消息
    addMessage('user', transcript);
    
    // 确保滚动到底部
    setTimeout(() => scrollToBottom(), 100);
    
    setIsProcessing(true);

    try {
      // 检查是否是退出命令
      if (transcript.includes('退出') || transcript.includes('结束') || transcript.includes('再见')) {
        addMessage('system', '好的，再见！');
        setTimeout(() => {
          onClose();
        }, 1000);
        return;
      }

      // 处理设备控制命令
      const success = await processDeviceCommand(transcript);
      
      if (success) {
        addMessage('feedback', '指令执行成功！', 'success');
      } else {
        addMessage('feedback', '抱歉，我没有理解你的指令，请重新说一遍。', 'error');
      }
    } catch (error) {
      addMessage('feedback', '指令执行失败，请稍后重试。', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const processDeviceCommand = async (command: string): Promise<boolean> => {
    console.log('VoiceChat: 处理设备命令:', command);
    
    // 优先使用新的命令处理器
    if (commandProcessorRef.current) {
      const result = await commandProcessorRef.current.processCommand(command, onControlDevice);
      if (result.success) {
        console.log('VoiceChat: 命令执行成功:', result.message);
        return true;
      }
    }
    
    // 使用语音服务的命令解析逻辑作为备选
    if (voiceService && voiceService.parseAndExecuteCommand) {
      const result = voiceService.parseAndExecuteCommand(command);
      console.log('VoiceChat: 命令执行结果:', result);
      
      // 如果命令执行失败，尝试简单的关键词匹配
      if (!result) {
        console.log('VoiceChat: 尝试简单关键词匹配');
        return trySimpleCommandMatching(command);
      }
      
      return result;
    }
    return false;
  };
  
  const trySimpleCommandMatching = (command: string): boolean => {
    // 简单的温度调节匹配
    if (command.includes('温度') || command.includes('调节') || command.includes('设置')) {
      const tempMatch = command.match(/(\d+)度?/) || command.match(/([一二三四五六七八九十]+)度?/);
      if (tempMatch) {
        let temp = tempMatch[1];
        // 转换中文数字
        const chineseToNumber: {[key: string]: number} = {
          '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
          '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15, '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20,
          '二十一': 21, '二十二': 22, '二十三': 23, '二十四': 24, '二十五': 25, '二十六': 26, '二十七': 27, '二十八': 28, '二十九': 29, '三十': 30
        };
        
        const tempValue = chineseToNumber[temp] || parseInt(temp);
        if (tempValue && tempValue >= 16 && tempValue <= 30) {
          console.log('VoiceChat: 匹配到温度设置:', tempValue);
          // 假设第一个空调设备
          if (onControlDevice) {
            onControlDevice('ac_001', 'set_temperature', tempValue);
            return true;
          }
        }
      }
    }
    return false;
   };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMessageIcon = (type: VoiceChatMessage['type']) => {
    switch (type) {
      case 'user': return '👤';
      case 'system': return '🤖';
      case 'command': return '⚡';
      case 'feedback': return '✅';
      default: return '💬';
    }
  };

  const getStatusIcon = (status?: VoiceChatMessage['status']) => {
    switch (status) {
      case 'pending': return '⏳';
      case 'success': return '✅';
      case 'error': return '❌';
      default: return '';
    }
  };

  if (!isActive) return null;

  return (
    <div className="voice-chat-overlay">
      <div 
        className="voice-chat-container"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="voice-chat-header">
          <div className="voice-chat-title">
            <span className="voice-icon">🎤</span>
            <h3>小爱同学</h3>
            <div className={`listening-indicator ${isListening ? 'active' : ''}`}>
              {isListening ? '正在监听...' : '已停止'}
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="voice-chat-messages">
          {messages.map((message) => (
            <div key={message.id} className={`message ${message.type}`}>
              <div className="message-header">
                <span className="message-icon">{getMessageIcon(message.type)}</span>
                <span className="message-time">{formatTime(message.timestamp)}</span>
                {message.status && (
                  <span className="message-status">{getStatusIcon(message.status)}</span>
                )}
              </div>
              <div className="message-content">{message.content}</div>
            </div>
          ))}
          
          {currentTranscript && (
            <div className="message user interim">
              <div className="message-header">
                <span className="message-icon">👤</span>
                <span className="message-time">正在输入...</span>
              </div>
              <div className="message-content">{currentTranscript}</div>
            </div>
          )}
          
          {isProcessing && (
            <div className="message system processing">
              <div className="message-header">
                <span className="message-icon">🤖</span>
                <span className="message-time">处理中...</span>
              </div>
              <div className="message-content">正在处理你的指令...</div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>


      </div>
    </div>
  );
};

export default VoiceChat;