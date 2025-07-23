#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Simple MQTT Broker for Development
开发用简单MQTT代理服务器

用于本地测试STM32和可穿戴设备的MQTT通信
"""

import logging
import signal
import sys
from threading import Thread
import time

try:
    import paho.mqtt.client as mqtt
except ImportError:
    print("请安装paho-mqtt: pip install paho-mqtt")
    sys.exit(1)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class SimpleMQTTBroker:
    """
    简单的MQTT代理模拟器
    用于开发和测试环境
    """
    
    def __init__(self, host='localhost', port=1883):
        self.host = host
        self.port = port
        self.running = False
        self.clients = {}
        
        # 主题订阅管理
        self.subscriptions = {}
        
        # 消息存储（用于持久化）
        self.retained_messages = {}
        
        logger.info(f"MQTT Broker initialized on {host}:{port}")
    
    def start(self):
        """启动MQTT代理"""
        self.running = True
        logger.info("Starting MQTT Broker...")
        
        # 在实际应用中，这里应该实现真正的MQTT代理逻辑
        # 为了简化，我们使用一个简单的消息转发机制
        
        try:
            while self.running:
                time.sleep(1)
                # 这里可以添加心跳检测、连接管理等逻辑
                
        except KeyboardInterrupt:
            logger.info("Received interrupt signal")
        finally:
            self.stop()
    
    def stop(self):
        """停止MQTT代理"""
        self.running = False
        logger.info("MQTT Broker stopped")
    
    def handle_client_connect(self, client_id):
        """处理客户端连接"""
        self.clients[client_id] = {
            'connected_at': time.time(),
            'subscriptions': set()
        }
        logger.info(f"Client {client_id} connected")
    
    def handle_client_disconnect(self, client_id):
        """处理客户端断开连接"""
        if client_id in self.clients:
            del self.clients[client_id]
        logger.info(f"Client {client_id} disconnected")
    
    def handle_subscribe(self, client_id, topic):
        """处理订阅请求"""
        if topic not in self.subscriptions:
            self.subscriptions[topic] = set()
        
        self.subscriptions[topic].add(client_id)
        
        if client_id in self.clients:
            self.clients[client_id]['subscriptions'].add(topic)
        
        logger.info(f"Client {client_id} subscribed to {topic}")
    
    def handle_publish(self, client_id, topic, payload, retain=False):
        """处理发布消息"""
        logger.info(f"Message from {client_id} to {topic}: {payload}")
        
        # 存储保留消息
        if retain:
            self.retained_messages[topic] = payload
        
        # 转发消息给订阅者
        if topic in self.subscriptions:
            for subscriber in self.subscriptions[topic]:
                if subscriber != client_id:  # 不发送给发布者自己
                    self.deliver_message(subscriber, topic, payload)
    
    def deliver_message(self, client_id, topic, payload):
        """投递消息给客户端"""
        logger.info(f"Delivering message to {client_id}: {topic} -> {payload}")
        # 在实际实现中，这里会通过网络发送消息给客户端

def signal_handler(signum, frame):
    """信号处理器"""
    logger.info("Received signal to terminate")
    sys.exit(0)

def main():
    """主函数"""
    # 注册信号处理器
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # 创建并启动MQTT代理
    broker = SimpleMQTTBroker()
    
    try:
        logger.info("="*50)
        logger.info("Smart Home MQTT Broker")
        logger.info("="*50)
        logger.info("Press Ctrl+C to stop")
        logger.info("")
        logger.info("MQTT Topics:")
        logger.info("  - smart_home/stm32/status")
        logger.info("  - smart_home/stm32/control")
        logger.info("  - smart_home/wearable/status")
        logger.info("  - smart_home/wearable/control")
        logger.info("  - smart_home/system/status")
        logger.info("="*50)
        
        broker.start()
        
    except Exception as e:
        logger.error(f"Error starting MQTT broker: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()