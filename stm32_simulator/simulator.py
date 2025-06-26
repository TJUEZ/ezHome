import asyncio
import json
import threading
import websockets
import paho.mqtt.client as mqtt
import time
import os
from datetime import datetime

# --- Configuration ---
MQTT_BROKER = "broker.emqx.io"
MQTT_PORT = 1883
MQTT_BASE_TOPIC = "smart_home"
WEBSOCKET_HOST = "localhost"
WEBSOCKET_PORT = 8766
DATA_FILE = "home_data.json"

# --- Global State ---
CONNECTED_CLIENTS = set()
home_data = {
    "rooms": [],
    "devices": []
}
device_instances = {}  # 存储设备实例
mqtt_client = None
loop = None  # asyncio event loop

# --- Data Persistence ---
def save_home_data():
    """保存家居数据到文件"""
    try:
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(home_data, f, ensure_ascii=False, indent=2)
        print(f"数据已保存到 {DATA_FILE}")
    except Exception as e:
        print(f"保存数据失败: {e}")

def load_home_data():
    """从文件加载家居数据"""
    global home_data
    try:
        if os.path.exists(DATA_FILE):
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                home_data = json.load(f)
            print(f"从 {DATA_FILE} 加载数据成功")
            print(f"加载了 {len(home_data.get('rooms', []))} 个房间和 {len(home_data.get('devices', []))} 个设备")
        else:
            print(f"数据文件 {DATA_FILE} 不存在，使用默认配置")
    except Exception as e:
        print(f"加载数据失败: {e}，使用默认配置")
        home_data = {"rooms": [], "devices": []}

# --- WebSocket Server ---
async def broadcast_status():
    """向所有连接的WebSocket客户端广播设备状态"""
    if not CONNECTED_CLIENTS:
        return

    # 构建状态数据
    devices_status = []
    for device_data in home_data["devices"]:
        device_id = device_data["id"]
        if device_id in device_instances:
            device = device_instances[device_id]
            status_info = {
                "id": device_id,
                "status": device.status
            }
            if hasattr(device, 'temperature'):
                status_info["temperature"] = device.temperature
            devices_status.append(status_info)
    
    message = json.dumps({
        "type": "device_status_update",
        "data": home_data
    })
    
    # 并发发送消息
    if CONNECTED_CLIENTS:
        await asyncio.gather(
            *[client.send(message) for client in CONNECTED_CLIENTS],
            return_exceptions=True
        )

async def ws_handler(websocket, path=None):
    """处理WebSocket连接"""
    global CONNECTED_CLIENTS
    print(f"前端客户端已连接: {websocket.remote_address}")
    CONNECTED_CLIENTS.add(websocket)
    
    try:
        # 发送初始家居数据
        await send_home_data()
        
        # 监听客户端消息
        async for message in websocket:
            try:
                data = json.loads(message)
                await handle_websocket_message(data)
            except json.JSONDecodeError:
                print(f"无效的JSON消息: {message}")
            except Exception as e:
                print(f"处理WebSocket消息时出错: {e}")
                
    except websockets.exceptions.ConnectionClosed:
        pass
    except Exception as e:
        print(f"WebSocket错误: {e}")
    finally:
        CONNECTED_CLIENTS.discard(websocket)
        print(f"前端客户端已断开: {websocket.remote_address}")

async def handle_websocket_message(data):
    """处理来自WebSocket的消息"""
    message_type = data.get("type")
    
    if message_type == "get_home_data":
        # 发送家居数据
        await send_home_data()
    elif message_type == "device_update":
        # 更新设备配置
        update_home_configuration(data)
        await broadcast_status()
    elif message_type == "device_command":
        # 执行设备命令
        device_id = data.get("deviceId")
        action = data.get("action")
        value = data.get("value")
        await execute_device_command(device_id, action, value)
        await broadcast_status()

async def send_home_data():
    """发送家居数据给所有连接的客户端"""
    message = json.dumps({
        "type": "home_data",
        "data": home_data
    })
    
    if CONNECTED_CLIENTS:
        await asyncio.gather(
            *[client.send(message) for client in CONNECTED_CLIENTS],
            return_exceptions=True
        )

def update_home_configuration(data):
    """更新家居配置"""
    global home_data, device_instances
    
    # 更新房间和设备数据
    home_data["rooms"] = data.get("rooms", [])
    home_data["devices"] = data.get("devices", [])
    
    # 保存数据
    save_home_data()
    
    # 重新创建设备实例
    create_device_instances()
    
    print(f"配置已更新: {len(home_data['rooms'])} 个房间, {len(home_data['devices'])} 个设备")

async def execute_device_command(device_id, action, value=None):
    """执行设备命令"""
    if device_id in device_instances:
        device = device_instances[device_id]
        
        if action == "toggle":
            device.toggle()
        elif action == "set_temperature" and value is not None:
            try:
                temp = int(value)
                if hasattr(device, 'set_temperature'):
                    device.set_temperature(temp)
            except (ValueError, TypeError):
                print(f"无效的温度值: {value}")
        elif action == "on":
            device.status = True
            device.publish_status()
            device.update_local_data()
        elif action == "off":
            device.status = False
            device.publish_status()
            device.update_local_data()
        
        print(f"执行设备命令: {device.name} - {action} {value if value else ''}")
        
        # 更新本地数据中的设备状态
        for device_data in home_data["devices"]:
            if device_data["id"] == device_id:
                device_data["status"] = device.status
                if hasattr(device, 'temperature') and (device.type == 'air_conditioner' or device.type == 'ac'):
                    device_data["value"] = device.temperature
                    device_data["temperature"] = device.temperature
                break
        
        # 保存更新后的数据
        save_home_data()
    else:
        print(f"设备未找到: {device_id}")

# --- Device Classes ---
class Device:
    def __init__(self, device_data, client):
        self.id = device_data["id"]
        self.name = device_data["name"]
        self.type = device_data["type"]
        self.room_id = device_data["roomId"]
        self.status = device_data.get("status", False)
        self.client = client
        self.topic = f"{MQTT_BASE_TOPIC}/{self.room_id}/{self.id}"
        
        # 订阅MQTT主题
        if self.client:
            self.client.subscribe(self.topic)
            print(f"已订阅主题: {self.topic}")

    def toggle(self):
        self.status = not self.status
        print(f"[{self.name}] 状态: {'开启' if self.status else '关闭'}")
        self.publish_status()
        
        # 更新本地数据
        self.update_local_data()

    def publish_status(self):
        if self.client:
            status_str = "ON" if self.status else "OFF"
            self.client.publish(f"{self.topic}/status", status_str, retain=True)
            print(f"[{self.name}] 已发布状态: {status_str}")
            
        # 广播状态更新
        if loop:
            asyncio.run_coroutine_threadsafe(broadcast_status(), loop)
    
    def update_local_data(self):
        """更新本地数据中的设备状态"""
        for device_data in home_data["devices"]:
            if device_data["id"] == self.id:
                device_data["status"] = self.status
                break
        save_home_data()

class AirConditioner(Device):
    def __init__(self, device_data, client):
        super().__init__(device_data, client)
        self.temperature = device_data.get("temperature", 26)

    def set_temperature(self, temp):
        if 16 <= temp <= 30:  # 温度范围限制
            self.temperature = temp
            print(f"[{self.name}] 温度设置为: {self.temperature}°C")
            self.publish_status()
            self.update_local_data()
        else:
            print(f"[{self.name}] 温度超出范围 (16-30°C): {temp}°C")

    def toggle(self):
        super().toggle()
        if self.status:
            print(f"[{self.name}] 当前温度: {self.temperature}°C")

    def publish_status(self):
        if self.client:
            status_str = f"{'ON' if self.status else 'OFF'}:{self.temperature}"
            self.client.publish(f"{self.topic}/status", status_str, retain=True)
            print(f"[{self.name}] 已发布状态: {status_str}")
            
        # 广播状态更新
        if loop:
            asyncio.run_coroutine_threadsafe(broadcast_status(), loop)
    
    def update_local_data(self):
        """更新本地数据中的空调状态和温度"""
        for device_data in home_data["devices"]:
            if device_data["id"] == self.id:
                device_data["status"] = self.status
                device_data["temperature"] = self.temperature
                break
        save_home_data()

def create_device_instances():
    """根据配置创建设备实例"""
    global device_instances
    
    # 清除旧的设备实例
    device_instances.clear()
    
    # 为每个设备创建实例
    for device_data in home_data["devices"]:
        device_type = device_data["type"]
        
        if device_type == "ac":
            device = AirConditioner(device_data, mqtt_client)
        else:
            device = Device(device_data, mqtt_client)
        
        device_instances[device_data["id"]] = device
        
        # 发布初始状态
        device.publish_status()
    
    print(f"创建了 {len(device_instances)} 个设备实例")

# --- MQTT Client ---
def on_connect(client, userdata, flags, rc, properties=None):
    print(f"连接到 MQTT Broker, 返回码: {rc}")
    if rc == 0:
        print("MQTT连接成功")
        # 重新创建设备实例以订阅主题
        create_device_instances()
    else:
        print(f"MQTT连接失败，返回码: {rc}")

def on_message(client, userdata, msg):
    print(f"收到MQTT消息 - 主题: {msg.topic}, 消息: {msg.payload.decode()}")
    
    try:
        # 解析主题以获取设备ID
        topic_parts = msg.topic.split('/')
        if len(topic_parts) >= 3:
            device_id = topic_parts[2]  # smart_home/room_id/device_id
            
            if device_id in device_instances:
                device = device_instances[device_id]
                command_full = msg.payload.decode().strip()
                parts = command_full.split(':')
                command = parts[0].upper()
                
                if command == 'ON' and not device.status:
                    device.toggle()
                elif command == 'OFF' and device.status:
                    device.toggle()
                elif command == 'TOGGLE':
                    device.toggle()
                elif command == 'SET_TEMP' and isinstance(device, AirConditioner):
                    if len(parts) > 1:
                        try:
                            temp = int(parts[1])
                            device.set_temperature(temp)
                        except (ValueError, IndexError):
                            print("无效的温度值")
            else:
                print(f"未找到设备ID: {device_id}")
    except Exception as e:
        print(f"处理MQTT消息时出错: {e}")

def mqtt_thread_worker():
    """在单独线程中运行MQTT客户端"""
    global mqtt_client
    
    mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    mqtt_client.on_connect = on_connect
    mqtt_client.on_message = on_message

    try:
        mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
        mqtt_client.loop_forever()
    except Exception as e:
        print(f"MQTT 连接错误: {e}")

# --- Main Execution ---
async def main():
    """启动WebSocket服务器"""
    print(f"WebSocket 服务器已启动，地址 ws://{WEBSOCKET_HOST}:{WEBSOCKET_PORT}")
    async with websockets.serve(ws_handler, WEBSOCKET_HOST, WEBSOCKET_PORT):
        await asyncio.Future()  # run forever

if __name__ == '__main__':
    print("=== 智能家居管理系统启动 ===")
    
    # 加载保存的数据
    load_home_data()
    
    # 获取事件循环
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    # 在单独线程中启动MQTT客户端
    mqtt_thread = threading.Thread(target=mqtt_thread_worker, daemon=True)
    mqtt_thread.start()
    
    # 等待MQTT连接建立
    time.sleep(3)

    # 在主线程中启动WebSocket服务器
    try:
        print("启动WebSocket服务器...")
        loop.run_until_complete(main())
    except KeyboardInterrupt:
        print("\n正在关闭服务器...")
        save_home_data()
        print("服务器已关闭")
    except Exception as e:
        print(f"服务器错误: {e}")
        save_home_data()