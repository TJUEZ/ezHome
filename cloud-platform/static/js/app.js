/**
 * 智能家居中控云平台前端应用
 * 实现设备管理、状态监控和MQTT通信功能
 */

class SmartHomeDashboard {
    constructor() {
        this.devices = [];
        this.rooms = new Set();
        this.currentRoom = 'all';
        this.mqttConnected = false;
        this.websocket = null;
        this.messageCount = 0;
        this.systemStatus = {};
        this.socket = null;
        this.userPreferences = {};
        this.currentInputType = 'text';
        this.isRecording = false;
        this.recordedAudio = null;
        this.refreshInterval = null;
        this.sessionId = null;
        
        this.init();
    }

    async init() {
        // 初始化Lucide图标
        lucide.createIcons();
        
        // 绑定事件监听器
        this.bindEventListeners();
        
        // 加载初始数据
        await this.loadDevices();
        await this.loadSystemStatus();
        
        // 建立WebSocket连接（如果可用）
        this.connectWebSocket();
        
        // 加载用户偏好设置
        await this.loadUserPreferences();
        
        // 定期刷新数据
        this.refreshInterval = setInterval(() => {
            this.loadDevices();
            this.loadSystemStatus();
        }, 5000);
    }

    bindEventListeners() {
        // 刷新按钮
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.loadDevices();
            this.loadSystemStatus();
        });

        // 添加设备按钮
        document.getElementById('addDeviceBtn').addEventListener('click', () => {
            this.showAddDeviceModal();
        });

        // MQTT测试按钮
        document.getElementById('mqttTestBtn').addEventListener('click', () => {
            this.showMqttTestModal();
        });

        // 多模态输入按钮
        document.getElementById('multimodalBtn').addEventListener('click', () => {
            this.showMultimodalModal();
        });

        // 模态框事件
        document.getElementById('cancelAddDevice').addEventListener('click', () => {
            this.hideAddDeviceModal();
        });

        document.getElementById('confirmAddDevice').addEventListener('click', () => {
            this.addDevice();
        });

        // 点击模态框背景关闭
        document.getElementById('addDeviceModal').addEventListener('click', (e) => {
            if (e.target.id === 'addDeviceModal') {
                this.hideAddDeviceModal();
            }
        });

        // MQTT测试模态框事件
        document.getElementById('closeMqttTest').addEventListener('click', () => {
            this.hideMqttTestModal();
        });
        document.getElementById('cancelMqttTest').addEventListener('click', () => {
            this.hideMqttTestModal();
        });
        document.getElementById('startMqttTest').addEventListener('click', () => {
            this.startMqttTest();
        });
        document.getElementById('mqttTestModal').addEventListener('click', (e) => {
            if (e.target.id === 'mqttTestModal') {
                this.hideMqttTestModal();
            }
        });

        // 多模态输入模态框事件
        document.getElementById('closeMultimodal').addEventListener('click', () => {
            this.hideMultimodalModal();
        });
        document.getElementById('cancelMultimodal').addEventListener('click', () => {
            this.hideMultimodalModal();
        });
        document.getElementById('processMultimodal').addEventListener('click', () => {
            this.processCurrentMultimodalInput();
        });
        document.getElementById('multimodalModal').addEventListener('click', (e) => {
            if (e.target.id === 'multimodalModal') {
                this.hideMultimodalModal();
            }
        });

        // 多模态输入类型切换
        document.getElementById('textInputBtn').addEventListener('click', () => {
            this.switchMultimodalInputType('text');
        });
        document.getElementById('voiceInputBtn').addEventListener('click', () => {
            this.switchMultimodalInputType('voice');
        });
        document.getElementById('imageInputBtn').addEventListener('click', () => {
            this.switchMultimodalInputType('image');
        });

        // 录音按钮
        document.getElementById('recordBtn').addEventListener('click', () => {
            this.toggleRecording();
        });
    }

    async loadDevices() {
        try {
            const response = await fetch('/api/devices');
            if (response.ok) {
                const data = await response.json();
                this.devices = Array.isArray(data) ? data : Object.values(data);
                this.updateDeviceDisplay();
                this.updateRoomTabs();
                this.updateDeviceCount();
            } else {
                console.error('Failed to load devices:', response.statusText);
            }
        } catch (error) {
            console.error('Error loading devices:', error);
        }
    }

    async loadSystemStatus() {
        try {
            const response = await fetch('/api/status');
            if (response.ok) {
                const status = await response.json();
                this.updateSystemStatus(status);
            }
        } catch (error) {
            console.error('Error loading system status:', error);
        }
    }

    updateSystemStatus(status) {
        // 更新系统状态
        const systemStatusEl = document.getElementById('systemStatus');
        systemStatusEl.textContent = status.system === 'online' ? '在线' : '离线';
        systemStatusEl.className = status.system === 'online' ? 'text-2xl font-bold text-green-600' : 'text-2xl font-bold text-red-600';

        // 更新MQTT状态
        const mqttService = status.services?.mqtt;
        if (mqttService) {
            this.updateMQTTStatus(mqttService.status === 'connected', mqttService.message_count || 0);
        }
    }

    updateMQTTStatus(connected, messageCount) {
        this.mqttConnected = connected;
        this.messageCount = messageCount;

        const indicator = document.getElementById('mqttIndicator');
        const text = document.getElementById('mqttText');
        const countEl = document.getElementById('messageCount');

        if (connected) {
            indicator.className = 'status-indicator status-online';
            text.textContent = 'MQTT 已连接';
        } else {
            indicator.className = 'status-indicator status-offline';
            text.textContent = 'MQTT 未连接';
        }

        countEl.textContent = messageCount;
    }

    updateDeviceCount() {
        document.getElementById('deviceCount').textContent = this.devices.length;
    }

    updateRoomTabs() {
        this.rooms.clear();
        this.devices.forEach(device => {
            if (device.room || device.roomId) {
                this.rooms.add(device.room || device.roomId);
            }
        });

        const tabsContainer = document.getElementById('roomTabs');
        tabsContainer.innerHTML = `
            <button class="room-tab ${this.currentRoom === 'all' ? 'active' : ''} px-4 py-2 text-sm font-medium rounded-lg" data-room="all">
                全部设备
            </button>
        `;

        this.rooms.forEach(room => {
            const button = document.createElement('button');
            button.className = `room-tab ${this.currentRoom === room ? 'active' : ''} px-4 py-2 text-sm font-medium rounded-lg`;
            button.dataset.room = room;
            button.textContent = room;
            tabsContainer.appendChild(button);
        });

        // 绑定房间标签点击事件
        tabsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('room-tab')) {
                this.switchRoom(e.target.dataset.room);
            }
        });
    }

    switchRoom(room) {
        this.currentRoom = room;
        this.updateDeviceDisplay();
        
        // 更新标签样式
        document.querySelectorAll('.room-tab').forEach(tab => {
            if (tab.dataset.room === room) {
                tab.className = 'room-tab active px-4 py-2 text-sm font-medium rounded-lg bg-blue-100 text-blue-700';
            } else {
                tab.className = 'room-tab px-4 py-2 text-sm font-medium rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100';
            }
        });
    }

    updateDeviceDisplay() {
        const grid = document.getElementById('deviceGrid');
        const filteredDevices = this.currentRoom === 'all' 
            ? this.devices 
            : this.devices.filter(device => (device.room || device.roomId) === this.currentRoom);

        if (filteredDevices.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <i data-lucide="home" class="w-16 h-16 text-gray-300 mx-auto mb-4"></i>
                    <p class="text-gray-500 text-lg">暂无设备</p>
                    <p class="text-gray-400 text-sm">点击"添加设备"按钮开始添加设备</p>
                </div>
            `;
        } else {
            grid.innerHTML = filteredDevices.map(device => this.createDeviceCard(device)).join('');
        }

        // 重新初始化图标
        lucide.createIcons();

        // 绑定设备控制事件
        this.bindDeviceControls();
    }

    createDeviceCard(device) {
        const deviceType = device.type || 'unknown';
        const deviceName = device.name || device.id;
        const isOnline = device.online !== false;
        const isPowered = device.status === true || device.power === true;
        const room = device.room || device.roomId || '未知房间';

        // 根据设备类型选择图标
        const iconMap = {
            'light': 'lightbulb',
            'air_conditioner': 'snowflake',
            'ac': 'snowflake',
            'fan': 'wind',
            'tv': 'tv',
            'sensor': 'activity',
            'socket': 'zap',
            'outlet': 'zap'
        };
        const icon = iconMap[deviceType] || 'home';

        // 设备属性显示
        let propertiesHtml = '';
        if (device.properties) {
            if (device.properties.temperature !== undefined) {
                propertiesHtml += `<p class="text-sm text-gray-600">温度: ${device.properties.temperature}°C</p>`;
            }
            if (device.properties.brightness !== undefined) {
                propertiesHtml += `<p class="text-sm text-gray-600">亮度: ${device.properties.brightness}%</p>`;
            }
        }

        return `
            <div class="device-card bg-white rounded-lg shadow-md p-6 border-l-4 ${isPowered ? 'border-green-500' : 'border-gray-300'}">
                <div class="flex items-start justify-between mb-4">
                    <div class="flex items-center space-x-3">
                        <div class="p-2 rounded-lg ${isPowered ? 'bg-green-100' : 'bg-gray-100'}">
                            <i data-lucide="${icon}" class="w-6 h-6 ${isPowered ? 'text-green-600' : 'text-gray-400'}"></i>
                        </div>
                        <div>
                            <h3 class="font-semibold text-gray-900">${deviceName}</h3>
                            <p class="text-sm text-gray-600">${room}</p>
                        </div>
                    </div>
                    <div class="flex items-center space-x-2">
                        <span class="status-indicator ${isOnline ? 'status-online' : 'status-offline'}"></span>
                        <span class="text-xs ${isOnline ? 'text-green-600' : 'text-red-600'}">
                            ${isOnline ? '在线' : '离线'}
                        </span>
                    </div>
                </div>
                
                <div class="mb-4">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-sm font-medium text-gray-700">状态</span>
                        <span class="text-sm ${isPowered ? 'text-green-600' : 'text-gray-500'}">
                            ${isPowered ? '开启' : '关闭'}
                        </span>
                    </div>
                    ${propertiesHtml}
                </div>
                
                <div class="flex space-x-2">
                    <button class="device-control flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                        isPowered 
                            ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }" 
                            data-device-id="${device.id}" 
                            data-action="${isPowered ? 'OFF' : 'ON'}" 
                            ${!isOnline ? 'disabled' : ''}>
                        <i data-lucide="${isPowered ? 'power-off' : 'power'}" class="w-4 h-4 mr-1"></i>
                        ${isPowered ? '关闭' : '开启'}
                    </button>
                    ${deviceType === 'light' ? `
                        <button class="device-control px-3 py-2 text-sm font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg transition-colors" 
                                data-device-id="${device.id}" 
                                data-action="TOGGLE" 
                                ${!isOnline ? 'disabled' : ''}>
                            <i data-lucide="toggle-left" class="w-4 h-4"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    bindDeviceControls() {
        document.querySelectorAll('.device-control').forEach(button => {
            button.addEventListener('click', async (e) => {
                const deviceId = e.currentTarget.dataset.deviceId;
                const action = e.currentTarget.dataset.action;
                await this.controlDevice(deviceId, action);
            });
        });
    }

    async controlDevice(deviceId, action) {
        try {
            const response = await fetch('/api/control', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    deviceId: deviceId,
                    action: action
                })
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Device control result:', result);
                
                // 延迟刷新设备状态
                setTimeout(() => {
                    this.loadDevices();
                }, 500);
            } else {
                console.error('Device control failed:', response.statusText);
                alert('设备控制失败，请检查设备连接状态');
            }
        } catch (error) {
            console.error('Error controlling device:', error);
            alert('设备控制出错，请稍后重试');
        }
    }

    showAddDeviceModal() {
        document.getElementById('addDeviceModal').classList.remove('hidden');
    }

    hideAddDeviceModal() {
        document.getElementById('addDeviceModal').classList.add('hidden');
        // 清空表单
        document.getElementById('addDeviceForm').reset();
    }

    async addDevice() {
        const name = document.getElementById('deviceName').value.trim();
        const type = document.getElementById('deviceType').value;
        const room = document.getElementById('deviceRoom').value.trim();

        if (!name || !room) {
            alert('请填写设备名称和房间');
            return;
        }

        try {
            const deviceData = {
                name: name,
                type: type,
                room: room,
                roomId: room.toLowerCase().replace(/\s+/g, '_')
            };

            const response = await fetch('/api/devices', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(deviceData)
            });

            if (response.ok) {
                this.hideAddDeviceModal();
                await this.loadDevices();
                alert('设备添加成功');
            } else {
                const error = await response.json();
                alert(`添加设备失败: ${error.error || '未知错误'}`);
            }
        } catch (error) {
            console.error('Error adding device:', error);
            alert('添加设备出错，请稍后重试');
        }
    }

    connectWebSocket() {
        // 使用Socket.IO建立WebSocket连接
        try {
            // 加载Socket.IO客户端库
            if (typeof io === 'undefined') {
                const script = document.createElement('script');
                script.src = 'https://cdn.socket.io/4.7.2/socket.io.min.js';
                script.onload = () => {
                    this.initSocketIO();
                };
                document.head.appendChild(script);
            } else {
                this.initSocketIO();
            }
        } catch (error) {
            console.error('Failed to load Socket.IO:', error);
        }
    }

    initSocketIO() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Socket.IO connected');
            this.updateMQTTStatus(true, this.messageCount);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Socket.IO disconnected');
            this.updateMQTTStatus(false, this.messageCount);
        });
        
        this.socket.on('device_update', (data) => {
            console.log('Device update received:', data);
            this.handleDeviceUpdate(data);
        });
        
        this.socket.on('system_status', (data) => {
            console.log('System status update:', data);
            this.handleSystemStatusUpdate(data);
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('Socket.IO connection error:', error);
        });
    }

    handleDeviceUpdate(data) {
        if (data.type === 'device_status_update') {
            // 更新特定设备的状态
            const deviceId = data.device_id;
            const deviceData = data.data;
            
            // 在设备列表中找到并更新设备
            const deviceIndex = this.devices.findIndex(d => d.id === deviceId);
            if (deviceIndex !== -1) {
                this.devices[deviceIndex] = { ...this.devices[deviceIndex], ...deviceData };
                this.updateDeviceDisplay();
            }
        }
    }

    handleSystemStatusUpdate(data) {
        if (data.type === 'system_status_update') {
            this.updateSystemStatus(data.data);
        }
    }

    // 多模态输入处理
    async processMultimodalInput(type, content) {
        try {
            const response = await fetch('/api/multimodal/process', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: type,
                    content: content,
                    session_id: this.sessionId || null
                })
            });

            if (response.ok) {
                const result = await response.json();
                this.sessionId = result.session_id;
                return result;
            } else {
                console.error('Multimodal processing failed:', response.statusText);
                return null;
            }
        } catch (error) {
            console.error('Error processing multimodal input:', error);
            return null;
        }
    }

    // MQTT通信测试
    async testMQTTCommunication(testType = 'latency', iterations = 10) {
        try {
            const response = await fetch('/api/mqtt/test', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: testType,
                    iterations: iterations
                })
            });

            if (response.ok) {
                const result = await response.json();
                console.log(`MQTT ${testType} test result:`, result);
                return result;
            } else {
                console.error('MQTT test failed:', response.statusText);
                return null;
            }
        } catch (error) {
            console.error('Error testing MQTT:', error);
            return null;
        }
    }

    // 用户偏好设置
    async loadUserPreferences(userId = 'default') {
        try {
            const response = await fetch(`/api/preferences?user_id=${userId}`);
            if (response.ok) {
                const preferences = await response.json();
                this.applyUserPreferences(preferences);
                return preferences;
            }
        } catch (error) {
            console.error('Error loading user preferences:', error);
        }
        return null;
    }

    async saveUserPreferences(preferences, userId = 'default') {
        try {
            const response = await fetch('/api/preferences', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    user_id: userId,
                    ...preferences
                })
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Preferences saved:', result);
                return result;
            }
        } catch (error) {
            console.error('Error saving user preferences:', error);
        }
        return null;
    }

    applyUserPreferences(preferences) {
        // 应用主题
        if (preferences.theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }

        // 应用自动刷新设置
        if (preferences.auto_refresh && preferences.refresh_interval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = setInterval(() => {
                this.loadDevices();
                this.loadSystemStatus();
            }, preferences.refresh_interval);
        }

        // 应用其他偏好设置
        this.userPreferences = preferences;
    }

    // MQTT测试模态框方法
    showMqttTestModal() {
        document.getElementById('mqttTestModal').classList.remove('hidden');
        document.getElementById('testResults').classList.add('hidden');
    }

    hideMqttTestModal() {
        document.getElementById('mqttTestModal').classList.add('hidden');
    }

    async startMqttTest() {
        const testType = document.getElementById('testType').value;
        const iterations = parseInt(document.getElementById('testIterations').value);
        
        const startBtn = document.getElementById('startMqttTest');
        startBtn.disabled = true;
        startBtn.textContent = '测试中...';
        
        try {
            const result = await this.testMQTTCommunication(testType, iterations);
            
            if (result && result.success) {
                this.displayMqttTestResults(result.result, testType);
            } else {
                this.displayMqttTestResults({ error: '测试失败' }, testType);
            }
        } catch (error) {
            this.displayMqttTestResults({ error: error.message }, testType);
        } finally {
            startBtn.disabled = false;
            startBtn.textContent = '开始测试';
        }
    }

    displayMqttTestResults(result, testType) {
        const resultsDiv = document.getElementById('testResults');
        const contentDiv = document.getElementById('testResultsContent');
        
        let html = '';
        
        if (result.error) {
            html = `<p class="text-red-600">错误: ${result.error}</p>`;
        } else {
            switch (testType) {
                case 'latency':
                    html = `
                        <p><strong>平均延迟:</strong> ${result.average_latency_ms?.toFixed(2) || 'N/A'} ms</p>
                        <p><strong>最小延迟:</strong> ${result.min_latency_ms?.toFixed(2) || 'N/A'} ms</p>
                        <p><strong>最大延迟:</strong> ${result.max_latency_ms?.toFixed(2) || 'N/A'} ms</p>
                        <p><strong>成功测试:</strong> ${result.successful_tests || 0}/${result.total_tests || 0}</p>
                    `;
                    break;
                case 'throughput':
                    html = `
                        <p><strong>测试时长:</strong> ${result.duration_seconds?.toFixed(2) || 'N/A'} 秒</p>
                        <p><strong>消息/秒:</strong> ${result.messages_per_second?.toFixed(2) || 'N/A'}</p>
                        <p><strong>字节/秒:</strong> ${result.bytes_per_second?.toFixed(2) || 'N/A'}</p>
                        <p><strong>成功消息:</strong> ${result.successful_messages || 0}/${result.total_messages || 0}</p>
                    `;
                    break;
                case 'reliability':
                    html = `
                        <p><strong>可靠性:</strong> ${result.reliability_percentage?.toFixed(2) || 'N/A'}%</p>
                        <p><strong>成功发布:</strong> ${result.successful_publishes || 0}</p>
                        <p><strong>失败发布:</strong> ${result.failed_publishes || 0}</p>
                        <p><strong>MQTT状态:</strong> ${result.mqtt_status || 'unknown'}</p>
                    `;
                    break;
            }
        }
        
        contentDiv.innerHTML = html;
        resultsDiv.classList.remove('hidden');
    }

    // 多模态输入模态框方法
    showMultimodalModal() {
        document.getElementById('multimodalModal').classList.remove('hidden');
        document.getElementById('multimodalResults').classList.add('hidden');
        this.switchMultimodalInputType('text'); // 默认显示文本输入
    }

    hideMultimodalModal() {
        document.getElementById('multimodalModal').classList.add('hidden');
        this.stopRecording(); // 停止录音（如果正在录音）
    }

    switchMultimodalInputType(type) {
        // 隐藏所有输入区域
        document.getElementById('textInputArea').classList.add('hidden');
        document.getElementById('voiceInputArea').classList.add('hidden');
        document.getElementById('imageInputArea').classList.add('hidden');
        
        // 重置按钮样式
        const buttons = ['textInputBtn', 'voiceInputBtn', 'imageInputBtn'];
        buttons.forEach(btnId => {
            const btn = document.getElementById(btnId);
            btn.className = btn.className.replace(/bg-\w+-200/, 'bg-gray-100').replace(/text-\w+-700/, 'text-gray-700');
        });
        
        // 显示选中的输入区域并高亮按钮
        switch (type) {
            case 'text':
                document.getElementById('textInputArea').classList.remove('hidden');
                document.getElementById('textInputBtn').className = 'flex-1 px-3 py-2 bg-blue-200 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors';
                break;
            case 'voice':
                document.getElementById('voiceInputArea').classList.remove('hidden');
                document.getElementById('voiceInputBtn').className = 'flex-1 px-3 py-2 bg-green-200 text-green-700 rounded-lg hover:bg-green-200 transition-colors';
                break;
            case 'image':
                document.getElementById('imageInputArea').classList.remove('hidden');
                document.getElementById('imageInputBtn').className = 'flex-1 px-3 py-2 bg-purple-200 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors';
                break;
        }
        
        this.currentInputType = type;
    }

    async processCurrentMultimodalInput() {
        const processBtn = document.getElementById('processMultimodal');
        processBtn.disabled = true;
        processBtn.textContent = '处理中...';
        
        try {
            let content = '';
            
            switch (this.currentInputType) {
                case 'text':
                    content = document.getElementById('textCommand').value.trim();
                    if (!content) {
                        alert('请输入文本指令');
                        return;
                    }
                    break;
                case 'voice':
                    content = this.recordedAudio || '';
                    if (!content) {
                        alert('请先录制语音');
                        return;
                    }
                    break;
                case 'image':
                    const fileInput = document.getElementById('imageFile');
                    if (!fileInput.files[0]) {
                        alert('请选择图像文件');
                        return;
                    }
                    content = await this.fileToBase64(fileInput.files[0]);
                    break;
            }
            
            const result = await this.processMultimodalInput(this.currentInputType, content);
            
            if (result && result.success) {
                this.displayMultimodalResults(result.result);
            } else {
                this.displayMultimodalResults({ error: '处理失败' });
            }
        } catch (error) {
            this.displayMultimodalResults({ error: error.message });
        } finally {
            processBtn.disabled = false;
            processBtn.textContent = '处理';
        }
    }

    displayMultimodalResults(result) {
        const resultsDiv = document.getElementById('multimodalResults');
        const contentDiv = document.getElementById('multimodalResultsContent');
        
        let html = '';
        
        if (result.error) {
            html = `<p class="text-red-600">错误: ${result.error}</p>`;
        } else {
            html = `
                <p><strong>动作:</strong> ${result.action || 'unknown'}</p>
                <p><strong>置信度:</strong> ${(result.confidence * 100)?.toFixed(1) || 'N/A'}%</p>
                <p><strong>响应:</strong> ${result.response || 'N/A'}</p>
            `;
            
            if (result.recognized_text) {
                html += `<p><strong>识别文本:</strong> ${result.recognized_text}</p>`;
            }
            
            if (result.detected_objects) {
                html += `<p><strong>检测对象:</strong> ${result.detected_objects.join(', ')}</p>`;
            }
        }
        
        contentDiv.innerHTML = html;
        resultsDiv.classList.remove('hidden');
    }

    // 录音相关方法
    toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            this.startRecording();
        }
    }

    startRecording() {
        // 简化的录音实现（实际应用中需要使用Web Audio API）
        this.isRecording = true;
        const recordBtn = document.getElementById('recordBtn');
        recordBtn.className = 'w-16 h-16 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors';
        recordBtn.querySelector('p').textContent = '录音中...';
        
        // 模拟录音过程
        setTimeout(() => {
            this.stopRecording();
            this.recordedAudio = 'simulated_audio_data'; // 模拟录音数据
        }, 3000);
    }

    stopRecording() {
        this.isRecording = false;
        const recordBtn = document.getElementById('recordBtn');
        recordBtn.className = 'w-16 h-16 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors';
        recordBtn.querySelector('p').textContent = this.recordedAudio ? '录音完成' : '点击开始录音';
    }

    // 文件转Base64
    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = error => reject(error);
        });
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new SmartHomeDashboard();
});