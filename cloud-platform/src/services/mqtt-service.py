"""
MQTT通信服务
实现统一的MQTT协议通信和消息路由功能
"""

import paho.mqtt.client as mqtt
import json
import time
import threading
from typing import Dict, Callable, Optional, Any
from datetime import datetime
import sys
import os

# 添加核心模块路径
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'core'))

from dataclasses import dataclass, asdict
from enum import Enum

class MessageType(Enum):
    DEVICE_COMMAND = "device_command"
    DEVICE_STATUS = "device_status"
    DEVICE_CONFIG = "device_config"
    SYSTEM_STATUS = "system_status"
    USER_COMMAND = "user_command"
    HEALTH_DATA = "health_data"
    ERROR = "error"
    ACK = "ack"

@dataclass
class MQTTMessage:
    message_id: str
    timestamp: datetime
    version: str
    source: str
    type: MessageType
    payload: Any
    qos: int = 1
    retain: bool = False

class MQTTTopicBuilder:
    """MQTT主题构建器"""
    
    BASE_PREFIX = "smart_home"
    
    @classmethod
    def device_command_topic(cls, room_id: str, device_id: str) -> str:
        return f"{cls.BASE_PREFIX}/{room_id}/{device_id}/command"
    
    @classmethod
    def device_status_topic(cls, room_id: str, device_id: str) -> str:
        return f"{cls.BASE_PREFIX}/{room_id}/{device_id}/status"
    
    @classmethod
    def device_config_topic(cls, room_id: str, device_id: str) -> str:
        return f"{cls.BASE_PREFIX}/{room_id}/{device_id}/config"
    
    @classmethod
    def system_status_topic(cls) -> str:
        return f"{cls.BASE_PREFIX}/system/status"
    
    @classmethod
    def parse_device_topic(cls, topic: str) -> Optional[Dict[str, str]]:
        """解析设备主题获取房间ID和设备ID"""
        parts = topic.split('/')
        if len(parts) >= 4 and parts[0] == cls.BASE_PREFIX:
            return {
                'room_id': parts[1],
                'device_id': parts[2],
                'type': parts[3] if len(parts) > 3 else 'unknown'
            }
        return None

class MQTTService:
    """MQTT通信服务"""
    
    def __init__(self, broker_host: str = "broker.emqx.io", broker_port: int = 1883):
        self.broker_host = broker_host
        self.broker_port = broker_port
        self.client_id = f"smart_home_cloud_{int(time.time())}"
        
        self.client: Optional[mqtt.Client] = None
        self.is_connected = False
        self.message_callbacks: Dict[str, Callable] = {}
        self.topic_callbacks: Dict[str, Callable] = {}
        
        # 消息统计
        self.message_count = 0
        self.error_count = 0
        
        # 线程锁
        self.lock = threading.Lock()
    
    def initialize(self) -> bool:
        """初始化MQTT客户端"""
        try:
            self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=self.client_id)
            
            # 设置回调函数
            self.client.on_connect = self._on_connect
            self.client.on_disconnect = self._on_disconnect
            self.client.on_message = self._on_message
            self.client.on_publish = self._on_publish
            self.client.on_subscribe = self._on_subscribe
            
            # 设置遗嘱消息
            will_topic = MQTTTopicBuilder.system_status_topic()
            will_payload = json.dumps({
                "status": "offline",
                "timestamp": datetime.now().isoformat(),
                "client_id": self.client_id
            })
            self.client.will_set(will_topic, will_payload, qos=1, retain=True)
            
            print(f"MQTT client initialized: {self.client_id}")
            return True
            
        except Exception as e:
            print(f"Error initializing MQTT client: {e}")
            return False
    
    def connect(self) -> bool:
        """连接到MQTT代理"""
        try:
            if not self.client:
                if not self.initialize():
                    return False
            
            print(f"Connecting to MQTT broker: {self.broker_host}:{self.broker_port}")
            self.client.connect(self.broker_host, self.broker_port, 60)
            
            # 启动网络循环
            self.client.loop_start()
            
            # 等待连接建立
            timeout = 10  # 10秒超时
            start_time = time.time()
            while not self.is_connected and (time.time() - start_time) < timeout:
                time.sleep(0.1)
            
            return self.is_connected
            
        except Exception as e:
            print(f"Error connecting to MQTT broker: {e}")
            return False
    
    def disconnect(self) -> bool:
        """断开MQTT连接"""
        try:
            if self.client and self.is_connected:
                # 发送离线状态
                self._publish_system_status("offline")
                
                self.client.loop_stop()
                self.client.disconnect()
                self.is_connected = False
                print("MQTT client disconnected")
            return True
            
        except Exception as e:
            print(f"Error disconnecting MQTT client: {e}")
            return False
    
    def publish_device_command(self, room_id: str, device_id: str, action: str, value: Any = None) -> bool:
        """发布设备控制命令"""
        try:
            topic = MQTTTopicBuilder.device_command_topic(room_id, device_id)
            
            # 构建命令载荷
            if action.upper() == "TOGGLE":
                payload = "TOGGLE"
            elif action.upper() == "ON":
                payload = "ON"
            elif action.upper() == "OFF":
                payload = "OFF"
            elif action.lower() == "set_temperature" and value is not None:
                payload = f"SET_TEMP:{value}"
            else:
                payload = f"{action.upper()}:{value}" if value is not None else action.upper()
            
            return self._publish_message(topic, payload, qos=1)
            
        except Exception as e:
            print(f"Error publishing device command: {e}")
            return False
    
    def publish_device_status(self, room_id: str, device_id: str, status: Dict[str, Any]) -> bool:
        """发布设备状态"""
        try:
            topic = MQTTTopicBuilder.device_status_topic(room_id, device_id)
            payload = json.dumps(status)
            return self._publish_message(topic, payload, qos=0, retain=True)
            
        except Exception as e:
            print(f"Error publishing device status: {e}")
            return False
    
    def subscribe_device_status(self, room_id: str, device_id: str, callback: Callable) -> bool:
        """订阅设备状态更新"""
        try:
            topic = MQTTTopicBuilder.device_status_topic(room_id, device_id)
            return self._subscribe_topic(topic, callback)
            
        except Exception as e:
            print(f"Error subscribing to device status: {e}")
            return False
    
    def subscribe_all_device_status(self, callback: Callable) -> bool:
        """订阅所有设备状态更新"""
        try:
            topic = f"{MQTTTopicBuilder.BASE_PREFIX}/+/+/status"
            return self._subscribe_topic(topic, callback)
            
        except Exception as e:
            print(f"Error subscribing to all device status: {e}")
            return False
    
    def _publish_message(self, topic: str, payload: str, qos: int = 1, retain: bool = False) -> bool:
        """发布MQTT消息"""
        try:
            if not self.client or not self.is_connected:
                print("MQTT client not connected")
                return False
            
            with self.lock:
                result = self.client.publish(topic, payload, qos=qos, retain=retain)
                
                if result.rc == mqtt.MQTT_ERR_SUCCESS:
                    self.message_count += 1
                    print(f"Published to {topic}: {payload}")
                    return True
                else:
                    self.error_count += 1
                    print(f"Failed to publish to {topic}: {result.rc}")
                    return False
                    
        except Exception as e:
            print(f"Error publishing message: {e}")
            self.error_count += 1
            return False
    
    def _subscribe_topic(self, topic: str, callback: Callable) -> bool:
        """订阅MQTT主题"""
        try:
            if not self.client or not self.is_connected:
                print("MQTT client not connected")
                return False
            
            # 注册回调
            self.topic_callbacks[topic] = callback
            
            # 订阅主题
            result = self.client.subscribe(topic, qos=1)
            
            if result[0] == mqtt.MQTT_ERR_SUCCESS:
                print(f"Subscribed to topic: {topic}")
                return True
            else:
                print(f"Failed to subscribe to topic {topic}: {result[0]}")
                return False
                
        except Exception as e:
            print(f"Error subscribing to topic: {e}")
            return False
    
    def _publish_system_status(self, status: str):
        """发布系统状态"""
        try:
            topic = MQTTTopicBuilder.system_status_topic()
            payload = json.dumps({
                "status": status,
                "timestamp": datetime.now().isoformat(),
                "client_id": self.client_id,
                "message_count": self.message_count,
                "error_count": self.error_count
            })
            self._publish_message(topic, payload, qos=1, retain=True)
            
        except Exception as e:
            print(f"Error publishing system status: {e}")
    
    def _on_connect(self, client, userdata, flags, rc, properties=None):
        """MQTT连接回调"""
        if rc == 0:
            self.is_connected = True
            print(f"Connected to MQTT broker with result code {rc}")
            
            # 发布在线状态
            self._publish_system_status("online")
            
            # 重新订阅所有主题
            for topic in self.topic_callbacks.keys():
                client.subscribe(topic, qos=1)
                print(f"Re-subscribed to topic: {topic}")
                
        else:
            self.is_connected = False
            print(f"Failed to connect to MQTT broker with result code {rc}")
    
    def _on_disconnect(self, client, userdata, flags, rc, properties=None):
        """MQTT断开连接回调"""
        self.is_connected = False
        print(f"Disconnected from MQTT broker with result code {rc}")
        
        # 如果是意外断开，尝试重连
        if rc != 0:
            print("Unexpected disconnection. Will auto-reconnect...")
    
    def _on_message(self, client, userdata, msg):
        """MQTT消息接收回调"""
        try:
            topic = msg.topic
            payload = msg.payload.decode('utf-8')
            
            print(f"Received message from topic {topic}: {payload}")
            
            # 查找匹配的回调函数
            callback = None
            
            # 精确匹配
            if topic in self.topic_callbacks:
                callback = self.topic_callbacks[topic]
            else:
                # 通配符匹配
                for pattern, cb in self.topic_callbacks.items():
                    if self._topic_matches(pattern, topic):
                        callback = cb
                        break
            
            # 执行回调
            if callback:
                try:
                    callback(topic, payload)
                except Exception as e:
                    print(f"Error in message callback: {e}")
            else:
                print(f"No callback found for topic: {topic}")
                
        except Exception as e:
            print(f"Error processing MQTT message: {e}")
    
    def _on_publish(self, client, userdata, mid, reason_code=None, properties=None):
        """MQTT发布回调"""
        # print(f"Message published with mid: {mid}")
        pass
    
    def _on_subscribe(self, client, userdata, mid, reason_code_list, properties=None):
        """MQTT订阅回调"""
        print(f"Subscription confirmed with mid: {mid}")
    
    def _topic_matches(self, pattern: str, topic: str) -> bool:
        """检查主题是否匹配通配符模式"""
        pattern_parts = pattern.split('/')
        topic_parts = topic.split('/')
        
        if len(pattern_parts) != len(topic_parts):
            return False
        
        for i, (p, t) in enumerate(zip(pattern_parts, topic_parts)):
            if p == '+':
                continue  # 单级通配符匹配任何内容
            elif p == '#':
                return True  # 多级通配符匹配剩余所有内容
            elif p != t:
                return False
        
        return True
    
    def get_statistics(self) -> Dict[str, Any]:
        """获取MQTT服务统计信息"""
        return {
            "connected": self.is_connected,
            "client_id": self.client_id,
            "broker": f"{self.broker_host}:{self.broker_port}",
            "message_count": self.message_count,
            "error_count": self.error_count,
            "subscribed_topics": list(self.topic_callbacks.keys())
        }

# 全局MQTT服务实例
mqtt_service = MQTTService()