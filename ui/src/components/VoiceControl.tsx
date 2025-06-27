import React, { useState, useEffect, useRef, useCallback } from 'react';
import './VoiceControl.css';

interface Device {
  id: string;
  name: string;
  type: 'light' | 'ac' | 'air_conditioner' | 'curtain' | 'fan' | 'socket';
  roomId: string;
  status: boolean;
  value?: number;
  createdAt: string;
  last_updated?: number;
}

interface Room {
  id: string;
  name: string;
  createdAt: string;
}

interface VoiceControlProps {
  devices: Device[];
  rooms: Room[];
  onControlDevice: (deviceId: string, action: string, value?: any) => void;
  isVisible: boolean;
  onClose: () => void;
}

interface VoiceCommand {
  action: string;
  device?: string;
  room?: string;
  value?: number;
  devices?: string[];
}

const VoiceControl: React.FC<VoiceControlProps> = ({
  devices,
  rooms,
  onControlDevice,
  isVisible,
  onClose
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isWakeWordActive, setIsWakeWordActive] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState('等待唤醒词...');
  const [lastCommand, setLastCommand] = useState('');
  const [confidence, setConfidence] = useState(0);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const wakeWordTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const commandTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 初始化语音识别
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setStatus('浏览器不支持语音识别');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'zh-CN';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('语音识别已启动');
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        const confidence = event.results[i][0].confidence;
        
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
          setConfidence(confidence);
        } else {
          interimTranscript += transcript;
        }
      }
      
      const fullTranscript = finalTranscript || interimTranscript;
      setTranscript(fullTranscript);
      
      // 检测唤醒词
      if (isWakeWordActive && fullTranscript.includes('小爱同学')) {
        handleWakeWordDetected();
        return;
      }
      
      // 处理语音命令
      if (isListening && finalTranscript) {
        handleVoiceCommand(finalTranscript);
      }
    };

    recognition.onerror = (event) => {
      console.error('语音识别错误:', event.error);
      setStatus(`识别错误: ${event.error}`);
      
      // 重新启动识别
      setTimeout(() => {
        if (isWakeWordActive || isListening) {
          startListening();
        }
      }, 1000);
    };

    recognition.onend = () => {
      console.log('语音识别结束');
      
      // 如果还在监听状态，重新启动
      if (isWakeWordActive || isListening) {
        setTimeout(() => {
          startListening();
        }, 100);
      }
    };

    recognitionRef.current = recognition;
    
    // 启动语音识别
    if (isVisible) {
      startListening();
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (wakeWordTimeoutRef.current) {
        clearTimeout(wakeWordTimeoutRef.current);
      }
      if (commandTimeoutRef.current) {
        clearTimeout(commandTimeoutRef.current);
      }
    };
  }, [isVisible, isWakeWordActive, isListening]);

  const startListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.log('语音识别已在运行');
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, []);

  const handleWakeWordDetected = () => {
    console.log('检测到唤醒词: 小爱同学');
    setIsWakeWordActive(false);
    setIsListening(true);
    setStatus('正在听取指令...');
    setTranscript('');
    
    // 设置命令超时
    if (commandTimeoutRef.current) {
      clearTimeout(commandTimeoutRef.current);
    }
    
    commandTimeoutRef.current = setTimeout(() => {
      setIsListening(false);
      setIsWakeWordActive(true);
      setStatus('等待唤醒词...');
      setTranscript('');
    }, 5000); // 5秒超时
  };

  const handleVoiceCommand = (command: string) => {
    console.log('处理语音命令:', command);
    setLastCommand(command);
    
    const parsedCommand = parseVoiceCommand(command);
    if (parsedCommand) {
      executeCommand(parsedCommand);
      setStatus('命令执行完成');
    } else {
      setStatus('无法理解指令');
    }
    
    // 重置到唤醒词监听状态
    setTimeout(() => {
      setIsListening(false);
      setIsWakeWordActive(true);
      setStatus('等待唤醒词...');
      setTranscript('');
    }, 2000);
  };

  const parseVoiceCommand = (command: string): VoiceCommand | null => {
    const cmd = command.toLowerCase().replace(/[，。！？]/g, '');
    
    // 设备名称映射
    const deviceMap: { [key: string]: string[] } = {
      '灯': ['灯', '电灯', '照明', '台灯', '吊灯'],
      '空调': ['空调', '冷气', '暖气'],
      '风扇': ['风扇', '电扇'],
      '窗帘': ['窗帘', '百叶窗'],
      '插座': ['插座', '电源']
    };
    
    // 房间名称映射
    const roomMap: { [key: string]: string[] } = {
      '客厅': ['客厅', '大厅', '起居室'],
      '卧室': ['卧室', '睡房', '房间'],
      '厨房': ['厨房', '灶台'],
      '卫生间': ['卫生间', '厕所', '洗手间'],
      '书房': ['书房', '办公室']
    };
    
    let action = '';
    let targetDevice = '';
    let targetRoom = '';
    let value: number | undefined;
    let targetDevices: string[] = [];
    
    // 解析动作
    if (cmd.includes('打开') || cmd.includes('开启') || cmd.includes('开')) {
      action = 'turn_on';
    } else if (cmd.includes('关闭') || cmd.includes('关掉') || cmd.includes('关')) {
      action = 'turn_off';
    } else if (cmd.includes('调节') || cmd.includes('设置')) {
      action = 'set_value';
      
      // 提取数值
      const numberMatch = cmd.match(/(\d+)/);
      if (numberMatch) {
        value = parseInt(numberMatch[1]);
      }
    } else if (cmd.includes('全部') || cmd.includes('所有')) {
      if (cmd.includes('打开') || cmd.includes('开')) {
        action = 'turn_on_all';
      } else if (cmd.includes('关闭') || cmd.includes('关')) {
        action = 'turn_off_all';
      }
    }
    
    // 解析设备类型
    for (const [deviceType, keywords] of Object.entries(deviceMap)) {
      if (keywords.some(keyword => cmd.includes(keyword))) {
        targetDevice = deviceType;
        break;
      }
    }
    
    // 解析房间
    for (const [roomName, keywords] of Object.entries(roomMap)) {
      if (keywords.some(keyword => cmd.includes(keyword))) {
        targetRoom = roomName;
        break;
      }
    }
    
    // 场景控制
    if (cmd.includes('睡觉') || cmd.includes('睡眠')) {
      return {
        action: 'scene_sleep',
        devices: devices.filter(d => d.type === 'light').map(d => d.id)
      };
    }
    
    if (cmd.includes('回家') || cmd.includes('到家')) {
      return {
        action: 'scene_home',
        devices: devices.filter(d => d.roomId === rooms.find(r => r.name.includes('客厅'))?.id).map(d => d.id)
      };
    }
    
    if (cmd.includes('离家') || cmd.includes('出门')) {
      return {
        action: 'scene_away',
        devices: devices.map(d => d.id)
      };
    }
    
    if (!action) {
      return null;
    }
    
    return {
      action,
      device: targetDevice,
      room: targetRoom,
      value,
      devices: targetDevices
    };
  };

  const executeCommand = (command: VoiceCommand) => {
    console.log('执行命令:', command);
    
    // 场景控制
    if (command.action.startsWith('scene_')) {
      switch (command.action) {
        case 'scene_sleep':
          // 关闭所有灯光
          devices.filter(d => d.type === 'light').forEach(device => {
            onControlDevice(device.id, 'turn_off');
          });
          break;
        case 'scene_home':
          // 打开客厅灯光
          const livingRoom = rooms.find(r => r.name.includes('客厅'));
          if (livingRoom) {
            devices.filter(d => d.roomId === livingRoom.id && d.type === 'light').forEach(device => {
              onControlDevice(device.id, 'turn_on');
            });
          }
          break;
        case 'scene_away':
          // 关闭所有设备
          devices.forEach(device => {
            onControlDevice(device.id, 'turn_off');
          });
          break;
      }
      return;
    }
    
    // 全局控制
    if (command.action === 'turn_on_all' || command.action === 'turn_off_all') {
      const action = command.action === 'turn_on_all' ? 'turn_on' : 'turn_off';
      devices.forEach(device => {
        onControlDevice(device.id, action);
      });
      return;
    }
    
    // 查找目标设备
    let targetDevices = devices;
    
    // 按房间过滤
    if (command.room) {
      const room = rooms.find(r => r.name.includes(command.room!));
      if (room) {
        targetDevices = targetDevices.filter(d => d.roomId === room.id);
      }
    }
    
    // 按设备类型过滤
    if (command.device) {
      const deviceTypeMap: { [key: string]: string[] } = {
        '灯': ['light'],
        '空调': ['ac', 'air_conditioner'],
        '风扇': ['fan'],
        '窗帘': ['curtain'],
        '插座': ['socket']
      };
      
      const types = deviceTypeMap[command.device] || [];
      targetDevices = targetDevices.filter(d => types.includes(d.type));
    }
    
    // 执行控制命令
    targetDevices.forEach(device => {
      if (command.action === 'set_value' && command.value !== undefined) {
        if (device.type === 'ac' || device.type === 'air_conditioner') {
          onControlDevice(device.id, 'set_temperature', command.value);
        } else {
          onControlDevice(device.id, 'set_value', command.value);
        }
      } else {
        onControlDevice(device.id, command.action);
      }
    });
  };

  const handleManualClose = () => {
    setIsListening(false);
    setIsWakeWordActive(false);
    stopListening();
    onClose();
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="voice-control-overlay">
      <div className="voice-control-panel">
        <div className="voice-header">
          <h3>🎤 语音控制</h3>
          <button className="close-btn" onClick={handleManualClose}>×</button>
        </div>
        
        <div className="voice-status">
          <div className={`status-indicator ${isWakeWordActive ? 'waiting' : isListening ? 'listening' : 'processing'}`}>
            {isWakeWordActive ? '🔊' : isListening ? '🎙️' : '⚡'}
          </div>
          <div className="status-text">{status}</div>
        </div>
        
        {transcript && (
          <div className="transcript">
            <div className="transcript-label">识别内容:</div>
            <div className="transcript-text">{transcript}</div>
            {confidence > 0 && (
              <div className="confidence">置信度: {Math.round(confidence * 100)}%</div>
            )}
          </div>
        )}
        
        {lastCommand && (
          <div className="last-command">
            <div className="command-label">最后执行:</div>
            <div className="command-text">{lastCommand}</div>
          </div>
        )}
        
        <div className="voice-tips">
          <div className="tip-title">💡 使用提示:</div>
          <div className="tips-list">
            <div>• 说"小爱同学"唤醒</div>
            <div>• "打开客厅的灯"</div>
            <div>• "关闭所有设备"</div>
            <div>• "设置空调温度26度"</div>
            <div>• "睡觉模式"</div>
          </div>
        </div>
        
        <div className="voice-controls">
          <button 
            className={`voice-btn ${isWakeWordActive ? 'active' : ''}`}
            onClick={() => {
              if (isWakeWordActive) {
                setIsWakeWordActive(false);
                stopListening();
                setStatus('语音控制已暂停');
              } else {
                setIsWakeWordActive(true);
                setStatus('等待唤醒词...');
                startListening();
              }
            }}
          >
            {isWakeWordActive ? '⏸️ 暂停' : '▶️ 启动'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VoiceControl;