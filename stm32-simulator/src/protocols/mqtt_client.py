"""
STM32模拟器MQTT客户端
实现与云端平台的MQTT通信
"""

import paho.mqtt.client as mqtt
import json
import time
import threading
from typing import Callable, Optional, Dict, Any
from datetime import datetime

class STM32MQTTClient:
    """STM32模拟器MQTT客户端"""
    
    def __init__(self, broker_host: str = "broker.emqx.io", broker_port: int = 1883, client_id_prefix: str = "stm32_sim"):
        self.broker_host = broker_host
        self.broker_port = broker_port
        self.client_id = f"{client_id_prefix}_{int(time.time())}"
        
        self.client: Optional[mqtt.Client] = None
        self.is_connected = False
        self.command_callback: Optional[Callable[[str, str], None]] = None
        
        # 消息统计
        self.message_count = 0
        self.error_count = 0
        
        # 线程锁
        self.lock = threading.Lock()
        
        print(f"STM32 MQTT Client initialized: {self.client_id}")
    
    def set_command_callback(self, callback: Callable[[str, str], None]):
        """设置命令处理回调函数"""
        self.command_callback = callback
    
    def connect(self) -> bool:
        """连接到MQTT代理"""
        try:
            self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=self.client_id)
            
            # 设置回调函数
            self.client.on_connect = self._on_connect
            self.client.on_disconnect = self._on_disconnect
            self.client.on_message = self._on_message
            self.client.on_publish = self._on_publish
            self.client.on_subscribe = self._on_subscribe
            
            # 设置遗嘱消息
            will_topic = "smart_home/system/simulator_status"
            will_payload = json.dumps({
                "status": "offline",
                "client_id": self.client_id,
                "timestamp": datetime.now().isoformat()
            })
            self.client.will_set(will_topic, will_payload, qos=1, retain=True)
            
            print(f"Connecting to MQTT broker: {self.broker_host}:{self.broker_port}")
            self.client.connect(self.broker_host, self.broker_port, 60)
            
            # 启动网络循环
            self.client.loop_start()
            
            # 等待连接建立
            timeout = 10
            start_time = time.time()
            while not self.is_connected and (time.time() - start_time) < timeout:
                time.sleep(0.1)
            
            if self.is_connected:
                # 发布在线状态
                self._publish_simulator_status("online")
                
            return self.is_connected
            
        except Exception as e:
            print(f"Error connecting to MQTT broker: {e}")
            return False
    
    def disconnect(self) -> bool:
        """断开MQTT连接"""
        try:
            if self.client and self.is_connected:
                # 发布离线状态
                self._publish_simulator_status("offline")
                
                self.client.loop_stop()
                self.client.disconnect()
                self.is_connected = False
                print("STM32 MQTT client disconnected")
            return True
            
        except Exception as e:
            print(f"Error disconnecting MQTT client: {e}")
            return False
    
    def subscribe(self, topic: str, qos: int = 1) -> bool:
        """订阅MQTT主题"""
        try:
            if not self.client or not self.is_connected:
                print("MQTT client not connected")
                return False
            
            result = self.client.subscribe(topic, qos=qos)
            
            if result[0] == mqtt.MQTT_ERR_SUCCESS:
                print(f"Subscribed to topic: {topic}")
                return True
            else:
                print(f"Failed to subscribe to topic {topic}: {result[0]}")
                return False
                
        except Exception as e:
            print(f"Error subscribing to topic: {e}")
            return False
    
    def publish(self, topic: str, payload: str, qos: int = 1, retain: bool = False) -> bool:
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
    
    def _publish_simulator_status(self, status: str):
        """发布模拟器状态"""
        try:
            topic = "smart_home/system/simulator_status"
            payload = json.dumps({
                "status": status,
                "client_id": self.client_id,
                "timestamp": datetime.now().isoformat(),
                "message_count": self.message_count,
                "error_count": self.error_count
            })
            self.publish(topic, payload, qos=1, retain=True)
            
        except Exception as e:
            print(f"Error publishing simulator status: {e}")
    
    def _on_connect(self, client, userdata, flags, rc, properties=None):
        """MQTT连接回调"""
        if rc == 0:
            self.is_connected = True
            print(f"Connected to MQTT broker with result code {rc}")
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
            
            print(f"Received MQTT message - Topic: {topic}, Payload: {payload}")
            
            # 调用命令处理回调
            if self.command_callback:
                try:
                    self.command_callback(topic, payload)
                except Exception as e:
                    print(f"Error in command callback: {e}")
            else:
                print("No command callback registered")
                
        except Exception as e:
            print(f"Error processing MQTT message: {e}")
    
    def _on_publish(self, client, userdata, mid, reason_code=None, properties=None):
        """MQTT发布回调"""
        # print(f"Message published with mid: {mid}")
        pass
    
    def _on_subscribe(self, client, userdata, mid, reason_code_list, properties=None):
        """MQTT订阅回调"""
        print(f"Subscription confirmed with mid: {mid}")
    
    def get_statistics(self) -> Dict[str, Any]:
        """获取MQTT客户端统计信息"""
        return {
            "connected": self.is_connected,
            "client_id": self.client_id,
            "broker": f"{self.broker_host}:{self.broker_port}",
            "message_count": self.message_count,
            "error_count": self.error_count
        }