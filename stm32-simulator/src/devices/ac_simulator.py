"""
空调设备模拟器
模拟智能空调的行为和状态
"""

import time
import threading
from datetime import datetime
from typing import Dict, Any, Optional

class AirConditionerSimulator:
    """智能空调模拟器"""
    
    def __init__(self, device_id: str, name: str, room_id: str, room_name: str):
        self.device_id = device_id
        self.name = name
        self.room_id = room_id
        self.room_name = room_name
        self.device_type = "air_conditioner"
        
        # 设备状态
        self.power = False
        self.target_temperature = 24.0  # 目标温度
        self.current_temperature = 26.0  # 当前温度
        self.mode = "cool"  # cool, heat, fan, dry, auto
        self.fan_speed = "auto"  # low, medium, high, auto
        self.online = True
        self.last_updated: Optional[datetime] = None
        
        # 运行状态
        self.running = False
        self.simulation_thread: Optional[threading.Thread] = None
        
        print(f"AC simulator initialized: {self.device_id} - {self.name}")
    
    def start(self):
        """启动设备模拟"""
        if not self.running:
            self.running = True
            self.online = True
            self.last_updated = datetime.now()
            
            # 启动模拟线程
            self.simulation_thread = threading.Thread(target=self._simulation_loop, daemon=True)
            self.simulation_thread.start()
            
            print(f"AC simulator started: {self.device_id}")
    
    def stop(self):
        """停止设备模拟"""
        self.running = False
        self.online = False
        
        if self.simulation_thread:
            self.simulation_thread.join(timeout=1)
        
        print(f"AC simulator stopped: {self.device_id}")
    
    def execute_command(self, command: str) -> bool:
        """执行控制命令"""
        try:
            command = command.strip().upper()
            
            if command == "ON":
                self.power = True
                print(f"[{self.device_id}] AC turned ON")
                
            elif command == "OFF":
                self.power = False
                print(f"[{self.device_id}] AC turned OFF")
                
            elif command == "TOGGLE":
                self.power = not self.power
                status = "ON" if self.power else "OFF"
                print(f"[{self.device_id}] AC toggled to {status}")
                
            elif command.startswith("SET_TEMP:"):
                try:
                    temp = float(command.split(":")[1])
                    if 16.0 <= temp <= 30.0:
                        self.target_temperature = temp
                        print(f"[{self.device_id}] Target temperature set to {temp}°C")
                    else:
                        print(f"[{self.device_id}] Invalid temperature: {temp}°C (range: 16-30)")
                        return False
                except (ValueError, IndexError):
                    print(f"[{self.device_id}] Invalid temperature command: {command}")
                    return False
                    
            elif command.startswith("MODE:"):
                try:
                    mode = command.split(":")[1].lower()
                    if mode in ["cool", "heat", "fan", "dry", "auto"]:
                        self.mode = mode
                        print(f"[{self.device_id}] Mode set to {mode}")
                    else:
                        print(f"[{self.device_id}] Invalid mode: {mode}")
                        return False
                except IndexError:
                    print(f"[{self.device_id}] Invalid mode command: {command}")
                    return False
                    
            elif command.startswith("FAN:"):
                try:
                    fan_speed = command.split(":")[1].lower()
                    if fan_speed in ["low", "medium", "high", "auto"]:
                        self.fan_speed = fan_speed
                        print(f"[{self.device_id}] Fan speed set to {fan_speed}")
                    else:
                        print(f"[{self.device_id}] Invalid fan speed: {fan_speed}")
                        return False
                except IndexError:
                    print(f"[{self.device_id}] Invalid fan command: {command}")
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
        status = "ON" if self.power else "OFF"
        return f"{status}:{self.target_temperature}"
    
    def get_properties(self) -> Dict[str, Any]:
        """获取设备属性"""
        return {
            "power": self.power,
            "target_temperature": self.target_temperature,
            "current_temperature": self.current_temperature,
            "mode": self.mode,
            "fan_speed": self.fan_speed,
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
                "target_temperature": self.target_temperature,
                "current_temperature": self.current_temperature,
                "mode": self.mode,
                "fan_speed": self.fan_speed
            },
            "capabilities": ["power", "temperature", "mode", "fan_speed"],
            "last_updated": self.last_updated.isoformat() if self.last_updated else None
        }
    
    def _simulation_loop(self):
        """设备模拟循环"""
        while self.running:
            try:
                # 模拟温度变化
                if self.power and self.online:
                    self._simulate_temperature_control()
                
                # 每30秒更新一次状态
                if self.online:
                    self.last_updated = datetime.now()
                
                time.sleep(30)
                
            except Exception as e:
                print(f"[{self.device_id}] Error in simulation loop: {e}")
                time.sleep(5)
    
    def _simulate_temperature_control(self):
        """模拟温度控制逻辑"""
        try:
            # 简单的温度控制模拟
            temp_diff = self.target_temperature - self.current_temperature
            
            if self.mode == "cool":
                if temp_diff < 0:  # 需要降温
                    # 根据风速调整降温速度
                    cooling_rate = self._get_cooling_rate()
                    self.current_temperature = max(
                        self.target_temperature,
                        self.current_temperature - cooling_rate
                    )
                elif temp_diff > 1:  # 温度过低，自然回升
                    self.current_temperature = min(
                        self.current_temperature + 0.1,
                        self.target_temperature
                    )
                    
            elif self.mode == "heat":
                if temp_diff > 0:  # 需要升温
                    heating_rate = self._get_heating_rate()
                    self.current_temperature = min(
                        self.target_temperature,
                        self.current_temperature + heating_rate
                    )
                elif temp_diff < -1:  # 温度过高，自然下降
                    self.current_temperature = max(
                        self.current_temperature - 0.1,
                        self.target_temperature
                    )
            
            # 四舍五入到一位小数
            self.current_temperature = round(self.current_temperature, 1)
            
        except Exception as e:
            print(f"[{self.device_id}] Error in temperature simulation: {e}")
    
    def _get_cooling_rate(self) -> float:
        """获取降温速率"""
        base_rate = 0.2
        
        if self.fan_speed == "low":
            return base_rate * 0.5
        elif self.fan_speed == "medium":
            return base_rate * 0.8
        elif self.fan_speed == "high":
            return base_rate * 1.2
        else:  # auto
            # 根据温差自动调节
            temp_diff = abs(self.current_temperature - self.target_temperature)
            if temp_diff > 3:
                return base_rate * 1.2
            elif temp_diff > 1:
                return base_rate * 0.8
            else:
                return base_rate * 0.5
    
    def _get_heating_rate(self) -> float:
        """获取升温速率"""
        base_rate = 0.3
        
        if self.fan_speed == "low":
            return base_rate * 0.5
        elif self.fan_speed == "medium":
            return base_rate * 0.8
        elif self.fan_speed == "high":
            return base_rate * 1.2
        else:  # auto
            temp_diff = abs(self.current_temperature - self.target_temperature)
            if temp_diff > 3:
                return base_rate * 1.2
            elif temp_diff > 1:
                return base_rate * 0.8
            else:
                return base_rate * 0.5
    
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
        return f"ACSimulator({self.device_id}, {self.name}, power={self.power}, temp={self.current_temperature}°C→{self.target_temperature}°C)"
    
    def __repr__(self):
        return self.__str__()