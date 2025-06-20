import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { invoke } from '@tauri-apps/api/tauri';
import { getClient } from '@tauri-apps/api/http';
// 使用Web Speech API进行语音识别

// 声明Web Speech API类型
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: (event: any) => void;
  onerror: (event: any) => void;
  onend: () => void;
}
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import * as tf from '@tensorflow/tfjs';
import * as handpose from '@tensorflow-models/handpose';

interface Device {
  id: string;
  name: string;
  type: 'light' | 'media' | 'sensor';
  status: boolean;
  value?: number;
}

function App() {
  const [deviceStatus, setDeviceStatus] = useState('未知');
  const [devices, setDevices] = useState<Device[]>([
    { id: 'light_1', name: '智能灯', type: 'light', status: false },
    { id: 'tv_1', name: '电视', type: 'media', status: false },
    { id: 'ac_1', name: '空调', type: 'sensor', status: false, value: 26 },
  ]);
  const [voiceCommand, setVoiceCommand] = useState('');
  const [gestureCommand, setGestureCommand] = useState('');
  const [healthReminder, setHealthReminder] = useState('');
  const [view, setView] = useState('home'); // 'home', 'devices', 'smart_control', 'health_monitoring'
  const [lastCommand, setLastCommand] = useState('');

  // 语音识别相关状态
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isVoiceSupported, setIsVoiceSupported] = useState(false);

  // 手势识别相关状态
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [handposeModel, setHandposeModel] = useState<handpose.HandPose | null>(null);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(null);
  const [gestureIntervalId, setGestureIntervalId] = useState<number | null>(null);

  // 初始化语音识别
  useEffect(() => {
    const initVoiceRecognition = () => {
      // 检查浏览器是否支持Web Speech API
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        const recognitionInstance = new SpeechRecognition();
        
        // 配置语音识别
        recognitionInstance.continuous = true; // 持续监听
        recognitionInstance.interimResults = true; // 显示临时结果
        recognitionInstance.lang = 'zh-CN'; // 设置为中文
        
        // 监听识别结果
        recognitionInstance.onresult = (event) => {
          let finalTranscript = '';
          let interimTranscript = '';
          
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }
          
          if (finalTranscript) {
            setTranscript(finalTranscript);
            setVoiceCommand(finalTranscript);
            processVoiceCommand(finalTranscript);
          }
        };
        
        // 监听错误
        recognitionInstance.onerror = (event) => {
          console.error('语音识别错误:', event.error);
          setIsListening(false);
        };
        
        // 监听结束
        recognitionInstance.onend = () => {
          setIsListening(false);
          // 如果需要持续监听，可以重新启动
          if (isListening) {
            setTimeout(() => {
              recognitionInstance.start();
            }, 100);
          }
        };
        
        setRecognition(recognitionInstance);
        setIsVoiceSupported(true);
        console.log('语音识别初始化成功');
      } else {
        console.error('浏览器不支持语音识别');
        setIsVoiceSupported(false);
      }
    };

    initVoiceRecognition();
  }, []);

  // 处理语音命令
  const processVoiceCommand = (command: string) => {
    console.log('收到语音命令:', command);
    
    // 转换为小写便于匹配
    const lowerCommand = command.toLowerCase();
    
    // 灯光控制命令
    if (lowerCommand.includes('打开') && lowerCommand.includes('灯')) {
      executeDeviceCommand('light', 'on', command);
    } else if (lowerCommand.includes('关闭') && lowerCommand.includes('灯')) {
      executeDeviceCommand('light', 'off', command);
    }
    // 空调控制命令
    else if (lowerCommand.includes('打开') && lowerCommand.includes('空调')) {
      executeDeviceCommand('air_conditioner', 'on', command);
    } else if (lowerCommand.includes('关闭') && lowerCommand.includes('空调')) {
      executeDeviceCommand('air_conditioner', 'off', command);
    }
    // 电视控制命令
    else if (lowerCommand.includes('打开') && lowerCommand.includes('电视')) {
      executeDeviceCommand('tv', 'on', command);
    } else if (lowerCommand.includes('关闭') && lowerCommand.includes('电视')) {
      executeDeviceCommand('tv', 'off', command);
    }
    // 场景模式命令
    else if (lowerCommand.includes('回家模式')) {
      executeSceneCommand('home_mode', command);
    } else if (lowerCommand.includes('离家模式')) {
      executeSceneCommand('away_mode', command);
    } else if (lowerCommand.includes('睡眠模式')) {
      executeSceneCommand('sleep_mode', command);
    }
    else {
      console.log('未识别的语音命令:', command);
    }
  };

  // 执行设备控制命令
  const executeDeviceCommand = async (deviceType: string, action: string, originalCommand: string) => {
    try {
      console.log(`执行设备命令: ${deviceType} - ${action}`);
      // 这里可以调用Tauri后端API
      // await invoke('control_device', { deviceType, action });
      
      // 更新UI状态
      const actionText = action === 'on' ? '已打开' : '已关闭';
      const deviceName = getDeviceName(deviceType);
      setDeviceStatus(`${deviceName}${actionText}`);
      setLastCommand(`语音: ${originalCommand}`);
    } catch (error) {
      console.error('执行设备命令失败:', error);
    }
  };

  // 执行场景命令
  const executeSceneCommand = async (sceneType: string, originalCommand: string) => {
    try {
      console.log(`执行场景命令: ${sceneType}`);
      // 这里可以调用Tauri后端API
      // await invoke('execute_scene', { sceneType });
      
      // 更新UI状态
      const sceneName = getSceneName(sceneType);
      setDeviceStatus(`${sceneName}已激活`);
      setLastCommand(`语音: ${originalCommand}`);
    } catch (error) {
      console.error('执行场景命令失败:', error);
    }
  };

  // 获取设备名称
  const getDeviceName = (deviceType: string) => {
    const deviceNames: { [key: string]: string } = {
      'light': '灯光',
      'air_conditioner': '空调',
      'tv': '电视',
      'fan': '风扇'
    };
    return deviceNames[deviceType] || deviceType;
  };

  // 获取场景名称
  const getSceneName = (sceneType: string) => {
    const sceneNames: { [key: string]: string } = {
      'home_mode': '回家模式',
      'away_mode': '离家模式',
      'sleep_mode': '睡眠模式',
      'party_mode': '聚会模式'
    };
    return sceneNames[sceneType] || sceneType;
  };

  // 启动语音识别
  const startListening = () => {
    if (recognition && isVoiceSupported) {
      try {
        recognition.start();
        setIsListening(true);
        console.log('开始语音识别');
      } catch (error) {
        console.error('启动语音识别失败:', error);
      }
    }
  };

  // 停止语音识别
  const stopListening = () => {
    if (recognition) {
      recognition.stop();
      setIsListening(false);
      console.log('停止语音识别');
    }
  };

  // 切换语音识别状态
  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // 自动启动语音识别
  useEffect(() => {
    if (recognition && isVoiceSupported) {
      // 延迟启动，确保组件完全加载
      setTimeout(() => {
        startListening();
      }, 1000);
    }
  }, [recognition, isVoiceSupported]);

  // 初始化手势识别
  useEffect(() => {
    const initHandGestureRecognition = async () => {
      try {
        // 加载MediaPipe HandLandmarker模型
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        const landmarker = await HandLandmarker.create(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker.task/v1/hand_landmarker.task`,
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 2
        });
        setHandLandmarker(landmarker);

        // 加载TensorFlow.js Handpose模型
        await tf.setBackend('webgl');
        const model = await handpose.load();
        setHandposeModel(model);

        console.log('手势识别初始化成功');
      } catch (error) {
        console.error('手势识别初始化失败:', error);
      }
    };

    initHandGestureRecognition();
  }, []);

  // 处理语音命令
  const handleVoiceCommand = async (command: string) => {
    setVoiceCommand(command);
    setLastCommand(`语音命令: ${command}`);
    // 根据语音命令执行相应操作
    if (command.includes('打开设备')) {
      setDeviceStatus('设备已打开');
      // await invoke('open_device'); // 暂时注释，等待后端实现
    } else if (command.includes('关闭设备')) {
      setDeviceStatus('设备已关闭');
      // await invoke('close_device'); // 暂时注释，等待后端实现
    } else if (command.includes('调整温度')) {
      setDeviceStatus('温度已调整');
      // await invoke('adjust_temperature', { value: 25 }); // 暂时注释，等待后端实现
    }
  };

  // 处理手势命令
  const handleGestureCommand = async (gesture: string) => {
    setGestureCommand(gesture);
    setLastCommand(`手势命令: ${gesture}`);
    // 根据手势命令执行相应操作
    if (gesture === 'open_device_gesture') {
      setDeviceStatus('设备已打开 (手势)');
      await invoke('open_device');
    } else if (gesture === 'close_device_gesture') {
      setDeviceStatus('设备已关闭 (手势)');
      await invoke('close_device');
    }
  };

  // 模拟手势识别 (用于演示)
  const simulateGesture = (gesture: string) => {
    handleGestureCommand(gesture);
  };

  // 触发健康提醒
  const triggerHealthReminder = () => {
    const reminder = '长时间未活动，请起身活动一下！';
    setHealthReminder(reminder);
    setLastCommand(`健康提醒: ${reminder}`);
    // 可以通过Tauri发送通知
    invoke('show_notification', { title: '健康提醒', body: reminder });
  };

  // 视图切换
  const navigateTo = (targetView: string) => {
    setView(targetView);
  };

  // 手势滑动处理
  const handleGestureSwipe = (direction: 'left' | 'right') => {
    const views = ['home', 'devices', 'scenes', 'status', 'settings'];
    const currentIndex = views.indexOf(view);
    
    if (direction === 'left') {
      const nextIndex = (currentIndex + 1) % views.length;
      navigateTo(views[nextIndex]);
    } else {
      const prevIndex = (currentIndex - 1 + views.length) % views.length;
      navigateTo(views[prevIndex]);
    }
  };

  // 渲染主页视图
  const renderHomeView = () => {
    const currentTime = new Date().toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    return (
      <div className="watch-view home-view">
        <div className="time-display">
          {currentTime}
        </div>
        

        
        <div className="main-controls">
          <div className="control-grid">
            <button className="control-btn" onClick={() => navigateTo('devices')}>
              <span className="btn-icon">⚡</span>
              <span className="btn-text">设备</span>
            </button>
            <button className="control-btn" onClick={() => navigateTo('scenes')}>
              <span className="btn-icon">🎛️</span>
              <span className="btn-text">场景</span>
            </button>
            <button className="control-btn" onClick={() => navigateTo('status')}>
              <span className="btn-icon">📊</span>
              <span className="btn-text">状态</span>
            </button>
            <button className="control-btn" onClick={() => navigateTo('settings')}>
              <span className="btn-icon">⚙️</span>
              <span className="btn-text">设置</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const toggleDeviceStatus = (id: string) => {
    const deviceToToggle = devices.find(device => device.id === id);
    if (!deviceToToggle) return;

    const newStatus = !deviceToToggle.status;
    const command = newStatus ? 'ON' : 'OFF';

    let topic = '';
    let message = command;

    if (id === 'light_1') {
      topic = 'home/light';
    } else if (id === 'ac_1') {
      topic = 'home/air_conditioner';
    } else {
      console.warn('未知设备类型，无法发送MQTT命令');
      return;
    }

    if (mqttClient) {
      mqttClient.publish(topic, message, (err) => {
        if (err) {
          console.error('MQTT Publish error:', err);
        } else {
          console.log(`MQTT 消息已发布到主题 ${topic}: ${message}`);
          setDevices(prevDevices =>
            prevDevices.map(device =>
              device.id === id ? { ...device, status: newStatus } : device
            )
          );
        }
      });
    } else {
      console.error('MQTT 客户端未初始化');
    }
  };

  // 渲染设备控制视图
  const renderDevicesView = () => (
    <div className="watch-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
        <h3 className="view-title">设备控制</h3>
      </div>
      <div className="device-controls">
        {devices.map(device => (
          <button
            key={device.id}
            className={`device-btn ${device.status ? 'active' : ''}`}
            onClick={() => toggleDeviceStatus(device.id)}
          >
            <span className="device-icon">
              {device.type === 'light' && '💡'}
              {device.type === 'media' && '📺'}
              {device.type === 'sensor' && '❄️'}
            </span>
            <span className="device-name">{device.name}</span>
            <span className="device-status">
              {device.type === 'sensor' ? `${device.value}°C` : (device.status ? '开启' : '关闭')}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  // 渲染场景控制视图
  const renderScenesView = () => (
    <div className="watch-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
        <h3 className="view-title">场景控制</h3>
      </div>
      <div className="scene-controls">
        <button className="scene-btn" onClick={() => executeSceneCommand('起床模式')}>
          <span className="scene-icon">🌅</span>
          <span className="scene-name">起床模式</span>
        </button>
        <button className="scene-btn" onClick={() => executeSceneCommand('睡眠模式')}>
          <span className="scene-icon">🌙</span>
          <span className="scene-name">睡眠模式</span>
        </button>
        <button className="scene-btn" onClick={() => executeSceneCommand('回家模式')}>
          <span className="scene-icon">🏠</span>
          <span className="scene-name">回家模式</span>
        </button>
        <button className="scene-btn" onClick={() => executeSceneCommand('离家模式')}>
          <span className="scene-icon">🚪</span>
          <span className="scene-name">离家模式</span>
        </button>
      </div>
    </div>
  );

  // 渲染状态监控视图
  const renderStatusView = () => (
    <div className="watch-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
        <h3 className="view-title">系统状态</h3>
      </div>
      
      <div className="status-section">
        <div className="status-category">
          <h4 className="category-title">语音识别</h4>
          <div className={`status-indicator ${isListening ? 'active' : ''}`} onClick={toggleListening}>
            <span className="indicator-icon">🎤</span>
            <span className="indicator-text">{isListening ? '监听中' : '点击启动'}</span>
          </div>
          {transcript && (
            <div className="status-info">
              <span className="info-label">识别中:</span>
              <span className="info-value">{transcript}</span>
            </div>
          )}
          {voiceCommand && !transcript && (
            <div className="status-info">
              <span className="info-label">最后命令:</span>
              <span className="info-value">{voiceCommand}</span>
            </div>
          )}
          {!isVoiceSupported && (
            <div className="status-info error">
              <span className="info-value">浏览器不支持语音识别</span>
            </div>
          )}
        </div>
        
        <div className="status-category">
          <h4 className="category-title">手势识别</h4>
          <div className="status-indicator">
            <span className="indicator-icon">✋</span>
            <span className="indicator-text">手势识别</span>
          </div>
        </div>
        
        <div className="status-category">
          <h4 className="category-title">系统信息</h4>
          <div className="status-info">
            <span className="info-label">连接状态:</span>
            <span className="info-value">已连接</span>
          </div>
          <div className="status-info">
            <span className="info-label">电池:</span>
            <span className="info-value">85%</span>
          </div>
        </div>
      </div>
    </div>
  );
  
  // 渲染设置视图
  const renderSettingsView = () => (
    <div className="watch-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
        <h3 className="view-title">设置</h3>
      </div>
      <div className="settings-list">
        <div className="setting-item">
          <span className="setting-icon">🔊</span>
          <span className="setting-name">音量设置</span>
          <span className="setting-value">80%</span>
        </div>
        <div className="setting-item">
          <span className="setting-icon">🌙</span>
          <span className="setting-name">夜间模式</span>
          <span className="setting-value">关闭</span>
        </div>
        <div className="setting-item">
          <span className="setting-icon">🔔</span>
          <span className="setting-name">通知</span>
          <span className="setting-value">开启</span>
        </div>
        <div className="setting-item">
          <span className="setting-icon">🔒</span>
          <span className="setting-name">隐私设置</span>
          <span className="setting-value">&gt;</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="smartwatch-container">
      <div className="watch-screen">
        {view === 'home' && renderHomeView()}
        {view === 'devices' && renderDevicesView()}
        {view === 'scenes' && renderScenesView()}
        {view === 'status' && renderStatusView()}
        {view === 'settings' && renderSettingsView()}
      </div>
    </div>
  );
}

export default App;