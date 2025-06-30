import React, { useState, useEffect } from 'react';
import '../styles/DeviceManager.css';

interface Device {
  id: string;
  name: string;
  type: 'light' | 'ac' | 'air_conditioner' | 'curtain' | 'fan' | 'socket';
  roomId: string;
  status: boolean;
  value?: number;
  createdAt: string;
}

interface Room {
  id: string;
  name: string;
  createdAt: string;
}

interface DeviceManagerProps {
  rooms: Room[];
  devices: Device[];
  onAddRoom: (roomName: string) => void;
  onAddDevice: (device: Omit<Device, 'id' | 'createdAt'>) => void;
  onDeleteRoom: (roomId: string) => void;
  onDeleteDevice: (deviceId: string) => void;
  onClose: () => void;
}

// 设备类型配置
const deviceTypes = {
  light: { name: '智能灯', icon: '💡', color: '#f6e05e' },
  curtain: { name: '窗帘', icon: '🪟', color: '#9f7aea' },
  fan: { name: '风扇', icon: '🌀', color: '#4fd1c7' },
  ac: { name: '空调', icon: '❄️', color: '#63b3ed' },
  socket: { name: '插座', icon: '🔌', color: '#fc8181' }
};

const DeviceManager: React.FC<DeviceManagerProps> = ({
  rooms,
  devices,
  onAddRoom,
  onAddDevice,
  onDeleteRoom,
  onDeleteDevice,
  onClose
}) => {
  const [currentView, setCurrentView] = useState<'main' | 'add-room' | 'add-device'>('main');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [roomName, setRoomName] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [selectedDeviceType, setSelectedDeviceType] = useState<keyof typeof deviceTypes | ''>('');

  // 生成唯一ID
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  // 处理添加房间
  const handleAddRoom = () => {
    if (!roomName.trim()) return;
    onAddRoom(roomName.trim());
    setRoomName('');
    setCurrentView('main');
  };

  // 处理添加设备
  const handleAddDevice = () => {
    if (!deviceName.trim() || !selectedDeviceType || !selectedRoomId) return;
    
    const newDevice = {
      name: deviceName.trim(),
      type: selectedDeviceType as Device['type'],
      roomId: selectedRoomId,
      status: false,
      value: selectedDeviceType === 'ac' ? 24 : undefined
    };
    
    onAddDevice(newDevice);
    setDeviceName('');
    setSelectedDeviceType('');
    setSelectedRoomId('');
    setCurrentView('main');
  };

  // 渲染主界面
  const renderMainView = () => {
    // 按房间分组设备
    const devicesByRoom = devices.reduce((acc, device) => {
      const room = rooms.find(r => r.id === device.roomId);
      const roomName = room ? room.name : '未分配房间';
      if (!acc[roomName]) {
        acc[roomName] = { room, devices: [] };
      }
      acc[roomName].devices.push(device);
      return acc;
    }, {} as Record<string, { room?: Room; devices: Device[] }>);

    return (
      <div className="device-manager-main">
        <div className="manager-header">
          <button className="back-btn" onClick={onClose}>‹</button>
          <h3>设备管理</h3>
          <div className="header-actions">
            <button 
              className="action-btn add-room-btn"
              onClick={() => setCurrentView('add-room')}
            >
              + 房间
            </button>
            <button 
              className="action-btn add-device-btn"
              onClick={() => setCurrentView('add-device')}
            >
              + 设备
            </button>
          </div>
        </div>

        <div className="rooms-list">
          {rooms.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🏠</div>
              <p>暂无房间</p>
              <p>点击"+ 房间"开始添加</p>
            </div>
          ) : (
            Object.entries(devicesByRoom).map(([roomName, { room, devices: roomDevices }]) => (
              <div key={roomName} className="room-section">
                <div className="room-header">
                  <div className="room-info">
                    <h4>{roomName}</h4>
                    <span className="device-count">{roomDevices.length} 个设备</span>
                  </div>
                  {room && (
                    <button 
                      className="delete-room-btn"
                      onClick={() => {
                        if (window.confirm(`确定要删除房间"${roomName}"吗？房间内的所有设备也会被删除。`)) {
                          onDeleteRoom(room.id);
                        }
                      }}
                    >
                      🗑️
                    </button>
                  )}
                </div>
                
                <div className="devices-grid">
                  {roomDevices.map(device => {
                    const deviceType = deviceTypes[device.type];
                    return (
                      <div key={device.id} className="device-card">
                        <div className="device-header">
                          <div className="device-icon" style={{ backgroundColor: deviceType.color }}>
                            {deviceType.icon}
                          </div>
                          <div className="device-info">
                            <h5>{device.name}</h5>
                            <span className="device-type">{deviceType.name}</span>
                          </div>
                          <button 
                            className="delete-device-btn"
                            onClick={() => {
                              if (window.confirm(`确定要删除设备"${device.name}"吗？`)) {
                                onDeleteDevice(device.id);
                              }
                            }}
                          >
                            ×
                          </button>
                        </div>
                        <div className="device-status">
                          <span className={`status-indicator ${device.status ? 'on' : 'off'}`}>
                            {device.status ? '开启' : '关闭'}
                          </span>
                          {device.type === 'ac' && device.value && (
                            <span className="temperature">{device.value}°C</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // 渲染添加房间界面
  const renderAddRoomView = () => (
    <div className="add-room-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => setCurrentView('main')}>‹</button>
        <h3>添加房间</h3>
      </div>
      
      <div className="form-content">
        <div className="form-group">
          <label>房间名称</label>
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="例如：客厅、卧室、厨房"
            className="form-input"
          />
        </div>
        
        <button 
          className="submit-btn"
          onClick={handleAddRoom}
          disabled={!roomName.trim()}
        >
          创建房间
        </button>
      </div>
    </div>
  );

  // 渲染添加设备界面
  const renderAddDeviceView = () => (
    <div className="add-device-view">
      <div className="view-header">
        <button className="back-btn" onClick={() => setCurrentView('main')}>‹</button>
        <h3>添加设备</h3>
      </div>
      
      <div className="form-content">
        <div className="form-group">
          <label>设备名称</label>
          <input
            type="text"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            placeholder="例如：客厅吊灯、主卧空调"
            className="form-input"
          />
        </div>
        
        <div className="form-group">
          <label>选择房间</label>
          <select 
            value={selectedRoomId} 
            onChange={(e) => setSelectedRoomId(e.target.value)}
            className="form-select"
          >
            <option value="">请选择房间</option>
            {rooms.map(room => (
              <option key={room.id} value={room.id}>{room.name}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label>设备类型</label>
          <div className="device-types-grid">
            {Object.entries(deviceTypes).map(([type, config]) => (
              <div 
                key={type}
                className={`device-type-card ${selectedDeviceType === type ? 'selected' : ''}`}
                onClick={() => setSelectedDeviceType(type as keyof typeof deviceTypes)}
              >
                <div className="device-type-icon" style={{ backgroundColor: config.color }}>
                  {config.icon}
                </div>
                <span className="device-type-name">{config.name}</span>
              </div>
            ))}
          </div>
        </div>
        
        <button 
          className="submit-btn"
          onClick={handleAddDevice}
          disabled={!deviceName.trim() || !selectedDeviceType || !selectedRoomId}
        >
          添加设备
        </button>
      </div>
    </div>
  );

  return (
    <div className="device-manager">
      <div className="manager-container">
        <button className="close-btn" onClick={onClose}>×</button>
        
        {currentView === 'main' && renderMainView()}
        {currentView === 'add-room' && renderAddRoomView()}
        {currentView === 'add-device' && renderAddDeviceView()}
      </div>
    </div>
  );
};

export default DeviceManager;