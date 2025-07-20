"""
STM32硬件模拟器主程序
提供可视化的STM32设备模拟和MQTT通信功能
"""

import sys
import os
import time
import json
import threading
from typing import Dict, List, Any, Optional
from datetime import datetime

# 添加核心模块路径
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', 'core'))
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', 'shared'))

# 导入设备模拟器
from devices.light_simulator import LightSimulator
from devices.ac_simulator import AirConditionerSimulator
from protocols.mqtt_client import STM32MQTTClient

class STM32SimulatorManager:
    """STM32模拟器管理器"""
    
    def __init__(self):
        self.devices: Dict[str, Any] = {}
        self.mqtt_client: Optional[STM32MQTTClient] = None
        self.running = False
        
        # 初始化设备
        self._initialize_devices()
        
        # 初始化MQTT客户端
        self._initialize_mqtt()
    
    def _initialize_devices(self):
        """初始化模拟设备"""
        print("Initializing simulated devices...")
        
        # 客厅灯
        light1 = LightSimulator(
            device_id="light-1",
            name="客厅灯",
            room_id="living_room",
            room_name="客厅"
        )
        
        # 卧室灯
        light2 = LightSimulator(
            device_id="light-2", 
            name="卧室灯",
            room_id="bedroom",
            room_name="卧室"
        )
        
        # 主卧空调
        ac1 = AirConditionerSimulator(
            device_id="ac-1",
            name="主卧空调", 
            room_id="master_bedroom",
            room_name="主卧"
        )
        
        self.devices = {
            "light-1": light1,
            "light-2": light2,
            "ac-1": ac1
        }
        
        print(f"Initialized {len(self.devices)} devices")
    
    def _initialize_mqtt(self):
        """初始化MQTT客户端"""
        try:
            self.mqtt_client = STM32MQTTClient(
                broker_host="broker.emqx.io",
                broker_port=1883,
                client_id_prefix="stm32_simulator"
            )
            
            # 设置消息处理回调
            self.mqtt_client.set_command_callback(self._handle_device_command)
            
            print("MQTT client initialized")
            
        except Exception as e:
            print(f"Error initializing MQTT client: {e}")
    
    def start(self):
        """启动模拟器"""
        try:
            print("Starting STM32 Simulator...")
            self.running = True
            
            # 连接MQTT
            if self.mqtt_client:
                if self.mqtt_client.connect():
                    print("Connected to MQTT broker")
                    
                    # 订阅所有设备的命令主题
                    for device in self.devices.values():
                        topic = f"smart_home/{device.room_id}/{device.device_id}/command"
                        self.mqtt_client.subscribe(topic)
                        print(f"Subscribed to: {topic}")
                else:
                    print("Failed to connect to MQTT broker")
            
            # 启动设备模拟
            for device in self.devices.values():
                device.start()
            
            # 启动状态上报任务
            self._start_status_reporting()
            
            print("STM32 Simulator started successfully")
            print("Available devices:")
            for device_id, device in self.devices.items():
                print(f"  - {device_id}: {device.name} ({device.room_name})")
            
            return True
            
        except Exception as e:
            print(f"Error starting simulator: {e}")
            return False
    
    def stop(self):
        """停止模拟器"""
        try:
            print("Stopping STM32 Simulator...")
            self.running = False
            
            # 停止所有设备
            for device in self.devices.values():
                device.stop()
            
            # 断开MQTT连接
            if self.mqtt_client:
                self.mqtt_client.disconnect()
            
            print("STM32 Simulator stopped")
            
        except Exception as e:
            print(f"Error stopping simulator: {e}")
    
    def _handle_device_command(self, topic: str, payload: str):
        """处理设备控制命令"""
        try:
            print(f"Received command - Topic: {topic}, Payload: {payload}")
            
            # 解析主题获取设备信息
            parts = topic.split('/')
            if len(parts) >= 3:
                room_id = parts[1]
                device_id = parts[2]
                
                # 查找对应的设备
                device = self.devices.get(device_id)
                if device:
                    # 执行命令
                    success = device.execute_command(payload)
                    
                    if success:
                        print(f"Command executed successfully on {device_id}")
                        
                        # 立即上报状态
                        self._report_device_status(device)
                    else:
                        print(f"Failed to execute command on {device_id}")
                else:
                    print(f"Device not found: {device_id}")
            
        except Exception as e:
            print(f"Error handling device command: {e}")
    
    def _start_status_reporting(self):
        """启动状态上报任务"""
        def status_reporting_thread():
            while self.running:
                try:
                    # 每60秒上报一次所有设备状态
                    for device in self.devices.values():
                        self._report_device_status(device)
                    
                    time.sleep(60)
                    
                except Exception as e:
                    print(f"Error in status reporting: {e}")
                    time.sleep(5)
        
        thread = threading.Thread(target=status_reporting_thread, daemon=True)
        thread.start()
        print("Status reporting thread started")
    
    def _report_device_status(self, device):
        """上报设备状态"""
        try:
            if not self.mqtt_client or not self.mqtt_client.is_connected:
                return
            
            # 构建状态主题
            status_topic = f"smart_home/{device.room_id}/{device.device_id}/status"
            
            # 获取设备状态
            status = device.get_status()
            
            # 发布状态
            success = self.mqtt_client.publish(status_topic, status, qos=0, retain=True)
            
            if success:
                print(f"Status reported for {device.device_id}: {status}")
            else:
                print(f"Failed to report status for {device.device_id}")
                
        except Exception as e:
            print(f"Error reporting device status: {e}")
    
    def get_device_status(self, device_id: str) -> Optional[Dict[str, Any]]:
        """获取设备状态"""
        device = self.devices.get(device_id)
        if device:
            return {
                "id": device.device_id,
                "name": device.name,
                "room": device.room_name,
                "type": device.device_type,
                "status": device.get_status(),
                "properties": device.get_properties(),
                "last_updated": device.last_updated.isoformat() if device.last_updated else None
            }
        return None
    
    def get_all_devices_status(self) -> List[Dict[str, Any]]:
        """获取所有设备状态"""
        status_list = []
        for device_id in self.devices:
            status = self.get_device_status(device_id)
            if status:
                status_list.append(status)
        return status_list
    
    def execute_device_command(self, device_id: str, command: str) -> bool:
        """直接执行设备命令（用于测试）"""
        device = self.devices.get(device_id)
        if device:
            return device.execute_command(command)
        return False

def main():
    """主函数"""
    print("=" * 50)
    print("STM32 Smart Home Device Simulator v2.0")
    print("=" * 50)
    
    # 创建模拟器管理器
    simulator = STM32SimulatorManager()
    
    try:
        # 启动模拟器
        if simulator.start():
            print("\nSimulator is running...")
            print("Press Ctrl+C to stop")
            
            # 保持运行
            while True:
                time.sleep(1)
                
        else:
            print("Failed to start simulator")
            return 1
            
    except KeyboardInterrupt:
        print("\nReceived interrupt signal")
    except Exception as e:
        print(f"Unexpected error: {e}")
    finally:
        simulator.stop()
        print("Simulator shutdown complete")
    
    return 0

if __name__ == "__main__":
    exit(main())