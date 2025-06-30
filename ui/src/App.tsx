import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ImprovedVoiceService from './services/ImprovedVoiceService';
import VoiceChat from './components/VoiceChat';
import SimpleGestureInterface from './components/SimpleGestureInterface';
import DeviceManager from './components/DeviceManager';
import { GestureBindingManager } from './services/GestureBindingManager';
import { SmartCommandManager } from './services/SmartCommandManager';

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

interface HomeData {
  rooms: Room[];
  devices: Device[];
}

function App() {
  const [homeData, setHomeData] = useState<HomeData>({ rooms: [], devices: [] });
  const [view, setView] = useState('home'); // 'home', 'devices', 'scenes', 'status', 'settings', 'device-detail', 'voice-debug', 'gesture-config'
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [developerMode, setDeveloperMode] = useState(false);
  const [voiceDebugInfo, setVoiceDebugInfo] = useState({ isListening: false, transcript: '', lastCommand: '', status: '待机中', engine: '未知' });
  const [isVoiceChatActive, setIsVoiceChatActive] = useState(false);
  const [showDeviceManager, setShowDeviceManager] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const voiceServiceRef = useRef<ImprovedVoiceService | null>(null);
  const gestureBindingManagerRef = useRef<GestureBindingManager | null>(null);
  const smartCommandManagerRef = useRef<SmartCommandManager | null>(null);

  const WEBSOCKET_URL = 'ws://localhost:8766';

  // WebSocket连接和消息处理
  useEffect(() => {
    const connectWebSocket = () => {
      setConnectionStatus('connecting');
      const ws = new WebSocket(WEBSOCKET_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket连接已建立');
        setConnectionStatus('connected');
        // 请求初始数据
        ws.send(JSON.stringify({ type: 'get_home_data' }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('收到WebSocket消息:', data);
          
          if (data.type === 'home_data' || data.type === 'device_status_update') {
            setHomeData(data.data);
            
            // 如果当前选中的设备状态更新了，同步更新selectedDevice
            if (selectedDevice && data.data.devices) {
              const updatedDevice = data.data.devices.find((d: Device) => d.id === selectedDevice.id);
              if (updatedDevice) {
                setSelectedDevice(updatedDevice);
              }
            }
          }
        } catch (error) {
          console.error('解析WebSocket消息失败:', error);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket连接已关闭');
        setConnectionStatus('disconnected');
        // 3秒后尝试重连
        setTimeout(connectWebSocket, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket连接错误:', error);
        setConnectionStatus('disconnected');
      };
    };

    connectWebSocket();
    
    // 初始化语音服务
    if (!voiceServiceRef.current) {
      voiceServiceRef.current = new ImprovedVoiceService();
    }

    // 初始化智能指令管理器（如果有数据则传入）
    if (!smartCommandManagerRef.current) {
      smartCommandManagerRef.current = new SmartCommandManager(
        homeData?.rooms || [],
        homeData?.devices || []
      );
    }

    // 初始化手势绑定管理器（需要传入SmartCommandManager实例）
    if (!gestureBindingManagerRef.current && smartCommandManagerRef.current) {
      gestureBindingManagerRef.current = new GestureBindingManager(smartCommandManagerRef.current);
    }

    // 清理函数 - 只在组件卸载时清理，不在页面切换时清理
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      // 注释掉语音服务和手势服务的停止，保持它们始终运行
      // if (voiceServiceRef.current) {
      //   voiceServiceRef.current.stop();
      // }
      // if (gestureBindingManagerRef.current) {
      //   gestureBindingManagerRef.current.stopMonitoring();
      // }
    };
  }, [selectedDevice]);

  // 当设备数据更新时，启动或更新语音服务和智能指令管理器（优化：避免频繁重启）
  useEffect(() => {
    if (homeData && homeData.devices && homeData.rooms) {
      // 更新智能指令管理器的数据
      if (smartCommandManagerRef.current) {
        smartCommandManagerRef.current.updateData(homeData.rooms, homeData.devices);
      }
      
      if (voiceServiceRef.current) {
        // 检查是否已经在运行相同配置的服务
        const currentDeviceCount = homeData.devices?.length || 0;
        const currentRoomCount = homeData.rooms?.length || 0;
        
        // 只有在设备或房间数量发生变化时才重新启动服务
        const shouldRestart = !voiceServiceRef.current.isRunning || 
                             voiceServiceRef.current.lastDeviceCount !== currentDeviceCount ||
                             voiceServiceRef.current.lastRoomCount !== currentRoomCount;
        
        if (shouldRestart) {
          console.log('🎯 启动/更新持续语音监听服务...', {
            devices: currentDeviceCount,
            rooms: currentRoomCount
          });
          
          voiceServiceRef.current.start(
            homeData.devices || [],
            homeData.rooms || [],
            sendControlCommand,
            // 调试回调函数 - 始终更新状态，不仅仅在开发者模式下
            (debugInfo) => {
              setVoiceDebugInfo(debugInfo);
              // 如果监听成功启动，显示提示
              if (debugInfo.isListening && debugInfo.isWakeWordActive && !debugInfo.error) {
                console.log('✅ 持续语音监听已启动 - 可以说"小爱同学"来唤醒');
              }
            },
            // 唤醒词检测回调
            () => {
              console.log('🎯 检测到唤醒词"小爱同学" - 自动打开语音控制界面');
              setIsVoiceChatActive(true);
              console.log('🎯 语音控制界面已激活');
            }
          );
          
          // 记录当前配置
          voiceServiceRef.current.lastDeviceCount = currentDeviceCount;
          voiceServiceRef.current.lastRoomCount = currentRoomCount;
        } else {
          console.log('🔄 语音服务配置未变化，跳过重启');
        }
      }
    }
  }, [homeData]);

  // 确保语音服务在开发者模式开启时立即更新调试信息
  useEffect(() => {
    if (developerMode && voiceServiceRef.current) {
      // 强制更新一次调试信息
      voiceServiceRef.current.updateDebugInfo?.();
    }
  }, [developerMode]);

  // 定期更新语音状态指示器（降低频率）
  useEffect(() => {
    const statusUpdateInterval = setInterval(() => {
      if (voiceServiceRef.current && developerMode) {
        voiceServiceRef.current.updateDebugInfo?.();
      }
    }, 3000); // 每3秒更新一次状态，且仅在开发者模式下

    return () => clearInterval(statusUpdateInterval);
  }, [developerMode]);

  const handleControlDevice = (deviceId: string, action: string, value?: any) => {
    console.log(`[控制设备] 设备ID: ${deviceId}, 动作: ${action}, 值: ${value}`);
    
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const command = {
        type: 'device_command',
        deviceId,
        action,
        value
      };
      
      wsRef.current.send(JSON.stringify(command));
      console.log('设备控制命令已发送:', command);
    } else {
      console.error('WebSocket连接未建立，无法发送控制命令');
    }
  };

  // 语音控制命令处理函数
  const sendControlCommand = (deviceId: string, action: string, value?: any) => {
    console.log(`[语音控制] 设备ID: ${deviceId}, 动作: ${action}, 值: ${value}`);
    handleControlDevice(deviceId, action, value);
  };

  // 发送设备数据更新到后端
  const sendDeviceUpdate = (data?: HomeData) => {
    const dataToSend = data || homeData;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const updateMessage = {
        type: 'update_data',
        data: dataToSend,
        timestamp: Date.now()
      };
      
      wsRef.current.send(JSON.stringify(updateMessage));
      console.log('发送数据更新:', updateMessage);
    } else {
      console.warn('WebSocket未连接，无法发送数据更新');
    }
  };

  // 视图切换
  const navigateTo = (targetView: string) => {
    setView(targetView);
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

        {/* 语音识别状态指示器 - 只在开发者模式下显示 */}
        {developerMode && (
          <div className="voice-status-home">
            <div className={`voice-indicator ${voiceDebugInfo.status === '正在监听' ? 'listening' : 'idle'}`}>
              <span className="voice-icon">🎤</span>
              <span className="voice-text">
                {voiceDebugInfo.status === '正在监听' ? '语音识别中...' : '语音待机'}
              </span>
            </div>
            
            {/* 语音监听状态指示器 */}
            <div className={`px-3 py-1 rounded-full text-sm flex items-center space-x-1 ${
              voiceDebugInfo?.isListening && voiceDebugInfo?.isWakeWordActive && !voiceDebugInfo?.error
                ? 'bg-blue-100 text-blue-800' 
                : voiceDebugInfo?.error
                ? 'bg-red-100 text-red-800'
                : 'bg-gray-100 text-gray-600'
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                voiceDebugInfo?.isListening && voiceDebugInfo?.isWakeWordActive && !voiceDebugInfo?.error
                  ? 'bg-blue-500 animate-pulse' 
                  : voiceDebugInfo?.error
                  ? 'bg-red-500'
                  : 'bg-gray-400'
              }`}></span>
              <span>
                {voiceDebugInfo?.isListening && voiceDebugInfo?.isWakeWordActive && !voiceDebugInfo?.error
                  ? '🎤 监听中' 
                  : voiceDebugInfo?.error
                  ? '❌ 监听失败'
                  : '⏸️ 未监听'}
              </span>
            </div>
            
            {/* 麦克风状态监控面板 */}
            <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
              <div className="font-semibold mb-1">🔧 语音服务调试信息</div>
              <div>引擎: {voiceDebugInfo?.engine || '未知'}</div>
              <div>状态: {voiceDebugInfo?.status || '未知'}</div>
              <div>唤醒词模式: {voiceDebugInfo?.isWakeWordActive ? '✅' : '❌'}</div>
              <div>监听状态: {voiceDebugInfo?.isListening ? '✅' : '❌'}</div>
              {voiceDebugInfo?.transcript && (
                <div>最新识别: {voiceDebugInfo.transcript}</div>
              )}
              {voiceDebugInfo?.error && (
                <div className="text-red-600">错误: {voiceDebugInfo.error}</div>
              )}
              <div className="mt-1 text-gray-500">
                设备数: {homeData?.devices?.length || 0} | 
                房间数: {homeData?.rooms?.length || 0}
              </div>
            </div>
          </div>
        )}


        
        {voiceDebugInfo?.error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center space-x-2">
                <span className="text-red-500">❌</span>
                <span className="text-red-800 font-medium">语音控制启动失败</span>
              </div>
              <p className="text-red-700 text-sm mt-1">
                {voiceDebugInfo.error}
              </p>
              <p className="text-red-600 text-xs mt-2">
                请检查浏览器麦克风权限设置，或尝试刷新页面重新启动语音服务。
              </p>
            </div>
        )}

        <div className="control-grid">
            <button className="control-btn" onClick={() => navigateTo('devices')}>
              <span className="btn-icon">⚡️</span>
              <span className="btn-text">设备</span>
            </button>
            <button className="control-btn" onClick={() => setShowDeviceManager(true)}>
              <span className="btn-icon">🏠</span>
              <span className="btn-text">管理</span>
            </button>
            <button className="control-btn" onClick={() => navigateTo('gesture-watch')}>
              <span className="btn-icon">👋</span>
              <span className="btn-text">手势识别</span>
            </button>
            <button className="control-btn" onClick={() => navigateTo('settings')}>
              <span className="btn-icon">⚙️</span>
              <span className="btn-text">设置</span>
            </button>
          </div>
      </div>
    );
  };

  // 渲染设备控制视图 - 手环优化版本
  const renderDevicesView = () => {
    const devices = homeData.devices || [];
    const rooms = homeData.rooms || [];
    
    // 按房间分组设备
    const devicesByRoom = devices.reduce((acc, device) => {
      const room = rooms.find(r => r.id === device.roomId);
      const roomName = room ? room.name : '未分配房间';
      if (!acc[roomName]) {
        acc[roomName] = [];
      }
      acc[roomName].push(device);
      return acc;
    }, {} as Record<string, Device[]>);

    return (
      <div className="watch-view">
        <div className="view-header">
          <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
          <h3 className="view-title">设备控制</h3>
          <div className="connection-status">
            <span className={`status-indicator ${connectionStatus}`}>
              {connectionStatus === 'connected' ? '●' : connectionStatus === 'connecting' ? '◐' : '○'}
            </span>
          </div>
        </div>
        
        {devices.length === 0 ? (
          <div className="no-devices">
            <p>暂无设备</p>
            <p>请在模拟器中添加设备</p>
          </div>
        ) : (
          <div className="unified-device-controls">
            {Object.entries(devicesByRoom).map(([roomName, roomDevices]) => (
              <div key={roomName}>
                <div className="room-header">
                  <h4>{roomName}</h4>
                </div>
                {roomDevices.map(device => (
                  <div key={device.id} className="unified-device-card">
                    {/* 设备标题和状态 */}
                    <div className="device-title-row">
                      <h3>{device.name}</h3>
                      <span className={`status-dot ${device.status ? 'on' : 'off'}`}>
                        {device.status ? '●' : '○'}
                      </span>
                    </div>
                    
                    {/* 开关控制 */}
                    <div className="device-control-row">
                      <span className="control-label">电源</span>
                      <button 
                        className={`toggle-switch ${device.status ? 'on' : 'off'}`}
                        onClick={() => handleControlDevice(device.id, 'toggle')}
                      >
                        <div className="switch-slider"></div>
                      </button>
                    </div>
                    
                    {/* 空调温度控制 */}
                    {(device.type === 'air_conditioner' || device.type === 'ac') && (
                      <>
                        <div className="device-control-row">
                          <span className="control-label">温度</span>
                          <div className="temp-display-compact">
                            <span className="temp-value-compact">{device.value || 24}°C</span>
                          </div>
                        </div>
                        
                        <div className="device-control-row">
                          <span className="control-label">调节</span>
                          <div className="temp-adjust-compact">
                            <button 
                              className="temp-adjust-btn minus"
                              onClick={() => handleControlDevice(device.id, 'set_temperature', (device.value || 24) - 1)}
                            >
                              −
                            </button>
                            <button 
                              className="temp-adjust-btn plus"
                              onClick={() => handleControlDevice(device.id, 'set_temperature', (device.value || 24) + 1)}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        
                        <div className="device-control-row">
                          <span className="control-label">快捷</span>
                          <div className="preset-compact">
                            <button 
                              className="preset-compact-btn"
                              onClick={() => handleControlDevice(device.id, 'set_temperature', 18)}
                            >
                              18°
                            </button>
                            <button 
                              className="preset-compact-btn"
                              onClick={() => handleControlDevice(device.id, 'set_temperature', 22)}
                            >
                              22°
                            </button>
                            <button 
                              className="preset-compact-btn"
                              onClick={() => handleControlDevice(device.id, 'set_temperature', 26)}
                            >
                              26°
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                    
                    {/* 分隔线 */}
                    {roomDevices.indexOf(device) < roomDevices.length - 1 && (
                      <div className="device-separator"></div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // 渲染设备详细控制视图
  const renderDeviceDetailView = () => {
    if (!selectedDevice) {
      navigateTo('devices');
      return null;
    }

    return (
      <div className="watch-view">
        <div className="view-header">
          <button className="back-btn" onClick={() => navigateTo('devices')}>‹</button>
          <h3 className="view-title">{selectedDevice.name}</h3>
        </div>
        <div className="device-detail-controls">
          <div className="status-section">
            <p>状态: <span className={selectedDevice.status ? 'status-on' : 'status-off'}>
              {selectedDevice.status ? '开启' : '关闭'}
            </span></p>
            <button 
              className="control-btn-large" 
              onClick={() => handleControlDevice(selectedDevice.id, 'toggle')}
            >
              {selectedDevice.status ? '关闭' : '开启'}
            </button>
          </div>
          
          {(selectedDevice.type === 'air_conditioner' || selectedDevice.type === 'ac') && (
            <div className="temperature-section">
              <h4>温度控制</h4>
              <div className="temp-controls">
                <button 
                  className="temp-btn" 
                  onClick={() => handleControlDevice(selectedDevice.id, 'set_temperature', (selectedDevice.value || 24) - 1)}
                >
                  −
                </button>
                <div className="temp-display-center">
                  <span className="current-temp">{selectedDevice.value || 24}°C</span>
                </div>
                <button 
                  className="temp-btn" 
                  onClick={() => handleControlDevice(selectedDevice.id, 'set_temperature', (selectedDevice.value || 24) + 1)}
                >
                  +
                </button>
              </div>
              <div className="preset-temps">
                <button 
                  className="preset-btn"
                  onClick={() => handleControlDevice(selectedDevice.id, 'set_temperature', 18)}
                >
                  18°C
                </button>
                <button 
                  className="preset-btn"
                  onClick={() => handleControlDevice(selectedDevice.id, 'set_temperature', 22)}
                >
                  22°C
                </button>
                <button 
                  className="preset-btn"
                  onClick={() => handleControlDevice(selectedDevice.id, 'set_temperature', 26)}
                >
                  26°C
                </button>
                <button 
                  className="preset-btn"
                  onClick={() => handleControlDevice(selectedDevice.id, 'set_temperature', 30)}
                >
                  30°C
                </button>
              </div>
            </div>
          )}
          
          {selectedDevice.type === 'light' && (
            <div className="light-controls">
              <h4>灯光控制</h4>
              <div className="control-info">
                <p>点击上方开关按钮来控制灯光</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // 渲染设备状态视图
  const renderStatusView = () => (
    <div className="watch-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
        <h3 className="view-title">设备状态</h3>
      </div>
      <div className="status-list">
        {homeData.devices.map(device => (
          <div key={device.id} className="status-card">
            <div className="status-header">
              <h4>{device.name}</h4>
              <button 
                className={`status-toggle-btn ${device.status ? 'active' : 'inactive'}`}
                onClick={() => handleControlDevice(device.id, 'toggle')}
              >
                {device.status ? '开启' : '关闭'}
              </button>
            </div>
            <div className="status-info">
              <span className={`status-indicator ${device.status ? 'on' : 'off'}`}>
                {device.status ? '●' : '○'} {device.status ? '运行中' : '已关闭'}
              </span>
              {(device.type === 'air_conditioner' || device.type === 'ac') && (
                <div className="temp-info">
                  <span className="temp-label">温度: </span>
                  <span className="temp-value">{device.value || 24}°C</span>
                  <div className="temp-quick-controls">
                    <button 
                      className="temp-quick-btn"
                      onClick={() => handleControlDevice(device.id, 'set_temperature', (device.value || 24) - 1)}
                    >
                      -1°
                    </button>
                    <button 
                      className="temp-quick-btn"
                      onClick={() => handleControlDevice(device.id, 'set_temperature', (device.value || 24) + 1)}
                    >
                      +1°
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="last-updated">
              最后更新: {device.last_updated ? new Date(device.last_updated * 1000).toLocaleTimeString('zh-CN') : '未知'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // 渲染空视图作为占位符
  const renderPlaceholderView = (title: string) => (
    <div className="watch-view">
       <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('home')}>‹</button>
        <h3 className="view-title">{title}</h3>
      </div>
      <p style={{textAlign: 'center', marginTop: '20px'}}>功能正在开发中...</p>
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
          <span>系统版本</span>
          <span>v1.0.0</span>
        </div>
        <div className="setting-item">
          <span>设备数量</span>
          <span>{homeData.devices.length}</span>
        </div>
        <div className="setting-item">
          <span>后端状态</span>
          <span className="status-indicator">运行中</span>
        </div>
        <div className="setting-item">
          <span>开发者模式</span>
          <button 
            className={`toggle-btn ${developerMode ? 'active' : 'inactive'}`}
            onClick={() => setDeveloperMode(!developerMode)}
          >
            {developerMode ? '开启' : '关闭'}
          </button>
        </div>
        {developerMode && (
          <>
            <div className="setting-item">
              <span>当前语音引擎</span>
              <span className="engine-name">{voiceDebugInfo.engine}</span>
            </div>
            <div className="setting-item">
              <button 
                className="engine-switch-btn"
                onClick={() => {
                  if (voiceServiceRef.current) {
                    const success = voiceServiceRef.current.switchEngine();
                    if (success) {
                      alert('语音引擎切换成功！');
                    } else {
                      alert('没有可用的备用引擎');
                    }
                  }
                }}
              >
                🔄 切换语音引擎
              </button>
            </div>
            <div className="setting-item">
              <button 
                className="voice-debug-btn"
                onClick={() => navigateTo('voice-debug')}
              >
                🎤 语音调试
              </button>
            </div>
            <div className="setting-item">
              <button 
                className="toggle-btn inactive"
                onClick={() => {
                  setDeveloperMode(false);
                  alert('已退出开发者模式');
                }}
              >
                退出开发者模式
              </button>
            </div>
          </>
        )}
        <div className="setting-item">
          <button 
            className="debug-btn"
            onClick={() => window.open('file:///d:/Downloads/miha/project2721707-303809/debug.html', '_blank')}
          >
            🔧 调试工具
          </button>
        </div>
        <div className="setting-item">
          <button 
            className="stop-btn"
            onClick={() => {
              if (confirm('确定要停止所有服务吗？这将关闭后端和模拟器。')) {
                // 尝试通过WebSocket发送停止命令
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  wsRef.current.send(JSON.stringify({
                    type: 'shutdown_request',
                    timestamp: Date.now()
                  }));
                  alert('已发送停止命令到后端服务。如果服务未自动关闭，请在命令行窗口中按任意键手动停止。');
                } else {
                  alert('无法连接到后端服务。请在命令行窗口中按任意键来停止所有服务。');
                }
              }
            }}
          >
            ⏹️ 停止服务
          </button>
        </div>
        <div className="setting-item">
          <button 
            className="cleanup-btn"
            onClick={() => {
              if (confirm('确定要清理所有终端窗口吗？')) {
                // 尝试通过WebSocket发送清理命令
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  wsRef.current.send(JSON.stringify({
                    type: 'cleanup_terminals',
                    timestamp: Date.now()
                  }));
                  alert('已发送终端清理命令。');
                } else {
                  alert('无法连接到后端服务进行自动清理。');
                }
              }
            }}
          >
            🧹 清理终端
          </button>
        </div>
      </div>
    </div>
  );

  // 渲染语音调试视图
  const renderVoiceDebugView = () => (
    <div className="watch-view voice-debug-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => navigateTo('settings')}>‹</button>
        <h3 className="view-title">语音调试</h3>
      </div>
      <div className="voice-debug-content">
        <div className="voice-engine-info">
          <h4>当前引擎:</h4>
          <p className="engine-name">{voiceDebugInfo.engine || '未知'}</p>
        </div>
        <div className="voice-status-indicator">
          <div className={`status-dot ${voiceDebugInfo.status === '正在监听' ? 'active' : ''}`}></div>
          <span>{voiceDebugInfo.status || '未启动'}</span>
        </div>
        <div className="voice-audio-status">
          <h4>音频状态:</h4>
          <p>监听状态: {voiceDebugInfo.isListening ? '✅ 正在监听' : '❌ 未监听'}</p>
          <p>唤醒词模式: {voiceDebugInfo.isWakeWordActive ? '✅ 激活' : '❌ 未激活'}</p>
        </div>
        <div className="voice-transcript">
          <h4>识别结果:</h4>
          <p>{voiceDebugInfo.transcript || '(等待语音输入...)'}</p>
        </div>
        <div className="voice-command">
          <h4>最后指令:</h4>
          <p>{voiceDebugInfo.command || '(无)'}</p>
        </div>
        {voiceDebugInfo.error && (
          <div className="voice-error">
            <h4>错误信息:</h4>
            <p className="error-text">{voiceDebugInfo.error}</p>
          </div>
        )}
        <div className="voice-controls">
          <button 
            className="voice-test-btn"
            onClick={() => {
              if (voiceServiceRef.current) {
                const success = voiceServiceRef.current.switchEngine();
                if (success) {
                  alert('语音引擎切换成功！');
                } else {
                  alert('没有可用的备用引擎');
                }
              }
            }}
          >
            🔄 切换引擎
          </button>
          <button 
            className="voice-test-btn"
            onClick={() => {
              if (voiceServiceRef.current) {
                voiceServiceRef.current.updateDebugInfo();
                alert('调试信息已刷新');
              }
            }}
          >
            🔄 刷新状态
          </button>
          <button 
             className="voice-test-btn restart-btn"
             onClick={async () => {
               if (voiceServiceRef.current) {
                 try {
                   voiceServiceRef.current.stop();
                   await new Promise(resolve => setTimeout(resolve, 1000));
                   await voiceServiceRef.current.start(
                     homeData.devices || [],
                     homeData.rooms || [],
                     sendControlCommand,
                     (debugInfo) => {
                       setVoiceDebugInfo(debugInfo);
                     }
                   );
                   alert('语音服务重启成功！');
                 } catch (error) {
                   alert('重启失败: ' + (error instanceof Error ? error.message : '未知错误'));
                 }
               }
             }}
           >
             🔄 重启服务
           </button>
           <button 
             className="voice-test-btn permission-btn"
             onClick={async () => {
               if (voiceServiceRef.current) {
                 try {
                   const permission = await voiceServiceRef.current.checkMicrophonePermission();
                   if (permission === 'granted') {
                     alert('麦克风权限已授予');
                   } else if (permission === 'denied') {
                     alert('麦克风权限被拒绝，请在浏览器设置中手动允许');
                   } else {
                     const success = await voiceServiceRef.current.requestMicrophonePermission();
                     if (success) {
                       alert('麦克风权限获取成功！');
                     } else {
                       alert('麦克风权限获取失败，请检查设备和浏览器设备');
                     }
                   }
                 } catch (error) {
                   alert('权限检查失败: ' + (error instanceof Error ? error.message : '未知错误'));
                 }
               }
             }}
           >
             🎤 检查权限
           </button>
           <button 
             className="voice-test-btn test-btn"
             onClick={() => {
               if (voiceServiceRef.current) {
                 // 模拟语音识别结果用于测试
                 const testTranscript = '小爱同学';
                 alert(`测试语音识别: "${testTranscript}"\n请查看控制台日志了解详细信息`);
                 console.log('=== 语音识别测试 ===');
                 console.log('当前引擎:', voiceDebugInfo.engine);
                 console.log('监听状态:', voiceDebugInfo.isListening);
                 console.log('唤醒词模式:', voiceDebugInfo.isWakeWordActive);
                 console.log('==================');
               }
             }}
           >
             🧪 测试识别
           </button>
           

        </div>
      </div>
    </div>
  );

  return (
    <div className="smartwatch-container">
      <div className="watch-screen">
        {view === 'home' && renderHomeView()}
        {view === 'devices' && renderDevicesView()}
        {view === 'device-detail' && renderDeviceDetailView()}
        {view === 'scenes' && renderPlaceholderView('场景控制')}
        {view === 'status' && renderStatusView()}
        {view === 'gesture-watch' && (
           <SimpleGestureInterface
             onClose={() => setView('home')}
           />
         )}
        

        
        {/* 设备管理器界面 */}
         {showDeviceManager && (
           <DeviceManager
             rooms={homeData?.rooms || []}
             devices={homeData?.devices || []}
             onAddRoom={(roomName) => {
               const newRoom = {
                 id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                 name: roomName,
                 createdAt: new Date().toISOString()
               };
               const newHomeData = {
                 ...homeData,
                 rooms: [...(homeData?.rooms || []), newRoom]
               };
               setHomeData(newHomeData);
               localStorage.setItem('homeData', JSON.stringify(newHomeData));
               sendDeviceUpdate(newHomeData);
             }}
             onAddDevice={(device) => {
               const newDevice = {
                 ...device,
                 id: Date.now().toString(36) + Math.random().toString(36).substr(2),
                 createdAt: new Date().toISOString()
               };
               const newHomeData = {
                 ...homeData,
                 devices: [...(homeData?.devices || []), newDevice]
               };
               setHomeData(newHomeData);
               localStorage.setItem('homeData', JSON.stringify(newHomeData));
               sendDeviceUpdate(newHomeData);
             }}
             onDeleteRoom={(roomId) => {
               const newHomeData = {
                 ...homeData,
                 rooms: (homeData?.rooms || []).filter(room => room.id !== roomId),
                 devices: (homeData?.devices || []).filter(device => device.roomId !== roomId)
               };
               setHomeData(newHomeData);
               localStorage.setItem('homeData', JSON.stringify(newHomeData));
               sendDeviceUpdate(newHomeData);
             }}
             onDeleteDevice={(deviceId) => {
               const newHomeData = {
                 ...homeData,
                 devices: (homeData?.devices || []).filter(device => device.id !== deviceId)
               };
               setHomeData(newHomeData);
               localStorage.setItem('homeData', JSON.stringify(newHomeData));
               sendDeviceUpdate(newHomeData);
             }}
             onClose={() => setShowDeviceManager(false)}
           />
         )}

        {/* 语音对话界面 */}
        {isVoiceChatActive && (
          <VoiceChat
            isActive={isVoiceChatActive}
            onClose={() => {
              console.log('🎯 VoiceChat关闭，恢复唤醒词监听模式');
              setIsVoiceChatActive(false);
              // 确保语音服务回到唤醒词监听模式
              if (voiceServiceRef.current) {
                console.log('🔄 重新启动语音服务的唤醒词监听');
                // 停止当前监听
                voiceServiceRef.current.stop();
                // 延迟重启以确保完全停止
                setTimeout(async () => {
                  if (voiceServiceRef.current && homeData) {
                    try {
                      await voiceServiceRef.current.start(
                        homeData.devices || [],
                        homeData.rooms || [],
                        sendControlCommand,
                        (debugInfo) => {
                          setVoiceDebugInfo(debugInfo);
                        },
                        () => {
                          console.log('🎤 唤醒词检测到，启动语音聊天');
                          setIsVoiceChatActive(true);
                        }
                      );
                      console.log('✅ 语音服务唤醒词监听已恢复');
                    } catch (error) {
                      console.error('❌ 恢复语音服务失败:', error);
                    }
                  }
                }, 500);
              }
            }}
            voiceService={voiceServiceRef.current}
            onControlDevice={sendControlCommand}
            devices={homeData?.devices || []}
            rooms={homeData?.rooms || []}
          />
        )}
        {view === 'settings' && renderSettingsView()}
        {view === 'voice-debug' && renderVoiceDebugView()}
      </div>
    </div>
  );
}

export default App;