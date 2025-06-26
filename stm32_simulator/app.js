// 全局变量
let homeData = {
    rooms: [],
    devices: []
};

let websocket = null;
const wsUri = "ws://localhost:8766";

// 设备类型配置
const deviceTypes = {
    light: { name: '智能灯', icon: '💡', color: '#f6e05e' },
    curtain: { name: '窗帘', icon: '🪟', color: '#9f7aea' },
    fan: { name: '风扇', icon: '🌀', color: '#4fd1c7' },
    ac: { name: '空调', icon: '❄️', color: '#63b3ed' },
    socket: { name: '插座', icon: '🔌', color: '#fc8181' }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    loadHomeData();
    renderRooms();
    renderDevicesOverview();
    connectWebSocket();
    initEventListeners();
});

// 初始化事件监听器
function initEventListeners() {
    // 添加房间表单
    document.getElementById('add-room-form').addEventListener('submit', function(e) {
        e.preventDefault();
        addRoom();
    });
    
    // 添加设备表单
    document.getElementById('add-device-form').addEventListener('submit', function(e) {
        e.preventDefault();
        addDevice();
    });
    
    // 设备类型选择
    document.querySelectorAll('.device-type-card').forEach(card => {
        card.addEventListener('click', function() {
            selectDeviceType(this.dataset.type);
        });
    });
    
    // 模态框点击外部关闭
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeModal(this.id);
            }
        });
    });
}

// 数据持久化
function saveHomeData() {
    localStorage.setItem('homeData', JSON.stringify(homeData));
}

function loadHomeData() {
    const saved = localStorage.getItem('homeData');
    if (saved) {
        homeData = JSON.parse(saved);
    }
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 页面切换
function showSection(sectionName) {
    // 更新导航按钮状态
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // 显示对应内容
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionName + '-section').classList.add('active');
    
    // 根据切换的页面更新内容
    if (sectionName === 'devices') {
        renderDevicesOverview();
    }
}

// 房间管理
function renderRooms() {
    const container = document.getElementById('rooms-container');
    container.innerHTML = '';
    
    // 添加现有房间
    homeData.rooms.forEach(room => {
        const roomCard = createRoomCard(room);
        container.appendChild(roomCard);
    });
    
    // 添加"新增房间"卡片
    const addRoomCard = document.createElement('div');
    addRoomCard.className = 'room-card add-room-card';
    addRoomCard.innerHTML = `
        <div class="add-icon">+</div>
        <div>添加新房间</div>
    `;
    addRoomCard.onclick = () => openModal('add-room-modal');
    container.appendChild(addRoomCard);
}

function createRoomCard(room) {
    const roomDevices = homeData.devices.filter(device => device.roomId === room.id);
    
    const card = document.createElement('div');
    card.className = 'room-card';
    card.innerHTML = `
        <div class="room-header">
            <div class="room-name">${room.name}</div>
            <div class="device-count">${roomDevices.length} 个设备</div>
        </div>
        <div class="devices-list">
            ${roomDevices.length === 0 ? 
                '<div class="empty-state"><div class="empty-state-text">暂无设备</div></div>' :
                roomDevices.map(device => createDeviceItem(device)).join('')
            }
        </div>
        <div class="room-actions">
            <button class="btn btn-primary" onclick="openAddDeviceModal('${room.id}')">添加设备</button>
            <button class="btn btn-danger" onclick="deleteRoom('${room.id}')">删除房间</button>
        </div>
    `;
    
    return card;
}

function createDeviceItem(device) {
    const deviceType = deviceTypes[device.type];
    return `
        <div class="device-item">
            <div class="device-info">
                <div class="device-icon ${device.type}">${deviceType.icon}</div>
                <div>
                    <div>${device.name}</div>
                    <div style="font-size: 0.8rem; color: #718096;">${deviceType.name}</div>
                </div>
            </div>
            <div class="device-status ${device.status ? 'on' : 'off'}">
                ${device.status ? '开启' : '关闭'}
                ${device.type === 'ac' && device.temperature ? ` ${device.temperature}°C` : ''}
            </div>
        </div>
    `;
}

function addRoom() {
    const roomName = document.getElementById('room-name').value.trim();
    if (!roomName) return;
    
    const newRoom = {
        id: generateId(),
        name: roomName,
        createdAt: new Date().toISOString()
    };
    
    homeData.rooms.push(newRoom);
    saveHomeData();
    renderRooms();
    closeModal('add-room-modal');
    document.getElementById('add-room-form').reset();
}

function deleteRoom(roomId) {
    if (!confirm('确定要删除这个房间吗？房间内的所有设备也会被删除。')) return;
    
    // 删除房间内的所有设备
    homeData.devices = homeData.devices.filter(device => device.roomId !== roomId);
    // 删除房间
    homeData.rooms = homeData.rooms.filter(room => room.id !== roomId);
    
    saveHomeData();
    renderRooms();
    
    // 通知后端更新
    sendDeviceUpdate();
}

// 设备管理
function openAddDeviceModal(roomId) {
    document.getElementById('target-room-id').value = roomId;
    openModal('add-device-modal');
}

function selectDeviceType(type) {
    // 清除之前的选择
    document.querySelectorAll('.device-type-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    // 选择当前类型
    document.querySelector(`[data-type="${type}"]`).classList.add('selected');
    document.getElementById('selected-device-type').value = type;
}

function addDevice() {
    const deviceName = document.getElementById('device-name').value.trim();
    const deviceType = document.getElementById('selected-device-type').value;
    const roomId = document.getElementById('target-room-id').value;
    
    if (!deviceName || !deviceType || !roomId) {
        alert('请填写完整的设备信息');
        return;
    }
    
    const newDevice = {
        id: generateId(),
        name: deviceName,
        type: deviceType,
        roomId: roomId,
        status: false,
        createdAt: new Date().toISOString()
    };
    
    // 如果是空调，添加温度属性
    if (deviceType === 'ac') {
        newDevice.temperature = 26;
    }
    
    homeData.devices.push(newDevice);
    saveHomeData();
    renderRooms();
    renderDevicesOverview();
    closeModal('add-device-modal');
    document.getElementById('add-device-form').reset();
    
    // 通知后端更新
    sendDeviceUpdate();
}

function deleteDevice(deviceId) {
    if (!confirm('确定要删除这个设备吗？')) return;
    
    homeData.devices = homeData.devices.filter(device => device.id !== deviceId);
    saveHomeData();
    renderRooms();
    renderDevicesOverview();
    
    // 通知后端更新
    sendDeviceUpdate();
}

// 设备总览
function renderDevicesOverview() {
    const container = document.getElementById('devices-overview');
    
    if (homeData.devices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📱</div>
                <div class="empty-state-text">暂无设备</div>
                <div class="empty-state-subtext">请先添加房间和设备</div>
            </div>
        `;
        return;
    }
    
    // 按房间分组显示设备
    const devicesByRoom = {};
    homeData.devices.forEach(device => {
        const room = homeData.rooms.find(r => r.id === device.roomId);
        const roomName = room ? room.name : '未知房间';
        if (!devicesByRoom[roomName]) {
            devicesByRoom[roomName] = [];
        }
        devicesByRoom[roomName].push(device);
    });
    
    let html = '';
    Object.keys(devicesByRoom).forEach(roomName => {
        html += `
            <div class="room-section" style="margin-bottom: 30px;">
                <h3 style="color: #4a5568; margin-bottom: 15px; font-size: 1.2rem;">${roomName}</h3>
                <div class="devices-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 15px;">
                    ${devicesByRoom[roomName].map(device => createDeviceOverviewCard(device)).join('')}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function createDeviceOverviewCard(device) {
    const deviceType = deviceTypes[device.type];
    return `
        <div class="device-overview-card" style="
            background: white;
            border-radius: 12px;
            padding: 20px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            transition: all 0.3s ease;
            border: 2px solid transparent;
        ">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 15px;">
                <div class="device-icon ${device.type}" style="
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                    color: white;
                    background: ${deviceType.color};
                ">${deviceType.icon}</div>
                <div>
                    <div style="font-weight: bold; color: #2d3748;">${device.name}</div>
                    <div style="font-size: 0.9rem; color: #718096;">${deviceType.name}</div>
                </div>
            </div>
            
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <span style="color: #4a5568;">状态:</span>
                <div class="device-status ${device.status ? 'on' : 'off'}">
                    ${device.status ? '开启' : '关闭'}
                </div>
            </div>
            
            ${device.type === 'ac' ? `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <span style="color: #4a5568;">温度:</span>
                    <span style="font-weight: bold; color: #63b3ed;">${device.temperature || 26}°C</span>
                </div>
            ` : ''}
            
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-primary" style="flex: 1; font-size: 0.8rem;" 
                        onclick="toggleDevice('${device.id}')">
                    ${device.status ? '关闭' : '开启'}
                </button>
                <button class="btn btn-danger" style="font-size: 0.8rem;" 
                        onclick="deleteDevice('${device.id}')">
                    删除
                </button>
            </div>
        </div>
    `;
}

// 设备控制
function toggleDevice(deviceId) {
    const device = homeData.devices.find(d => d.id === deviceId);
    if (!device) return;
    
    device.status = !device.status;
    saveHomeData();
    renderRooms();
    renderDevicesOverview();
    
    // 发送MQTT命令
    sendDeviceCommand(device, 'TOGGLE');
}

function setTemperature(deviceId, temperature) {
    const device = homeData.devices.find(d => d.id === deviceId);
    if (!device || device.type !== 'ac') return;
    
    device.temperature = temperature;
    saveHomeData();
    renderRooms();
    renderDevicesOverview();
    
    // 发送MQTT命令
    sendDeviceCommand(device, `SET_TEMP:${temperature}`);
}

// WebSocket 连接
function connectWebSocket() {
    const connectionStatusEl = document.getElementById('connection-status');
    
    try {
        websocket = new WebSocket(wsUri);
        
        websocket.onopen = function(evt) {
            console.log("WebSocket连接成功:", evt);
            connectionStatusEl.textContent = '已连接';
            connectionStatusEl.className = 'connection-status connected';
            
            // 连接成功后发送当前设备配置
            sendDeviceUpdate();
        };
        
        websocket.onclose = function(evt) {
            console.log("WebSocket连接断开:", evt);
            connectionStatusEl.textContent = '未连接';
            connectionStatusEl.className = 'connection-status disconnected';
            
            // 尝试重连
            setTimeout(connectWebSocket, 3000);
        };
        
        websocket.onmessage = function(evt) {
            try {
                console.log("收到消息:", evt.data);
                const data = JSON.parse(evt.data);
                updateDeviceStatus(data);
            } catch (e) {
                console.error("解析消息失败:", e);
            }
        };
        
        websocket.onerror = function(evt) {
            console.error("WebSocket错误:", evt);
        };
        
    } catch (error) {
        console.error("WebSocket连接失败:", error);
        connectionStatusEl.textContent = '连接失败';
        connectionStatusEl.className = 'connection-status disconnected';
    }
}

// 发送设备更新到后端
function sendDeviceUpdate() {
    if (!websocket || websocket.readyState !== WebSocket.OPEN) return;
    
    const message = {
        type: 'device_update',
        rooms: homeData.rooms,
        devices: homeData.devices
    };
    
    websocket.send(JSON.stringify(message));
}

// 发送设备命令
function sendDeviceCommand(device, command) {
    if (!websocket || websocket.readyState !== WebSocket.OPEN) return;
    
    const message = {
        type: 'device_command',
        deviceId: device.id,
        command: command
    };
    
    websocket.send(JSON.stringify(message));
}

// 更新设备状态
function updateDeviceStatus(data) {
    if ((data.type === 'status_update' || data.type === 'device_status_update') && (data.devices || data.data)) {
        // 更新本地设备状态
        const devices = data.devices || (data.data && data.data.devices) || [];
        devices.forEach(updatedDevice => {
            const localDevice = homeData.devices.find(d => d.id === updatedDevice.id);
            if (localDevice) {
                localDevice.status = updatedDevice.status;
                if (updatedDevice.temperature !== undefined) {
                    localDevice.temperature = updatedDevice.temperature;
                }
            }
        });
        
        saveHomeData();
        renderRooms();
        renderDevicesOverview();
    }
}

// 模态框管理
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    
    // 清除表单数据
    if (modalId === 'add-device-modal') {
        document.querySelectorAll('.device-type-card').forEach(card => {
            card.classList.remove('selected');
        });
        document.getElementById('selected-device-type').value = '';
    }
}

// 键盘事件
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        // 关闭所有打开的模态框
        document.querySelectorAll('.modal').forEach(modal => {
            if (modal.style.display === 'block') {
                closeModal(modal.id);
            }
        });
    }
});