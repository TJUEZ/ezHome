import { useState, useRef, useEffect } from "react";
import { invoke } from "@tauri-apps/api/tauri";
import "./App.css";

interface Device {
  id: string;
  name: string;
  type: 'light' | 'media' | 'sensor';
  status: boolean;
  value?: number;
}

function App() {
  const [devices, setDevices] = useState<Device[]>([
    { id: '1', name: '客厅灯', type: 'light', status: false },
    { id: '2', name: '卧室灯', type: 'light', status: false },
    { id: '3', name: '音响系统', type: 'media', status: false, value: 50 },
    { id: '4', name: '温度传感器', type: 'sensor', status: true, value: 23 }
  ]);
  
  const [isListening, setIsListening] = useState(false);
  const [gestureDetection, setGestureDetection] = useState(false);
  const [lastCommand, setLastCommand] = useState('');
  const [healthReminders, setHealthReminders] = useState({
    sittingTime: 0,
    lastWashHands: new Date().toLocaleTimeString()
  });
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recognitionRef = useRef<any>(null);

  // 初始化摄像头
  useEffect(() => {
    if (gestureDetection && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(err => console.error('摄像头访问失败:', err));
    }
  }, [gestureDetection]);

  // 语音识别初始化
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'zh-CN';
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        handleVoiceCommand(transcript);
      };
    }
  }, []);

  // 健康提醒定时器
  useEffect(() => {
    const timer = setInterval(() => {
      setHealthReminders(prev => ({
        ...prev,
        sittingTime: prev.sittingTime + 1
      }));
    }, 60000); // 每分钟更新

    return () => clearInterval(timer);
  }, []);

  const toggleDevice = async (deviceId: string) => {
    setDevices(prev => prev.map(device => 
      device.id === deviceId 
        ? { ...device, status: !device.status }
        : device
    ));
    
    try {
      await invoke('control_device', { device_id: deviceId, action: 'toggle' });
      setLastCommand(`设备 ${deviceId} 状态已切换`);
    } catch (error) {
      console.error('设备控制失败:', error);
    }
  };

  const handleVoiceCommand = async (command: string) => {
    setLastCommand(`语音指令: ${command}`);
    
    try {
      // 调用后端的语音命令处理函数
      const result = await invoke('process_voice_command', { command });
      setLastCommand(`${result}`);
      
      // 根据语音指令识别目标设备并更新状态
      let targetDeviceId = '';
      let shouldTurnOn = false;
      let shouldTurnOff = false;
      let shouldToggle = false;
      
      // 识别设备
      if (command.includes('客厅灯')) {
        targetDeviceId = '1';
      } else if (command.includes('卧室灯')) {
        targetDeviceId = '2';
      } else if (command.includes('音响') || command.includes('音乐')) {
        targetDeviceId = '3';
      } else if (command.includes('灯')) {
        targetDeviceId = '1'; // 默认为客厅灯
      }
      
      // 识别操作类型
      if (command.includes('打开') || command.includes('开灯') || (command.includes('开') && command.includes('灯'))) {
        shouldTurnOn = true;
      } else if (command.includes('关闭') || command.includes('关灯') || (command.includes('关') && command.includes('灯'))) {
        shouldTurnOff = true;
      } else if (command.includes('播放') || command.includes('音乐')) {
        shouldToggle = true;
      }
      
      // 更新设备状态
      if (targetDeviceId && (shouldTurnOn || shouldTurnOff || shouldToggle)) {
        setDevices(prev => prev.map(device => {
          if (device.id === targetDeviceId) {
            if (shouldTurnOn) {
              return { ...device, status: true };
            } else if (shouldTurnOff) {
              return { ...device, status: false };
            } else if (shouldToggle) {
              return { ...device, status: !device.status };
            }
          }
          return device;
        }));
        
        console.log(`设备状态更新: 设备${targetDeviceId}, 操作: ${shouldTurnOn ? '开启' : shouldTurnOff ? '关闭' : '切换'}`);
      } else {
        console.log('未能识别设备或操作类型:', { targetDeviceId, shouldTurnOn, shouldTurnOff, shouldToggle, command });
      }
    } catch (error) {
      console.error('语音命令处理失败:', error);
      setLastCommand(`语音命令处理失败: ${error}`);
    }
  };

  const startVoiceRecognition = () => {
    if (recognitionRef.current) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      setIsListening(false);
      recognitionRef.current.stop();
    }
  };

  const simulateGesture = async (gesture: string) => {
    setLastCommand(`手势识别: ${gesture}`);
    
    try {
      // 调用后端的手势识别处理函数
      const result = await invoke('process_gesture', { 
        gesture_type: gesture, 
        confidence: 0.95 
      });
      setLastCommand(`${result}`);
      
      // 更新前端设备状态
      switch (gesture) {
        case 'snap':
          // 打响指 - 切换主灯
          const mainLight = devices.find(d => d.name === '客厅灯');
          if (mainLight) {
            setDevices(prev => prev.map(device => 
              device.id === mainLight.id 
                ? { ...device, status: !device.status }
                : device
            ));
          }
          break;
        case 'nod':
        case 'shake':
        case 'wave':
          // 这些手势不需要更新设备状态，只记录日志
          break;
      }
    } catch (error) {
      console.error('手势识别处理失败:', error);
      setLastCommand(`手势识别处理失败: ${error}`);
    }
  };

  const triggerHealthReminder = (type: string) => {
    switch (type) {
      case 'sitting':
        alert('久坐提醒：您已坐了很长时间，建议起身活动一下！');
        setHealthReminders(prev => ({ ...prev, sittingTime: 0 }));
        break;
      case 'wash_hands':
        alert('洗手提醒：记得勤洗手，保持健康！');
        setHealthReminders(prev => ({ 
          ...prev, 
          lastWashHands: new Date().toLocaleTimeString() 
        }));
        break;
    }
  };

  return (
    <div className="smart-home-container">
      <header className="app-header">
        <h1>🏠 MiHA 智能家居控制系统</h1>
        <p>多模态交互 • 跨端控制 • 健康提醒</p>
      </header>

      <div className="main-content">
        {/* 设备控制面板 */}
        <section className="device-panel">
          <h2>设备控制</h2>
          <div className="device-grid">
            {devices.map(device => (
              <div 
                key={device.id} 
                className={`device-card ${device.status ? 'active' : 'inactive'} ${device.type}`}
                onClick={() => device.type !== 'sensor' && toggleDevice(device.id)}
                style={{ cursor: device.type !== 'sensor' ? 'pointer' : 'default' }}
              >
                <div className="device-icon">
                  {device.type === 'light' && '💡'}
                  {device.type === 'media' && '🎵'}
                  {device.type === 'sensor' && '🌡️'}
                </div>
                <h3>{device.name}</h3>
                {device.value && <p className="device-value">{device.value}{device.type === 'sensor' ? '°C' : '%'}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* 多模态控制 */}
        <section className="multimodal-control">
          <h2>多模态控制</h2>
          
          {/* 语音控制 */}
          <div className="control-section">
            <h3>🎤 语音控制</h3>
            <div className="voice-controls">
              <button 
                onClick={isListening ? stopVoiceRecognition : startVoiceRecognition}
                className={`voice-btn ${isListening ? 'listening' : ''}`}
              >
                {isListening ? '停止听取' : '开始语音控制'}
              </button>
              <p className="voice-status">
                {isListening ? '🔴 正在监听...' : '⚪ 语音识别已停止'}
              </p>
            </div>
          </div>

          {/* 手势控制 */}
          <div className="control-section">
            <h3>👋 手势控制</h3>
            <div className="gesture-controls">
              <button 
                onClick={() => setGestureDetection(!gestureDetection)}
                className={`gesture-btn ${gestureDetection ? 'active' : ''}`}
              >
                {gestureDetection ? '停止手势检测' : '启动手势检测'}
              </button>
              <div className="gesture-buttons">
                <button onClick={() => simulateGesture('snap')} className="gesture-action">
                  👆 打响指
                </button>
                <button onClick={() => simulateGesture('nod')} className="gesture-action">
                  ✅ 点头
                </button>
                <button onClick={() => simulateGesture('shake')} className="gesture-action">
                  ❌ 摇头
                </button>
              </div>
            </div>
          </div>

          {/* 摄像头预览 */}
          {gestureDetection && (
            <div className="camera-section">
              <h3>📹 摄像头预览</h3>
              <video 
                ref={videoRef} 
                autoPlay 
                muted 
                className="camera-preview"
              />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>
          )}
        </section>

        {/* 健康提醒 */}
        <section className="health-section">
          <h2>健康提醒</h2>
          <div className="health-stats">
            <div className="health-item">
              <span>⏰ 久坐时间: {healthReminders.sittingTime} 分钟</span>
              <button 
                onClick={() => triggerHealthReminder('sitting')}
                className="reminder-btn"
              >
                久坐提醒
              </button>
            </div>
            <div className="health-item">
              <span>🧼 上次洗手: {healthReminders.lastWashHands}</span>
              <button 
                onClick={() => triggerHealthReminder('wash_hands')}
                className="reminder-btn"
              >
                洗手提醒
              </button>
            </div>
          </div>
        </section>

        {/* 命令历史 */}
        <section className="command-history">
          <h2>最近指令</h2>
          <div className="command-display">
            {lastCommand || '暂无指令'}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;