import React, { useState, useEffect, useRef, useCallback } from 'react';
import './VoiceChat.css';
import { SmartCommandManager } from '../services/SmartCommandManager';
import CommandConfigPanel from './CommandConfigPanel';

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
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const commandManagerRef = useRef<SmartCommandManager | null>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastScrollTop = useRef<number>(0);
  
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
      // 初始化智能命令管理器
      if (!commandManagerRef.current) {
        commandManagerRef.current = new SmartCommandManager(rooms, devices);
      } else {
        commandManagerRef.current.updateData(rooms, devices);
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
      // 清空消息历史
      setMessages([]);
      // 重置滚动状态
      setIsUserScrolling(false);
      setShowScrollToBottom(false);
    }

    return () => {
      stopVoiceListening();
      // 清理滚动定时器
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [isActive]);

  useEffect(() => {
    // 只有在用户没有手动滚动时才自动滚动到底部
    if (!isUserScrolling) {
      // 使用setTimeout确保DOM更新完成后再滚动
      const timer = setTimeout(() => {
        scrollToBottom();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [messages, currentTranscript, isProcessing, isUserScrolling]);

  // 当新消息到达时，如果用户在底部附近，强制滚动到底部
  useEffect(() => {
    if (messages.length > 0 && isAtBottom()) {
      setIsUserScrolling(false);
      const timer = setTimeout(() => {
        scrollToBottom();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [messages.length]);

  const scrollToBottom = useCallback((smooth: boolean = true) => {
    if (messagesContainerRef.current) {
      const container = messagesContainerRef.current;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    }
  }, []);
  
  // 快速滚动到底部（用户点击按钮时）
  const handleScrollToBottomClick = useCallback(() => {
    setIsUserScrolling(false);
    setShowScrollToBottom(false);
    scrollToBottom(true);
  }, [scrollToBottom]);

  // 检查用户是否在底部
  const isAtBottom = () => {
    if (!messagesContainerRef.current) return true;
    const container = messagesContainerRef.current;
    const threshold = 50; // 50px的容差
    return container.scrollTop + container.clientHeight >= container.scrollHeight - threshold;
  };

  // 智能滚动处理
  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;
    
    const container = messagesContainerRef.current;
    const currentScrollTop = container.scrollTop;
    const isScrollingUp = currentScrollTop < lastScrollTop.current;
    const isAtBottomNow = isAtBottom();
    
    lastScrollTop.current = currentScrollTop;
    
    // 清除之前的定时器
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    
    // 如果用户向上滚动，标记为手动滚动
    if (isScrollingUp && !isAtBottomNow) {
      setIsUserScrolling(true);
      setShowScrollToBottom(true);
    }
    
    // 如果滚动到底部，取消手动滚动状态
    if (isAtBottomNow) {
      setIsUserScrolling(false);
      setShowScrollToBottom(false);
    }
    
    // 延迟检查：如果用户停止滚动且接近底部，恢复自动滚动
    scrollTimeoutRef.current = setTimeout(() => {
      if (isAtBottom()) {
        setIsUserScrolling(false);
        setShowScrollToBottom(false);
      }
    }, 1500);
  }, []);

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
      addMessage('system', '❌ 语音服务不可用，请刷新页面重试', 'error');
      return;
    }

    try {
      console.log('🎤 VoiceChat: 开始启动语音监听...');
      
      // 检查麦克风权限
      if (voiceService.checkMicrophonePermission) {
        const permission = await voiceService.checkMicrophonePermission();
        console.log('🎤 VoiceChat: 麦克风权限状态:', permission);
        
        if (permission === 'denied') {
          addMessage('system', '❌ 麦克风权限被拒绝\n\n请在浏览器地址栏左侧点击🔒图标，允许麦克风访问后刷新页面', 'error');
          return;
        }
        
        // 如果权限状态为 prompt，主动请求权限
        if (permission === 'prompt') {
          console.log('🎤 VoiceChat: 请求麦克风权限...');
          addMessage('system', '🎤 正在请求麦克风权限，请允许访问...', 'pending');
          
          const granted = await voiceService.requestMicrophonePermission();
          if (!granted) {
            addMessage('system', '❌ 麦克风权限请求失败\n\n请手动允许麦克风访问权限', 'error');
            return;
          }
          console.log('✅ VoiceChat: 麦克风权限获取成功');
        }
      }

      // 确保语音服务已正确初始化
      if (!voiceService.startCommandListening) {
        console.error('VoiceChat: startCommandListening方法不可用');
        addMessage('system', '❌ 语音识别服务不可用，请检查浏览器兼容性', 'error');
        return;
      }
      
      console.log('🎤 VoiceChat: 启动命令监听...');
      addMessage('system', '🎤 正在启动语音识别...', 'pending');
      
      // 启动语音监听
      const success = await voiceService.startCommandListening(
        (transcript: string, isFinal: boolean) => {
          console.log('VoiceChat收到语音结果:', transcript, '最终:', isFinal);
          
          // 首次收到语音结果时，确认监听已成功启动
          if (!isListening) {
            setIsListening(true);
            // 更新成功消息
            setMessages(prev => {
              const updated = [...prev];
              if (updated.length > 0 && updated[updated.length - 1].content.includes('正在启动语音识别')) {
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  content: '✅ 语音识别已启动，请开始说话...',
                  status: 'success'
                };
              }
              return updated;
            });
          }
          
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
          if (error.includes('权限') || error.includes('not-allowed') || error.includes('denied')) {
            addMessage('system', `❌ 麦克风权限错误: ${error}\n\n请检查浏览器权限设置`, 'error');
            setIsListening(false);
          } else if (error.includes('audio-capture') || error.includes('NotFoundError')) {
            addMessage('system', `❌ 麦克风设备错误: ${error}\n\n请检查麦克风是否正常连接`, 'error');
            setIsListening(false);
          } else if (error === 'aborted' || error.includes('aborted')) {
            // aborted错误通常是正常的停止，不显示错误消息
            console.log('语音识别被正常中止');
          } else {
            // 对于其他临时错误，显示警告但尝试保持监听状态
            console.log('临时语音识别错误:', error);
            addMessage('system', `⚠️ 语音识别警告: ${error}`, 'error');
          }
        }
      );
      
      // 检查启动是否成功
      if (success !== false) {
        // 设置初始监听状态
        setIsListening(true);
        console.log('✅ VoiceChat: 语音监听启动完成');
        
        // 如果没有立即收到语音结果，显示成功消息
        setTimeout(() => {
          if (isListening) {
            setMessages(prev => {
              const updated = [...prev];
              if (updated.length > 0 && updated[updated.length - 1].content.includes('正在启动语音识别')) {
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  content: '✅ 语音识别已启动，请开始说话...',
                  status: 'success'
                };
              }
              return updated;
            });
          }
        }, 1000);
      } else {
        throw new Error('语音服务启动失败');
      }
    } catch (error) {
      console.error('启动语音监听失败:', error);
      addMessage('system', '❌ 启动语音监听失败\n\n可能原因：\n• 麦克风权限未授予\n• 浏览器不支持语音识别\n• 网络连接问题\n\n请检查浏览器设置并刷新页面重试', 'error');
      setIsListening(false);
    }
  };
  


  const stopVoiceListening = () => {
    console.log('🛑 VoiceChat: 停止语音监听...');
    
    setIsListening(false);
    setCurrentTranscript('');
    setIsProcessing(false);
    
    if (voiceService) {
      try {
        // 调用语音服务的停止方法
        if (voiceService.stopListening) {
          voiceService.stopListening().catch(error => {
            console.error('停止语音监听失败:', error);
          });
        }
        
        // 如果有stop方法，也调用它以确保完全停止
        if (voiceService.stop) {
          voiceService.stop();
        }
        
        console.log('✅ VoiceChat: 语音监听已停止');
      } catch (error) {
        console.error('停止语音服务时出错:', error);
      }
    }
  };

  const handleVoiceCommand = async (transcript: string) => {
    if (!transcript.trim()) return;

    // 添加用户消息
    addMessage('user', transcript);
    setIsProcessing(true);

    try {
      // 检查是否是退出命令
      if (transcript.includes('退出') || transcript.includes('结束') || transcript.includes('再见')) {
        addMessage('system', '好的，再见！语音控制已结束。');
        setTimeout(() => {
          onClose();
        }, 1500);
        return;
      }

      // 处理设备控制命令
      const success = await processDeviceCommand(transcript);
      
      if (success) {
        addMessage('feedback', '✅ 指令执行成功！', 'success');
      } else {
        addMessage('feedback', '❌ 抱歉，我没有理解你的指令。你可以说：\n• "打开客厅灯"\n• "关闭空调"\n• "设置温度25度"\n• "退出"结束对话', 'error');
      }
    } catch (error) {
      console.error('处理语音命令时出错:', error);
      addMessage('feedback', '❌ 指令执行失败，请稍后重试。', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const processDeviceCommand = async (command: string): Promise<boolean> => {
    console.log('VoiceChat: 处理设备命令:', command);
    
    // 使用智能命令管理器
    if (commandManagerRef.current) {
      const result = await commandManagerRef.current.executeCommand(command, onControlDevice);
      if (result.success) {
        console.log('VoiceChat: 命令执行成功:', result.message);
        return true;
      } else {
        console.log('VoiceChat: 命令执行失败:', result.message);
        return false;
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
        {/* 现代化的头部导航 */}
        <div className="voice-chat-header">
          <div className="header-left">
            <button className="back-btn modern" onClick={onClose} title="返回首页">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
          </div>
          <div className="voice-chat-title">
            <div className="title-content">
              <h3>语音助手</h3>
              <div className={`status-indicator ${isListening ? 'listening' : isProcessing ? 'processing' : 'idle'}`}>
                <div className="status-dot"></div>
                <span className="status-text">
                  {isListening ? '正在监听' : isProcessing ? '处理中' : '待机中'}
                </span>
              </div>
            </div>
          </div>
          <div className="header-actions">

            <button 
              className="config-btn modern" 
              onClick={() => setShowConfigPanel(true)}
              title="设置"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6m0 6v6m11-7h-6m-6 0H1"/>
              </svg>
            </button>
          </div>
        </div>

        {/* 消息区域 */}
        <div className="voice-chat-messages" ref={messagesContainerRef} onScroll={handleScroll}>
          <div className="messages-container">
            {messages.length === 0 && (
              <div className="welcome-message">
                <div className="welcome-icon">👋</div>
                <h4>欢迎使用语音助手</h4>
                <p>说出您的指令，我将为您控制智能设备</p>
              </div>
            )}
            
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.type}`} data-status={message.status}>
                <div className="message-bubble">
                  <div className="message-content">{message.content}</div>
                  <div className="message-meta">
                    <span className="message-time">{formatTime(message.timestamp)}</span>
                    {message.status && (
                      <span className="message-status">{getStatusIcon(message.status)}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {currentTranscript && (
              <div className="message user interim">
                <div className="message-bubble">
                  <div className="message-content">{currentTranscript}</div>
                  <div className="message-meta">
                    <span className="message-time">正在输入...</span>
                    <div className="typing-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {isProcessing && (
              <div className="message system processing">
                <div className="message-bubble">
                  <div className="message-content">正在处理您的指令...</div>
                  <div className="message-meta">
                    <span className="message-time">处理中</span>
                    <div className="processing-indicator">
                      <div className="spinner"></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} className="messages-end-anchor" />
          </div>
          
          {/* 滚动到底部按钮 */}
          {showScrollToBottom && (
            <button 
              className="scroll-to-bottom-btn"
              onClick={handleScrollToBottomClick}
              title="滚动到底部"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 13l3 3 3-3M7 6l3 3 3-3"/>
              </svg>
            </button>
          )}
        </div>
      </div>
      
      {/* 配置面板 */}
      {showConfigPanel && (
        <CommandConfigPanel 
          commandManager={commandManagerRef.current}
          onClose={() => setShowConfigPanel(false)}
        />
      )}
    </div>
  );
};

export default VoiceChat;