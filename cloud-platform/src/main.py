"""
云端管理平台主应用
重构后的Flask应用，整合设备管理、MQTT通信和多模态输入处理
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import time
import threading
import json
import sys
import os
from typing import Dict, Any

# 添加路径
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', 'core'))
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', 'shared'))

# 导入服务
from services.device_manager import device_manager, DeviceCommand, DeviceType
from services.mqtt_service import mqtt_service, MQTTTopicBuilder

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# 全局状态
app_initialized = False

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

# API路由

@app.route('/api/devices', methods=['GET'])
async def get_devices():
    """获取所有设备状态"""
    try:
        # 返回兼容旧版本的格式
        devices = device_manager.to_legacy_format()
        return jsonify(devices)
    except Exception as e:
        print(f"Error getting devices: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/control', methods=['POST'])
async def control_device():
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
        device = await device_manager.get_device(device_id)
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
        result = await device_manager.execute_command(command)
        
        if result.success:
            # 通过MQTT发送命令到硬件
            room_id = device.room_id
            mqtt_success = mqtt_service.publish_device_command(room_id, device_id, action, value)
            
            if mqtt_success:
                return jsonify({"status": "command sent", "success": True})
            else:
                return jsonify({"status": "command executed locally but MQTT failed", "success": True})
        else:
            return jsonify({"error": result.error or "Command execution failed"}), 400
            
    except Exception as e:
        print(f"Error controlling device: {e}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/devices/<device_id>', methods=['GET'])
async def get_device(device_id: str):
    """获取单个设备信息"""
    try:
        device = await device_manager.get_device(device_id)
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
async def get_rooms():
    """获取所有房间信息"""
    try:
        devices = await device_manager.get_all_devices()
        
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
        # 启动Flask应用
        print("Starting Flask web server...")
        app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
    except KeyboardInterrupt:
        print("\nShutting down cloud platform...")
        mqtt_service.disconnect()
        print("Cloud platform stopped.")
    except Exception as e:
        print(f"Error starting application: {e}")
        mqtt_service.disconnect()