import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import VoiceControl from './components/VoiceControl';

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
  const [view, setView] = useState('home'); // 'home', 'devices', 'scenes', 'status', 'settings', 'device-detail'
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [isVoiceControlVisible, setIsVoiceControlVisible] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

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

    // 清理函数
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [selectedDevice]);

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

        <div className="main-controls">
          <div className="control-grid">
            <button className="control-btn" onClick={() => navigateTo('devices')}>
              <span className="btn-icon">⚡️</span>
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
            <button className="control-btn" onClick={() => setIsVoiceControlVisible(true)}>
              <span className="btn-icon">🎤</span>
              <span className="btn-text">语音</span>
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
              alert('请在命令行窗口中按任意键来停止所有服务。');
            }
          }}
        >
          ⏹️ 停止服务
        </button>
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
        {view === 'settings' && renderSettingsView()}
      </div>
      
      <VoiceControl
        devices={homeData.devices}
        rooms={homeData.rooms}
        onControlDevice={handleControlDevice}
        isVisible={isVoiceControlVisible}
        onClose={() => setIsVoiceControlVisible(false)}
      />
    </div>
  );
}

export default App;