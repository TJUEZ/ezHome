"""
灯光设备模拟器
模拟智能灯的行为和状态
"""

import time
import threading
from datetime import datetime
from typing import Dict, Any, Optional

class LightSimulator:
    """智能灯模拟器"""
    
    def __init__(self, device_id: str, name: str, room_id: str, room_name: str):
        self.device_id = device_id
        self.name = name
        self.room_id = room_id
        self.room_name = room_name
        self.device_type = "light"
        
        # 设备状态
        self.power = False
        self.brightness = 100  # 0-100
        self.color = "#FFFFFF"  # RGB颜色
        self.online = True
        self.last_updated: Optional[datetime] = None
        
        # 运行状态
        self.running = False
        self.simulation_thread: Optional[threading.Thread] = None
        
        print(f"Light simulator initialized: {self.device_id} - {self.name}")
    
    def start(self):
        """启动设备模拟"""
        if not self.running:
            self.running = True
            self.online = True
            self.last_updated = datetime.now()
            
            # 启动模拟线程
            self.simulation_thread = threading.Thread(target=self._simulation_loop, daemon=True)
            self.simulation_thread.start()
            
            print(f"Light simulator started: {self.device_id}")
    
    def stop(self):
        """停止设备模拟"""
        self.running = False
        self.online = False
        
        if self.simulation_thread:
            self.simulation_thread.join(timeout=1)
        
        print(f"Light simulator stopped: {self.device_id}")
    
    def execute_command(self, command: str) -> bool:
        """执行控制命令"""
        try:
            command = command.strip().upper()
            
            if command == "ON":
                self.power = True
                print(f"[{self.device_id}] Light turned ON")
                
            elif command == "OFF":
                self.power = False
                print(f"[{self.device_id}] Light turned OFF")
                
            elif command == "TOGGLE":
                self.power = not self.power
                status = "ON" if self.power else "OFF"
                print(f"[{self.device_id}] Light toggled to {status}")
                
            elif command.startswith("BRIGHTNESS:"):
                try:
                    brightness = int(command.split(":")[1])
                    if 0 <= brightness <= 100:
                        self.brightness = brightness
                        print(f"[{self.device_id}] Brightness set to {brightness}%")
                    else:
                        print(f"[{self.device_id}] Invalid brightness value: {brightness}")
                        return False
                except (ValueError, IndexError):
                    print(f"[{self.device_id}] Invalid brightness command: {command}")
                    return False
                    
            elif command.startswith("COLOR:"):
                try:
                    color = command.split(":", 1)[1]
                    if color.startswith("#") and len(color) == 7:
                        self.color = color
                        print(f"[{self.device_id}] Color set to {color}")
                    else:
                        print(f"[{self.device_id}] Invalid color format: {color}")
                        return False
                except IndexError:
                    print(f"[{self.device_id}] Invalid color command: {command}")
                    return False
            else:
                print(f"[{self.device_id}] Unknown command: {command}")
                return False
            
            self.last_updated = datetime.now()
            return True
            
        except Exception as e:
            print(f"[{self.device_id}] Error executing command '{command}': {e}")
            return False
    
    def get_status(self) -> str:
        """获取设备状态字符串（MQTT格式）"""
        return "ON" if self.power else "OFF"
    
    def get_properties(self) -> Dict[str, Any]:
        """获取设备属性"""
        return {
            "power": self.power,
            "brightness": self.brightness,
            "color": self.color,
            "online": self.online,
            "device_type": self.device_type
        }
    
    def get_full_status(self) -> Dict[str, Any]:
        """获取完整设备状态"""
        return {
            "device_id": self.device_id,
            "name": self.name,
            "room_id": self.room_id,
            "room_name": self.room_name,
            "device_type": self.device_type,
            "online": self.online,
            "power": self.power,
            "properties": {
                "brightness": self.brightness,
                "color": self.color
            },
            "capabilities": ["power", "brightness", "color"],
            "last_updated": self.last_updated.isoformat() if self.last_updated else None
        }
    
    def _simulation_loop(self):
        """设备模拟循环"""
        while self.running:
            try:
                # 模拟设备正常运行
                # 这里可以添加更复杂的模拟逻辑，比如：
                # - 模拟功耗变化
                # - 模拟设备老化
                # - 模拟网络延迟
                # - 模拟偶发故障
                
                # 每30秒更新一次在线状态
                if self.online:
                    self.last_updated = datetime.now()
                
                time.sleep(30)
                
            except Exception as e:
                print(f"[{self.device_id}] Error in simulation loop: {e}")
                time.sleep(5)
    
    def simulate_failure(self, duration: int = 60):
        """模拟设备故障"""
        def failure_thread():
            print(f"[{self.device_id}] Simulating device failure for {duration} seconds")
            self.online = False
            time.sleep(duration)
            self.online = True
            print(f"[{self.device_id}] Device recovered from failure")
        
        thread = threading.Thread(target=failure_thread, daemon=True)
        thread.start()
    
    def __str__(self):
        return f"LightSimulator({self.device_id}, {self.name}, power={self.power}, brightness={self.brightness}%)"
    
    def __repr__(self):
        return self.__str__()