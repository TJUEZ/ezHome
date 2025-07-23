#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Smart Home MQTT Cloud Platform
智能家居MQTT云平台 - 专注于STM32硬件与手环设备的通信中介

Core Features:
- MQTT Broker Communication
- STM32 Hardware Integration
- Wearable Device Connection
- Real-time Message Routing
- Connection Status Monitoring
"""

import os
import sys
import json
import logging
import time
from datetime import datetime
from threading import Thread, Lock
from queue import Queue, Empty

from flask import Flask, jsonify, request, render_template_string
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import paho.mqtt.client as mqtt
import psutil

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('mqtt_platform.log')
    ]
)
logger = logging.getLogger(__name__)

# Flask App Configuration
app = Flask(__name__)
app.config['SECRET_KEY'] = 'smart_home_mqtt_secret_2024'
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Global State Management
class MQTTPlatformState:
    def __init__(self):
        self.lock = Lock()
        self.mqtt_client = None
        self.mqtt_connected = False
        self.stm32_connected = False
        self.wearable_connected = False
        
        # Message queues
        self.message_queue = Queue(maxsize=1000)
        self.connection_logs = Queue(maxsize=500)
        
        # Device status tracking
        self.stm32_last_seen = None
        self.wearable_last_seen = None
        self.message_count = 0
        
        # MQTT Configuration
        self.mqtt_config = {
            'broker': 'localhost',
            'port': 1883,
            'keepalive': 60,
            'topics': {
                'stm32_status': 'smart_home/stm32/status',
                'stm32_control': 'smart_home/stm32/control',
                'wearable_status': 'smart_home/wearable/status',
                'wearable_control': 'smart_home/wearable/control',
                'system_status': 'smart_home/system/status'
            }
        }
    
    def add_log(self, source, target, message, log_type="info"):
        """添加连接日志"""
        with self.lock:
            timestamp = datetime.now().isoformat()
            log_entry = {
                "timestamp": timestamp,
                "source": source,
                "target": target,
                "message": message,
                "type": log_type
            }
            
            if self.connection_logs.full():
                try:
                    self.connection_logs.get_nowait()
                except Empty:
                    pass
            
            self.connection_logs.put(log_entry)
            
            # Emit to WebSocket clients
            socketio.emit('connection_log', log_entry)
            logger.info(f"[{source} -> {target}] {message}")
    
    def get_logs(self, limit=50):
        """获取连接日志"""
        logs = []
        temp_queue = Queue()
        
        while not self.connection_logs.empty() and len(logs) < limit:
            try:
                log = self.connection_logs.get_nowait()
                logs.append(log)
                temp_queue.put(log)
            except Empty:
                break
        
        # Put logs back
        while not temp_queue.empty():
            self.connection_logs.put(temp_queue.get())
        
        return list(reversed(logs))  # Most recent first
    
    def update_device_status(self, device_type, status):
        """更新设备状态"""
        with self.lock:
            current_time = datetime.now()
            
            if device_type == 'stm32':
                self.stm32_connected = status
                if status:
                    self.stm32_last_seen = current_time
                    self.add_log('STM32', 'Platform', 'STM32设备已连接', 'success')
                else:
                    self.add_log('STM32', 'Platform', 'STM32设备断开连接', 'warning')
            
            elif device_type == 'wearable':
                self.wearable_connected = status
                if status:
                    self.wearable_last_seen = current_time
                    self.add_log('Wearable', 'Platform', '可穿戴设备已连接', 'success')
                else:
                    self.add_log('Wearable', 'Platform', '可穿戴设备断开连接', 'warning')
            
            # Emit status update
            socketio.emit('device_status_update', {
                'device_type': device_type,
                'connected': status,
                'last_seen': current_time.isoformat() if status else None
            })

# Initialize global state
platform_state = MQTTPlatformState()

# MQTT Event Handlers
def on_mqtt_connect(client, userdata, flags, rc):
    """MQTT连接回调"""
    if rc == 0:
        platform_state.mqtt_connected = True
        platform_state.add_log('MQTT', 'Platform', 'MQTT代理连接成功', 'success')
        
        # Subscribe to all topics
        for topic_name, topic in platform_state.mqtt_config['topics'].items():
            client.subscribe(topic)
            logger.info(f"Subscribed to topic: {topic}")
        
        socketio.emit('mqtt_status', {'connected': True})
    else:
        platform_state.mqtt_connected = False
        platform_state.add_log('MQTT', 'Platform', f'MQTT连接失败，错误代码: {rc}', 'error')
        socketio.emit('mqtt_status', {'connected': False})

def on_mqtt_disconnect(client, userdata, rc):
    """MQTT断开连接回调"""
    platform_state.mqtt_connected = False
    platform_state.add_log('MQTT', 'Platform', 'MQTT代理连接断开', 'warning')
    socketio.emit('mqtt_status', {'connected': False})

def on_mqtt_message(client, userdata, msg):
    """MQTT消息接收回调"""
    try:
        topic = msg.topic
        payload = msg.payload.decode('utf-8')
        
        platform_state.message_count += 1
        
        # Parse message
        try:
            message_data = json.loads(payload)
        except json.JSONDecodeError:
            message_data = {'raw_message': payload}
        
        # Route message based on topic
        if 'stm32' in topic:
            if 'status' in topic:
                platform_state.update_device_status('stm32', True)
                platform_state.add_log('STM32', 'Platform', f'收到状态消息: {payload}', 'info')
            else:
                platform_state.add_log('STM32', 'Platform', f'收到控制消息: {payload}', 'info')
        
        elif 'wearable' in topic:
            if 'status' in topic:
                platform_state.update_device_status('wearable', True)
                platform_state.add_log('Wearable', 'Platform', f'收到状态消息: {payload}', 'info')
            else:
                platform_state.add_log('Wearable', 'Platform', f'收到控制消息: {payload}', 'info')
        
        # Emit to WebSocket clients
        socketio.emit('mqtt_message', {
            'topic': topic,
            'payload': message_data,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error processing MQTT message: {e}")
        platform_state.add_log('MQTT', 'Platform', f'消息处理错误: {str(e)}', 'error')

# Initialize MQTT Client
def init_mqtt_client():
    """初始化MQTT客户端"""
    try:
        client = mqtt.Client()
        client.on_connect = on_mqtt_connect
        client.on_disconnect = on_mqtt_disconnect
        client.on_message = on_mqtt_message
        
        # Connect to broker
        client.connect(
            platform_state.mqtt_config['broker'],
            platform_state.mqtt_config['port'],
            platform_state.mqtt_config['keepalive']
        )
        
        # Start loop in background
        client.loop_start()
        
        platform_state.mqtt_client = client
        logger.info("MQTT client initialized successfully")
        
    except Exception as e:
        logger.error(f"Failed to initialize MQTT client: {e}")
        platform_state.add_log('MQTT', 'Platform', f'MQTT客户端初始化失败: {str(e)}', 'error')

# Flask Routes
@app.route('/')
def index():
    """主页面"""
    html_template = """
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>智能家居MQTT云平台</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.socket.io/4.7.2/socket.io.min.js"></script>
    <style>
        .status-online { background-color: #10b981; }
        .status-offline { background-color: #ef4444; }
        .status-indicator {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            display: inline-block;
            margin-right: 8px;
            animation: pulse 2s infinite;
        }
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
        }
    </style>
</head>
<body class="bg-gray-100">
    <div class="container mx-auto px-4 py-8">
        <h1 class="text-3xl font-bold text-center mb-8 text-gray-800">智能家居MQTT云平台</h1>
        
        <!-- 连接状态面板 -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="bg-white rounded-lg shadow p-6">
                <h3 class="text-lg font-semibold mb-4">MQTT代理</h3>
                <div class="flex items-center">
                    <span id="mqtt-indicator" class="status-indicator status-offline"></span>
                    <span id="mqtt-status">未连接</span>
                </div>
                <p class="text-sm text-gray-600 mt-2">消息数: <span id="message-count">0</span></p>
            </div>
            
            <div class="bg-white rounded-lg shadow p-6">
                <h3 class="text-lg font-semibold mb-4">STM32硬件</h3>
                <div class="flex items-center">
                    <span id="stm32-indicator" class="status-indicator status-offline"></span>
                    <span id="stm32-status">离线</span>
                </div>
                <p class="text-sm text-gray-600 mt-2">最后连接: <span id="stm32-last-seen">从未</span></p>
            </div>
            
            <div class="bg-white rounded-lg shadow p-6">
                <h3 class="text-lg font-semibold mb-4">可穿戴设备</h3>
                <div class="flex items-center">
                    <span id="wearable-indicator" class="status-indicator status-offline"></span>
                    <span id="wearable-status">离线</span>
                </div>
                <p class="text-sm text-gray-600 mt-2">最后连接: <span id="wearable-last-seen">从未</span></p>
            </div>
        </div>
        
        <!-- 控制面板 -->
        <div class="bg-white rounded-lg shadow p-6 mb-8">
            <h3 class="text-lg font-semibold mb-4">设备控制</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button onclick="testSTM32Connection()" class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded">
                    测试STM32连接
                </button>
                <button onclick="testWearableConnection()" class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded">
                    测试可穿戴设备连接
                </button>
            </div>
        </div>
        
        <!-- 通信日志 -->
        <div class="bg-white rounded-lg shadow p-6">
            <h3 class="text-lg font-semibold mb-4">通信日志</h3>
            <div id="logs-container" class="h-64 overflow-y-auto bg-gray-50 p-4 rounded">
                <!-- 日志将在这里显示 -->
            </div>
        </div>
    </div>
    
    <script>
        const socket = io();
        
        // WebSocket事件监听
        socket.on('mqtt_status', function(data) {
            updateMQTTStatus(data.connected);
        });
        
        socket.on('device_status_update', function(data) {
            updateDeviceStatus(data.device_type, data.connected, data.last_seen);
        });
        
        socket.on('connection_log', function(log) {
            addLogEntry(log);
        });
        
        socket.on('mqtt_message', function(data) {
            document.getElementById('message-count').textContent = 
                parseInt(document.getElementById('message-count').textContent) + 1;
        });
        
        // 状态更新函数
        function updateMQTTStatus(connected) {
            const indicator = document.getElementById('mqtt-indicator');
            const status = document.getElementById('mqtt-status');
            
            if (connected) {
                indicator.className = 'status-indicator status-online';
                status.textContent = '已连接';
            } else {
                indicator.className = 'status-indicator status-offline';
                status.textContent = '未连接';
            }
        }
        
        function updateDeviceStatus(deviceType, connected, lastSeen) {
            const indicator = document.getElementById(deviceType + '-indicator');
            const status = document.getElementById(deviceType + '-status');
            const lastSeenElement = document.getElementById(deviceType + '-last-seen');
            
            if (connected) {
                indicator.className = 'status-indicator status-online';
                status.textContent = '在线';
                lastSeenElement.textContent = new Date().toLocaleString();
            } else {
                indicator.className = 'status-indicator status-offline';
                status.textContent = '离线';
            }
        }
        
        function addLogEntry(log) {
            const container = document.getElementById('logs-container');
            const logElement = document.createElement('div');
            logElement.className = 'mb-2 p-2 rounded text-sm';
            
            let bgColor = 'bg-gray-200';
            if (log.type === 'success') bgColor = 'bg-green-100';
            else if (log.type === 'warning') bgColor = 'bg-yellow-100';
            else if (log.type === 'error') bgColor = 'bg-red-100';
            
            logElement.className += ' ' + bgColor;
            logElement.innerHTML = `
                <span class="font-semibold">[${new Date(log.timestamp).toLocaleTimeString()}]</span>
                <span class="text-blue-600">${log.source} → ${log.target}:</span>
                ${log.message}
            `;
            
            container.insertBefore(logElement, container.firstChild);
            
            // 限制日志数量
            while (container.children.length > 50) {
                container.removeChild(container.lastChild);
            }
        }
        
        // 测试连接函数
        function testSTM32Connection() {
            fetch('/api/test/stm32', { method: 'POST' })
                .then(response => response.json())
                .then(data => console.log('STM32 test result:', data));
        }
        
        function testWearableConnection() {
            fetch('/api/test/wearable', { method: 'POST' })
                .then(response => response.json())
                .then(data => console.log('Wearable test result:', data));
        }
        
        // 页面加载时获取初始状态
        fetch('/api/status')
            .then(response => response.json())
            .then(data => {
                updateMQTTStatus(data.mqtt_connected);
                updateDeviceStatus('stm32', data.stm32_connected, data.stm32_last_seen);
                updateDeviceStatus('wearable', data.wearable_connected, data.wearable_last_seen);
                document.getElementById('message-count').textContent = data.message_count;
            });
    </script>
</body>
</html>
    """
    return render_template_string(html_template)

@app.route('/api/status')
def api_status():
    """获取系统状态"""
    return jsonify({
        'mqtt_connected': platform_state.mqtt_connected,
        'stm32_connected': platform_state.stm32_connected,
        'wearable_connected': platform_state.wearable_connected,
        'stm32_last_seen': platform_state.stm32_last_seen.isoformat() if platform_state.stm32_last_seen else None,
        'wearable_last_seen': platform_state.wearable_last_seen.isoformat() if platform_state.wearable_last_seen else None,
        'message_count': platform_state.message_count,
        'system_info': {
            'cpu_percent': psutil.cpu_percent(),
            'memory_percent': psutil.virtual_memory().percent,
            'uptime': time.time()
        }
    })

@app.route('/api/logs')
def api_logs():
    """获取连接日志"""
    limit = request.args.get('limit', 50, type=int)
    logs = platform_state.get_logs(limit)
    return jsonify({'logs': logs})

@app.route('/api/test/stm32', methods=['POST'])
def test_stm32():
    """测试STM32连接"""
    if platform_state.mqtt_client and platform_state.mqtt_connected:
        test_message = {
            'type': 'test',
            'timestamp': datetime.now().isoformat(),
            'message': 'Platform connection test'
        }
        
        platform_state.mqtt_client.publish(
            platform_state.mqtt_config['topics']['stm32_control'],
            json.dumps(test_message)
        )
        
        platform_state.add_log('Platform', 'STM32', '发送测试消息', 'info')
        return jsonify({'status': 'success', 'message': 'Test message sent to STM32'})
    else:
        return jsonify({'status': 'error', 'message': 'MQTT not connected'}), 500

@app.route('/api/test/wearable', methods=['POST'])
def test_wearable():
    """测试可穿戴设备连接"""
    if platform_state.mqtt_client and platform_state.mqtt_connected:
        test_message = {
            'type': 'test',
            'timestamp': datetime.now().isoformat(),
            'message': 'Platform connection test'
        }
        
        platform_state.mqtt_client.publish(
            platform_state.mqtt_config['topics']['wearable_control'],
            json.dumps(test_message)
        )
        
        platform_state.add_log('Platform', 'Wearable', '发送测试消息', 'info')
        return jsonify({'status': 'success', 'message': 'Test message sent to wearable device'})
    else:
        return jsonify({'status': 'error', 'message': 'MQTT not connected'}), 500

@app.route('/api/publish', methods=['POST'])
def publish_message():
    """发布MQTT消息"""
    data = request.get_json()
    
    if not data or 'topic' not in data or 'message' not in data:
        return jsonify({'status': 'error', 'message': 'Invalid request data'}), 400
    
    if platform_state.mqtt_client and platform_state.mqtt_connected:
        platform_state.mqtt_client.publish(data['topic'], json.dumps(data['message']))
        platform_state.add_log('API', 'MQTT', f'发布消息到主题: {data["topic"]}', 'info')
        return jsonify({'status': 'success', 'message': 'Message published'})
    else:
        return jsonify({'status': 'error', 'message': 'MQTT not connected'}), 500

# WebSocket Events
@socketio.on('connect')
def handle_connect():
    """WebSocket连接事件"""
    logger.info('Client connected to WebSocket')
    emit('connection_status', {'status': 'connected'})

@socketio.on('disconnect')
def handle_disconnect():
    """WebSocket断开连接事件"""
    logger.info('Client disconnected from WebSocket')

# Health Check
@app.route('/health')
def health_check():
    """健康检查"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'mqtt_connected': platform_state.mqtt_connected,
        'services': {
            'mqtt': 'running' if platform_state.mqtt_connected else 'stopped',
            'websocket': 'running',
            'api': 'running'
        }
    })

if __name__ == '__main__':
    # Initialize MQTT client
    init_mqtt_client()
    
    # Add startup log
    platform_state.add_log('Platform', 'System', '智能家居MQTT云平台启动', 'success')
    
    # Start Flask-SocketIO server
    logger.info("Starting Smart Home MQTT Cloud Platform...")
    logger.info("Platform URL: http://localhost:5001")
    
    try:
        socketio.run(
            app,
            host='0.0.0.0',
            port=5001,
            debug=False,
            allow_unsafe_werkzeug=True
        )
    except Exception as e:
        logger.error(f"Failed to start server: {e}")
        # Fallback to regular Flask
        app.run(host='0.0.0.0', port=5001, debug=False)