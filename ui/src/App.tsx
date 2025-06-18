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

  const [currentView, setCurrentView] = useState<'home' | 'devices' | 'control' | 'health'>('home');
  const [swipeStartX, setSwipeStartX] = useState(0);

  // 手势滑动处理
  const handleTouchStart = (e: React.TouchEvent) => {
    setSwipeStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const swipeEndX = e.changedTouches[0].clientX;
    const swipeDistance = swipeStartX - swipeEndX;
    
    if (Math.abs(swipeDistance) > 50) {
      if (swipeDistance > 0) {
        // 向左滑动 - 下一页
        const views = ['home', 'devices', 'control', 'health'] as const;
        const currentIndex = views.indexOf(currentView);
        const nextIndex = (currentIndex + 1) % views.length;
        setCurrentView(views[nextIndex]);
      } else {
        // 向右滑动 - 上一页
        const views = ['home', 'devices', 'control', 'health'] as const;
        const currentIndex = views.indexOf(currentView);
        const prevIndex = currentIndex === 0 ? views.length - 1 : currentIndex - 1;
        setCurrentView(views[prevIndex]);
      }
    }
  };

  const renderHomeView = () => (
    <div className="watch-view home-view">
      <div className="watch-header">
        <div className="time-display">{new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="app-title">MiHA</div>
      </div>
      
      <div className="quick-stats">
        <div className="stat-item">
          <span className="stat-icon">💡</span>
          <span className="stat-value">{devices.filter(d => d.type === 'light' && d.status).length}/{devices.filter(d => d.type === 'light').length}</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon">🌡️</span>
          <span className="stat-value">{devices.find(d => d.type === 'sensor')?.value}°C</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon">⏰</span>
          <span className="stat-value">{healthReminders.sittingTime}m</span>
        </div>
      </div>

      <div className="navigation-grid">
        <button className="nav-card" onClick={() => setCurrentView('devices')}>
          <span className="nav-icon">🏠</span>
          <span className="nav-label">设备</span>
        </button>
        <button className="nav-card" onClick={() => setCurrentView('control')}>
          <span className="nav-icon">🎤</span>
          <span className="nav-label">控制</span>
        </button>
        <button className="nav-card" onClick={() => setCurrentView('health')}>
          <span className="nav-icon">❤️</span>
          <span className="nav-label">健康</span>
        </button>
      </div>

      {lastCommand && (
        <div className="last-command">
          <span className="command-text">{lastCommand}</span>
        </div>
      )}
    </div>
  );

  const renderDevicesView = () => (
    <div className="watch-view devices-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => setCurrentView('home')}>‹</button>
        <h2>设备控制</h2>
      </div>
      
      <div className="device-list">
        {devices.map(device => (
          <div 
            key={device.id} 
            className={`device-item ${device.status ? 'active' : 'inactive'}`}
            onClick={() => device.type !== 'sensor' && toggleDevice(device.id)}
          >
            <div className="device-info">
              <span className="device-icon">
                {device.type === 'light' && '💡'}
                {device.type === 'media' && '🎵'}
                {device.type === 'sensor' && '🌡️'}
              </span>
              <div className="device-details">
                <span className="device-name">{device.name}</span>
                {device.value && <span className="device-value">{device.value}{device.type === 'sensor' ? '°C' : '%'}</span>}
              </div>
            </div>
            <div className={`device-toggle ${device.status ? 'on' : 'off'}`}>
              {device.type !== 'sensor' && (device.status ? '●' : '○')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderControlView = () => (
    <div className="watch-view control-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => setCurrentView('home')}>‹</button>
        <h2>智能控制</h2>
      </div>
      
      <div className="control-options">
        <div className="control-card">
          <div className="control-header">
            <span className="control-icon">🎤</span>
            <span className="control-title">语音控制</span>
          </div>
          <button 
            onClick={isListening ? stopVoiceRecognition : startVoiceRecognition}
            className={`control-btn ${isListening ? 'active' : ''}`}
          >
            {isListening ? '停止' : '开始'}
          </button>
        </div>

        <div className="control-card">
          <div className="control-header">
            <span className="control-icon">👋</span>
            <span className="control-title">手势检测</span>
          </div>
          <button 
            onClick={() => setGestureDetection(!gestureDetection)}
            className={`control-btn ${gestureDetection ? 'active' : ''}`}
          >
            {gestureDetection ? '关闭' : '开启'}
          </button>
        </div>

        <div className="gesture-shortcuts">
          <button onClick={() => simulateGesture('snap')} className="gesture-btn">
            👆 响指
          </button>
          <button onClick={() => simulateGesture('nod')} className="gesture-btn">
            ✅ 点头
          </button>
          <button onClick={() => simulateGesture('shake')} className="gesture-btn">
            ❌ 摇头
          </button>
        </div>
      </div>
    </div>
  );

  const renderHealthView = () => (
    <div className="watch-view health-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => setCurrentView('home')}>‹</button>
        <h2>健康监测</h2>
      </div>
      
      <div className="health-cards">
        <div className="health-card">
          <div className="health-metric">
            <span className="metric-icon">⏰</span>
            <div className="metric-info">
              <span className="metric-value">{healthReminders.sittingTime}</span>
              <span className="metric-unit">分钟</span>
            </div>
          </div>
          <span className="metric-label">久坐时间</span>
          <button 
            onClick={() => triggerHealthReminder('sitting')}
            className="health-btn"
          >
            重置
          </button>
        </div>

        <div className="health-card">
          <div className="health-metric">
            <span className="metric-icon">🧼</span>
            <div className="metric-info">
              <span className="metric-value">{healthReminders.lastWashHands}</span>
            </div>
          </div>
          <span className="metric-label">上次洗手</span>
          <button 
            onClick={() => triggerHealthReminder('wash_hands')}
            className="health-btn"
          >
            提醒
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div 
      className="smartwatch-container"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="watch-screen">
        {currentView === 'home' && renderHomeView()}
        {currentView === 'devices' && renderDevicesView()}
        {currentView === 'control' && renderControlView()}
        {currentView === 'health' && renderHealthView()}
        
        <div className="page-indicator">
          {['home', 'devices', 'control', 'health'].map((view, index) => (
            <div 
              key={view}
              className={`indicator-dot ${currentView === view ? 'active' : ''}`}
              onClick={() => setCurrentView(view as any)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;