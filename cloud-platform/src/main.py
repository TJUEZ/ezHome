"""
云端管理平台主应用
重构后的Flask应用，整合设备管理、MQTT通信和多模态输入处理
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room, leave_room
import time
import threading
import json
import sys
import os
import uuid
from typing import Dict, Any, List
from datetime import datetime
import base64
import io
from PIL import Image

# 添加路径
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', 'core'))
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', 'shared'))

# 导入服务
import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'services'))

import importlib.util

# 动态导入带连字符的模块
device_manager_spec = importlib.util.spec_from_file_location(
    "device_manager", 
    os.path.join(os.path.dirname(__file__), 'services', 'device-manager.py')
)
device_manager_module = importlib.util.module_from_spec(device_manager_spec)
device_manager_spec.loader.exec_module(device_manager_module)

mqtt_service_spec = importlib.util.spec_from_file_location(
    "mqtt_service", 
    os.path.join(os.path.dirname(__file__), 'services', 'mqtt-service.py')
)
mqtt_service_module = importlib.util.module_from_spec(mqtt_service_spec)
mqtt_service_spec.loader.exec_module(mqtt_service_module)

# 导入所需的类和实例
device_manager = device_manager_module.device_manager
DeviceCommand = device_manager_module.DeviceCommand
DeviceType = device_manager_module.DeviceType
mqtt_service = mqtt_service_module.mqtt_service
MQTTTopicBuilder = mqtt_service_module.MQTTTopicBuilder

app = Flask(__name__, static_folder='../static')
CORS(app, resources={r"/api/*": {"origins": "*"}})
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# 全局状态
app_initialized = False
user_preferences = {}
connected_clients = set()
multimodal_sessions = {}

def initialize_services():
    """初始化所有服务"""
    global app_initialized
    
    if app_initialized:
        return True
    
    try:
        print("Initializing cloud platform services...")
        
        # 初始化MQTT服务
        if not mqtt_service.initialize():
            print("Failed to initialize MQTT service")
            return False
        
        if not mqtt_service.connect():
            print("Failed to connect to MQTT broker")
            return False
        
        # 设置MQTT消息处理回调
        setup_mqtt_callbacks()
        
        # 设置设备管理器回调
        setup_device_callbacks()
        
        app_initialized = True
        print("Cloud platform services initialized successfully")
        return True
        
    except Exception as e:
        print(f"Error initializing services: {e}")
        return False

def setup_mqtt_callbacks():
    """设置MQTT消息处理回调"""
    
    def handle_device_status_update(topic: str, payload: str):
        """处理设备状态更新"""
        try:
            # 解析主题获取设备信息
            topic_info = MQTTTopicBuilder.parse_device_topic(topic)
            if not topic_info or topic_info['type'] != 'status':
                return
            
            device_id = f"{topic_info['device_id']}"  # 简化设备ID映射
            
            # 解析状态载荷
            if payload in ["ON", "OFF"]:
                # 简单开关状态
                power_status = payload == "ON"
                device_manager.update_device_status(device_id, {
                    "power": power_status,
                    "online": True
                })
            elif ":" in payload:
                # 复合状态（如空调温度）
                parts = payload.split(":")
                if len(parts) == 2:
                    status_str, value_str = parts
                    power_status = status_str == "ON"
                    
                    updates = {
                        "power": power_status,
                        "online": True
                    }
                    
                    # 尝试解析数值
                    try:
                        value = float(value_str)
                        updates["temperature"] = value
                    except ValueError:
                        pass
                    
                    device_manager.update_device_status(device_id, updates)
            
            print(f"Updated device status: {device_id} = {payload}")
            
        except Exception as e:
            print(f"Error handling device status update: {e}")
    
    # 订阅所有设备状态更新
    mqtt_service.subscribe_all_device_status(handle_device_status_update)

def setup_device_callbacks():
    """设置设备管理器回调"""
    
    def on_device_status_changed(device_id: str, status):
        """设备状态变化回调"""
        print(f"Device status changed: {device_id}")
        # 这里可以添加WebSocket推送逻辑
    
    def on_device_connected(device_id: str, connected: bool):
        """设备连接状态变化回调"""
        status = "connected" if connected else "disconnected"
        print(f"Device {device_id} {status}")
    
    device_manager.on_device_status_changed(on_device_status_changed)
    device_manager.on_device_connected(on_device_connected)

# 静态文件服务
@app.route('/')
def index():
    """提供主页面"""
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/static/<path:filename>')
def static_files(filename):
    """提供静态文件"""
    return send_from_directory(app.static_folder, filename)

# WebSocket事件处理
@socketio.on('connect')
def handle_connect():
    """客户端连接"""
    client_id = request.sid
    connected_clients.add(client_id)
    join_room('device_updates')
    print(f"Client {client_id} connected. Total clients: {len(connected_clients)}")
    
    # 发送当前系统状态
    emit('system_status', {
        'type': 'system_status_update',
        'data': get_current_system_status()
    })

@socketio.on('disconnect')
def handle_disconnect():
    """客户端断开连接"""
    client_id = request.sid
    connected_clients.discard(client_id)
    leave_room('device_updates')
    print(f"Client {client_id} disconnected. Total clients: {len(connected_clients)}")

@socketio.on('subscribe_device')
def handle_subscribe_device(data):
    """订阅特定设备更新"""
    device_id = data.get('device_id')
    if device_id:
        join_room(f'device_{device_id}')
        print(f"Client {request.sid} subscribed to device {device_id}")

@socketio.on('unsubscribe_device')
def handle_unsubscribe_device(data):
    """取消订阅特定设备更新"""
    device_id = data.get('device_id')
    if device_id:
        leave_room(f'device_{device_id}')
        print(f"Client {request.sid} unsubscribed from device {device_id}")

def broadcast_device_update(device_id: str, device_data: dict):
    """广播设备状态更新"""
    socketio.emit('device_update', {
        'type': 'device_status_update',
        'device_id': device_id,
        'data': device_data
    }, room='device_updates')
    
    # 也发送到特定设备房间
    socketio.emit('device_update', {
        'type': 'device_status_update',
        'device_id': device_id,
        'data': device_data
    }, room=f'device_{device_id}')

def broadcast_system_status():
    """广播系统状态更新"""
    socketio.emit('system_status', {
        'type': 'system_status_update',
        'data': get_current_system_status()
    }, room='device_updates')

def get_current_system_status():
    """获取当前系统状态"""
    try:
        mqtt_stats = mqtt_service.get_statistics()
        device_count = len(device_manager.devices)
        
        return {
            "system": "online",
            "timestamp": time.time(),
            "services": {
                "mqtt": {
                    "status": "connected" if mqtt_stats["connected"] else "disconnected",
                    "broker": mqtt_stats["broker"],
                    "message_count": mqtt_stats["message_count"],
                    "error_count": mqtt_stats["error_count"]
                },
                "device_manager": {
                    "status": "running",
                    "device_count": device_count
                },
                "websocket": {
                    "status": "running",
                    "connected_clients": len(connected_clients)
                }
            }
        }
    except Exception as e:
        print(f"Error getting system status: {e}")
        return {"system": "error", "error": str(e)}

# API路由

@app.route('/api/devices', methods=['GET'])
def get_devices():
    """获取所有设备状态"""
    try:
        # 返回兼容旧版本的格式
        devices = device_manager.to_legacy_format()
        return jsonify(devices)
    except Exception as e:
        print(f"Error getting devices: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/devices', methods=['POST'])
def register_device():
    """注册新设备"""
    try:
        data = request.get_json()
        
        # 验证必需字段
        required_fields = ['name', 'type', 'room']
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # 生成设备ID
        device_id = data.get('id') or f"{data['type']}_{uuid.uuid4().hex[:8]}"
        
        # 创建设备数据
        device_data = {
            'id': device_id,
            'name': data['name'],
            'type': data['type'],
            'room': data['room'],
            'roomId': data.get('roomId', data['room'].lower().replace(' ', '_')),
            'status': False,
            'online': True,
            'properties': data.get('properties', {}),
            'capabilities': data.get('capabilities', []),
            'registered_at': datetime.now().isoformat()
        }
        
        # 注册设备到设备管理器
        success = device_manager.register_device(device_data)
        
        if success:
            # 广播设备更新
            broadcast_device_update(device_id, device_data)
            broadcast_system_status()
            
            return jsonify({
                "success": True,
                "device_id": device_id,
                "message": "Device registered successfully"
            }), 201
        else:
            return jsonify({"error": "Failed to register device"}), 500
            
    except Exception as e:
        print(f"Error registering device: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/control', methods=['POST'])
def control_device():
    """控制设备"""
    try:
        data = request.get_json()
        print(f"[API /control] Received data: {data}")
        
        device_id = data.get('deviceId')
        action = data.get('action')
        value = data.get('value')
        
        if not device_id or not action:
            return jsonify({"error": "Missing deviceId or action"}), 400
        
        # 获取设备信息
        device = device_manager.get_device_sync(device_id)
        if not device:
            return jsonify({"error": "Device not found"}), 404
        
        # 创建设备命令
        command = DeviceCommand(
            device_id=device_id,
            action=action,
            value=value,
            source="api"
        )
        
        # 执行命令
        result = device_manager.execute_command_sync(command)
        
        if result and result.get('success', False):
            # 通过MQTT发送命令到硬件
            room_id = device.get('room_id', 'default')
            mqtt_success = mqtt_service.publish_device_command(room_id, device_id, action, value)
            
            # 广播设备状态更新
            updated_device = device_manager.get_device_sync(device_id)
            if updated_device:
                broadcast_device_update(device_id, updated_device)
            
            if mqtt_success:
                return jsonify({"status": "command sent", "success": True})
            else:
                return jsonify({"status": "command executed locally but MQTT failed", "success": True})
        else:
            error_msg = result.get('error', 'Command execution failed') if result else 'Command execution failed'
            return jsonify({"error": error_msg}), 400
            
    except Exception as e:
        print(f"Error controlling device: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/devices/<device_id>', methods=['GET'])
def get_device(device_id: str):
    """获取单个设备信息"""
    try:
        device = device_manager.get_device_sync(device_id)
        if not device:
            return jsonify({"error": "Device not found"}), 404
        
        # 转换为API格式
        device_data = {
            "id": device.id,
            "name": device.name,
            "type": device.type.value,
            "room": device.room,
            "roomId": device.room_id,
            "status": device.status.power,
            "online": device.status.online,
            "properties": device.status.properties,
            "capabilities": device.capabilities,
            "lastUpdated": int(device.status.last_seen.timestamp())
        }
        
        return jsonify(device_data)
        
    except Exception as e:
        print(f"Error getting device {device_id}: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/rooms', methods=['GET'])
def get_rooms():
    """获取所有房间信息"""
    try:
        devices = device_manager.get_all_devices_sync()
        
        # 从设备中提取房间信息
        rooms = {}
        for device in devices:
            if device.room_id not in rooms:
                rooms[device.room_id] = {
                    "id": device.room_id,
                    "name": device.room,
                    "devices": []
                }
            rooms[device.room_id]["devices"].append(device.id)
        
        return jsonify(list(rooms.values()))
        
    except Exception as e:
        print(f"Error getting rooms: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/status', methods=['GET'])
def get_system_status():
    """获取系统状态"""
    try:
        mqtt_stats = mqtt_service.get_statistics()
        device_count = len(device_manager.devices)
        
        status = {
            "system": "online",
            "timestamp": time.time(),
            "services": {
                "mqtt": {
                    "status": "connected" if mqtt_stats["connected"] else "disconnected",
                    "broker": mqtt_stats["broker"],
                    "message_count": mqtt_stats["message_count"],
                    "error_count": mqtt_stats["error_count"]
                },
                "device_manager": {
                    "status": "running",
                    "device_count": device_count
                }
            }
        }
        
        return jsonify(status)
        
    except Exception as e:
        print(f"Error getting system status: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """健康检查端点"""
    return jsonify({
        "status": "healthy",
        "timestamp": time.time(),
        "version": "2.0.0"
    })

# 用户偏好设置API
@app.route('/api/preferences', methods=['GET'])
def get_user_preferences():
    """获取用户偏好设置"""
    user_id = request.args.get('user_id', 'default')
    preferences = user_preferences.get(user_id, {
        'theme': 'light',
        'language': 'zh-CN',
        'notifications': True,
        'auto_refresh': True,
        'refresh_interval': 5000,
        'favorite_devices': [],
        'room_layout': 'grid',
        'temperature_unit': 'celsius'
    })
    return jsonify(preferences)

@app.route('/api/preferences', methods=['POST'])
def update_user_preferences():
    """更新用户偏好设置"""
    try:
        data = request.get_json()
        user_id = data.get('user_id', 'default')
        
        if user_id not in user_preferences:
            user_preferences[user_id] = {}
        
        # 更新偏好设置
        allowed_keys = ['theme', 'language', 'notifications', 'auto_refresh', 
                       'refresh_interval', 'favorite_devices', 'room_layout', 'temperature_unit']
        
        for key, value in data.items():
            if key in allowed_keys:
                user_preferences[user_id][key] = value
        
        return jsonify({
            "success": True,
            "message": "Preferences updated successfully",
            "preferences": user_preferences[user_id]
        })
        
    except Exception as e:
        print(f"Error updating preferences: {e}")
        return jsonify({"error": "Internal server error"}), 500

# 多模态输入处理API
@app.route('/api/multimodal/process', methods=['POST'])
def process_multimodal_input():
    """处理多模态输入（文本、语音、图像）"""
    try:
        data = request.get_json()
        input_type = data.get('type')  # 'text', 'voice', 'image'
        content = data.get('content')
        session_id = data.get('session_id') or str(uuid.uuid4())
        
        if not input_type or not content:
            return jsonify({"error": "Missing input type or content"}), 400
        
        # 创建或更新会话
        if session_id not in multimodal_sessions:
            multimodal_sessions[session_id] = {
                'created_at': datetime.now().isoformat(),
                'inputs': [],
                'context': {}
            }
        
        session = multimodal_sessions[session_id]
        
        # 处理不同类型的输入
        result = None
        if input_type == 'text':
            result = process_text_command(content, session)
        elif input_type == 'voice':
            result = process_voice_command(content, session)
        elif input_type == 'image':
            result = process_image_command(content, session)
        else:
            return jsonify({"error": "Unsupported input type"}), 400
        
        # 记录输入历史
        session['inputs'].append({
            'type': input_type,
            'content': content[:100] if isinstance(content, str) else 'binary_data',
            'timestamp': datetime.now().isoformat(),
            'result': result
        })
        
        return jsonify({
            "success": True,
            "session_id": session_id,
            "result": result
        })
        
    except Exception as e:
        print(f"Error processing multimodal input: {e}")
        return jsonify({"error": "Internal server error"}), 500

def process_text_command(text: str, session: dict) -> dict:
    """处理文本命令"""
    text_lower = text.lower()
    
    # 简单的命令解析
    if '开灯' in text_lower or 'turn on light' in text_lower:
        return {
            'action': 'device_control',
            'device_type': 'light',
            'command': 'ON',
            'confidence': 0.9,
            'response': '正在为您开灯'
        }
    elif '关灯' in text_lower or 'turn off light' in text_lower:
        return {
            'action': 'device_control',
            'device_type': 'light',
            'command': 'OFF',
            'confidence': 0.9,
            'response': '正在为您关灯'
        }
    elif '温度' in text_lower or 'temperature' in text_lower:
        return {
            'action': 'query_status',
            'device_type': 'sensor',
            'query': 'temperature',
            'confidence': 0.8,
            'response': '当前室内温度为24°C'
        }
    else:
        return {
            'action': 'unknown',
            'confidence': 0.1,
            'response': '抱歉，我没有理解您的指令，请尝试说"开灯"或"关灯"'
        }

def process_voice_command(voice_data: str, session: dict) -> dict:
    """处理语音命令（这里简化为文本处理）"""
    # 在实际应用中，这里应该调用语音识别服务
    # 现在简化为假设voice_data是base64编码的音频数据
    try:
        # 模拟语音识别结果
        recognized_text = "开灯"  # 这里应该是实际的语音识别结果
        
        result = process_text_command(recognized_text, session)
        result['recognized_text'] = recognized_text
        result['voice_processed'] = True
        
        return result
    except Exception as e:
        return {
            'action': 'error',
            'error': f'Voice processing failed: {str(e)}',
            'response': '语音识别失败，请重试'
        }

def process_image_command(image_data: str, session: dict) -> dict:
    """处理图像命令"""
    try:
        # 假设image_data是base64编码的图像
        # 在实际应用中，这里应该调用图像识别服务
        
        # 模拟图像识别结果
        detected_objects = ['light_switch', 'person']  # 这里应该是实际的图像识别结果
        
        if 'light_switch' in detected_objects:
            return {
                'action': 'image_recognition',
                'detected_objects': detected_objects,
                'suggested_action': 'toggle_light',
                'confidence': 0.85,
                'response': '检测到灯光开关，是否需要控制灯光？'
            }
        else:
            return {
                'action': 'image_recognition',
                'detected_objects': detected_objects,
                'confidence': 0.6,
                'response': '图像已分析，但未检测到可控制的设备'
            }
            
    except Exception as e:
        return {
            'action': 'error',
            'error': f'Image processing failed: {str(e)}',
            'response': '图像处理失败，请重试'
        }

# MQTT通信测试工具API
@app.route('/api/mqtt/test', methods=['POST'])
def test_mqtt_communication():
    """测试MQTT通信速度和可靠性"""
    try:
        data = request.get_json()
        test_type = data.get('type', 'latency')  # 'latency', 'throughput', 'reliability'
        iterations = data.get('iterations', 10)
        
        if test_type == 'latency':
            result = test_mqtt_latency(iterations)
        elif test_type == 'throughput':
            result = test_mqtt_throughput(iterations)
        elif test_type == 'reliability':
            result = test_mqtt_reliability(iterations)
        else:
            return jsonify({"error": "Invalid test type"}), 400
        
        return jsonify({
            "success": True,
            "test_type": test_type,
            "result": result
        })
        
    except Exception as e:
        print(f"Error testing MQTT: {e}")
        return jsonify({"error": "Internal server error"}), 500

def test_mqtt_latency(iterations: int) -> dict:
    """测试MQTT延迟"""
    latencies = []
    
    for i in range(iterations):
        start_time = time.time()
        
        # 发送测试消息
        test_topic = f"test/latency/{i}"
        test_payload = f"latency_test_{i}_{start_time}"
        
        success = mqtt_service.publish_message(test_topic, test_payload)
        
        if success:
            # 模拟往返时间（实际应用中需要订阅响应）
            end_time = time.time()
            latency = (end_time - start_time) * 1000  # 转换为毫秒
            latencies.append(latency)
        
        time.sleep(0.1)  # 避免过于频繁的测试
    
    if latencies:
        return {
            "average_latency_ms": sum(latencies) / len(latencies),
            "min_latency_ms": min(latencies),
            "max_latency_ms": max(latencies),
            "successful_tests": len(latencies),
            "total_tests": iterations
        }
    else:
        return {
            "error": "All latency tests failed",
            "successful_tests": 0,
            "total_tests": iterations
        }

def test_mqtt_throughput(iterations: int) -> dict:
    """测试MQTT吞吐量"""
    start_time = time.time()
    successful_messages = 0
    total_bytes = 0
    
    for i in range(iterations):
        test_topic = f"test/throughput/{i}"
        test_payload = f"throughput_test_{i}_" + "x" * 100  # 固定大小的消息
        
        success = mqtt_service.publish_message(test_topic, test_payload)
        
        if success:
            successful_messages += 1
            total_bytes += len(test_payload.encode('utf-8'))
    
    end_time = time.time()
    duration = end_time - start_time
    
    return {
        "duration_seconds": duration,
        "successful_messages": successful_messages,
        "total_messages": iterations,
        "messages_per_second": successful_messages / duration if duration > 0 else 0,
        "bytes_per_second": total_bytes / duration if duration > 0 else 0,
        "total_bytes": total_bytes
    }

def test_mqtt_reliability(iterations: int) -> dict:
    """测试MQTT可靠性"""
    successful_publishes = 0
    failed_publishes = 0
    
    for i in range(iterations):
        test_topic = f"test/reliability/{i}"
        test_payload = f"reliability_test_{i}"
        
        success = mqtt_service.publish_message(test_topic, test_payload)
        
        if success:
            successful_publishes += 1
        else:
            failed_publishes += 1
        
        time.sleep(0.05)  # 短暂延迟
    
    reliability_percentage = (successful_publishes / iterations) * 100 if iterations > 0 else 0
    
    return {
        "successful_publishes": successful_publishes,
        "failed_publishes": failed_publishes,
        "total_attempts": iterations,
        "reliability_percentage": reliability_percentage,
        "mqtt_status": "connected" if mqtt_service.is_connected() else "disconnected"
    }

# 错误处理

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

# 应用启动

def start_background_services():
    """启动后台服务"""
    def service_thread():
        if not initialize_services():
            print("Failed to initialize services")
            return
        
        print("Background services started successfully")
    
    thread = threading.Thread(target=service_thread, daemon=True)
    thread.start()
    return thread

if __name__ == '__main__':
    print("=== Smart Home Cloud Platform v2.0 ===")
    print("Starting cloud management platform...")
    
    # 启动后台服务
    service_thread = start_background_services()
    
    # 等待服务初始化
    time.sleep(2)
    
    try:
        # 启动SocketIO应用
        print("Starting Flask-SocketIO web server...")
        print("Web interface available at: http://localhost:5001")
        print("WebSocket endpoint available at: ws://localhost:5001/socket.io")
        socketio.run(app, host='0.0.0.0', port=5001, debug=False, allow_unsafe_werkzeug=True)
    except KeyboardInterrupt:
        print("\nShutting down cloud platform...")
        mqtt_service.disconnect()
        print("Cloud platform stopped.")
    except Exception as e:
        print(f"Error starting application: {e}")
        mqtt_service.disconnect()