"""
设备管理服务
实现统一的设备注册、控制和状态管理功能
"""

import time
import json
from typing import Dict, List, Optional, Any
from datetime import datetime
import sys
import os

# 添加核心模块路径
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'core'))

from dataclasses import dataclass, asdict
from enum import Enum

class DeviceType(Enum):
    LIGHT = "light"
    AIR_CONDITIONER = "air_conditioner"
    AC = "ac"
    FAN = "fan"
    CURTAIN = "curtain"
    SOCKET = "socket"

class ConnectionType(Enum):
    MQTT = "mqtt"
    BLUETOOTH = "bluetooth"
    WIFI = "wifi"
    WEBSOCKET = "websocket"

@dataclass
class DeviceStatus:
    online: bool
    power: bool
    properties: Dict[str, Any]
    last_seen: datetime
    error_code: Optional[str] = None
    error_message: Optional[str] = None

@dataclass
class DeviceInfo:
    id: str
    name: str
    type: DeviceType
    room: str
    room_id: str
    capabilities: List[str]
    status: DeviceStatus
    connection_type: ConnectionType
    metadata: Optional[Dict[str, Any]] = None

@dataclass
class DeviceCommand:
    device_id: str
    action: str
    value: Optional[Any] = None
    timestamp: float = None
    source: str = "api"
    priority: int = 2  # 1=low, 2=normal, 3=high, 4=emergency
    
    def __post_init__(self):
        if self.timestamp is None:
            self.timestamp = time.time()

@dataclass
class CommandResult:
    success: bool
    device_id: str
    command: DeviceCommand
    executed_at: datetime
    response_time: float
    error: Optional[str] = None
    new_status: Optional[DeviceStatus] = None

class DeviceManager:
    """统一设备管理器"""
    
    def __init__(self):
        self.devices: Dict[str, DeviceInfo] = {}
        self.device_callbacks = []
        self.status_callbacks = []
        self.connection_callbacks = []
        
        # 初始化模拟设备数据
        self._initialize_simulated_devices()
    
    def _initialize_simulated_devices(self):
        """初始化模拟设备数据"""
        current_time = datetime.now()
        
        # 客厅灯
        light1_status = DeviceStatus(
            online=True,
            power=False,
            properties={"brightness": 100, "color": "#FFFFFF"},
            last_seen=current_time
        )
        light1 = DeviceInfo(
            id="light-1",
            name="客厅灯",
            type=DeviceType.LIGHT,
            room="客厅",
            room_id="living_room",
            capabilities=["power", "brightness", "color"],
            status=light1_status,
            connection_type=ConnectionType.MQTT
        )
        
        # 卧室灯
        light2_status = DeviceStatus(
            online=True,
            power=False,
            properties={"brightness": 80, "color": "#FFFFFF"},
            last_seen=current_time
        )
        light2 = DeviceInfo(
            id="light-2",
            name="卧室灯",
            type=DeviceType.LIGHT,
            room="卧室",
            room_id="bedroom",
            capabilities=["power", "brightness", "color"],
            status=light2_status,
            connection_type=ConnectionType.MQTT
        )
        
        # 主卧空调
        ac1_status = DeviceStatus(
            online=True,
            power=False,
            properties={"temperature": 24, "mode": "cool", "fan_speed": "auto"},
            last_seen=current_time
        )
        ac1 = DeviceInfo(
            id="ac-1",
            name="主卧空调",
            type=DeviceType.AIR_CONDITIONER,
            room="主卧",
            room_id="master_bedroom",
            capabilities=["power", "temperature", "mode", "fan_speed"],
            status=ac1_status,
            connection_type=ConnectionType.MQTT
        )
        
        self.devices = {
            "light-1": light1,
            "light-2": light2,
            "ac-1": ac1
        }
    
    async def register_device(self, device: DeviceInfo) -> bool:
        """注册新设备"""
        try:
            self.devices[device.id] = device
            
            # 触发设备连接回调
            for callback in self.connection_callbacks:
                try:
                    callback(device.id, True)
                except Exception as e:
                    print(f"Error in connection callback: {e}")
            
            print(f"Device registered: {device.id} - {device.name}")
            return True
        except Exception as e:
            print(f"Error registering device {device.id}: {e}")
            return False
    
    async def unregister_device(self, device_id: str) -> bool:
        """注销设备"""
        try:
            if device_id in self.devices:
                del self.devices[device_id]
                
                # 触发设备断开回调
                for callback in self.connection_callbacks:
                    try:
                        callback(device_id, False)
                    except Exception as e:
                        print(f"Error in disconnection callback: {e}")
                
                print(f"Device unregistered: {device_id}")
                return True
            return False
        except Exception as e:
            print(f"Error unregistering device {device_id}: {e}")
            return False
    
    async def get_device(self, device_id: str) -> Optional[DeviceInfo]:
        """获取设备信息"""
        return self.devices.get(device_id)
    
    async def get_all_devices(self) -> List[DeviceInfo]:
        """获取所有设备"""
        return list(self.devices.values())
    
    async def get_devices_by_room(self, room_id: str) -> List[DeviceInfo]:
        """按房间获取设备"""
        return [device for device in self.devices.values() if device.room_id == room_id]
    
    async def get_devices_by_type(self, device_type: DeviceType) -> List[DeviceInfo]:
        """按类型获取设备"""
        return [device for device in self.devices.values() if device.type == device_type]
    
    async def execute_command(self, command: DeviceCommand) -> CommandResult:
        """执行设备控制命令"""
        start_time = time.time()
        executed_at = datetime.now()
        
        try:
            device = self.devices.get(command.device_id)
            if not device:
                return CommandResult(
                    success=False,
                    device_id=command.device_id,
                    command=command,
                    executed_at=executed_at,
                    response_time=time.time() - start_time,
                    error="Device not found"
                )
            
            # 执行命令逻辑
            success = await self._execute_device_action(device, command)
            
            if success:
                # 更新设备状态
                device.status.last_seen = datetime.now()
                
                # 触发状态变化回调
                for callback in self.status_callbacks:
                    try:
                        callback(command.device_id, device.status)
                    except Exception as e:
                        print(f"Error in status callback: {e}")
            
            return CommandResult(
                success=success,
                device_id=command.device_id,
                command=command,
                executed_at=executed_at,
                response_time=time.time() - start_time,
                new_status=device.status if success else None
            )
            
        except Exception as e:
            return CommandResult(
                success=False,
                device_id=command.device_id,
                command=command,
                executed_at=executed_at,
                response_time=time.time() - start_time,
                error=str(e)
            )
    
    async def execute_batch_commands(self, commands: List[DeviceCommand]) -> List[CommandResult]:
        """批量执行设备控制命令"""
        results = []
        for command in commands:
            result = await self.execute_command(command)
            results.append(result)
        return results
    
    async def _execute_device_action(self, device: DeviceInfo, command: DeviceCommand) -> bool:
        """执行具体的设备动作"""
        try:
            action = command.action.lower()
            
            if action == "toggle":
                # 切换电源状态
                device.status.power = not device.status.power
                device.status.properties["power"] = device.status.power
                
            elif action == "on":
                device.status.power = True
                device.status.properties["power"] = True
                
            elif action == "off":
                device.status.power = False
                device.status.properties["power"] = False
                
            elif action == "set_temperature" and command.value is not None:
                if device.type in [DeviceType.AIR_CONDITIONER, DeviceType.AC]:
                    temp = float(command.value)
                    if 16 <= temp <= 30:
                        device.status.properties["temperature"] = temp
                    else:
                        return False
                else:
                    return False
                    
            elif action == "set_brightness" and command.value is not None:
                if device.type == DeviceType.LIGHT:
                    brightness = int(command.value)
                    if 0 <= brightness <= 100:
                        device.status.properties["brightness"] = brightness
                    else:
                        return False
                else:
                    return False
            else:
                print(f"Unknown action: {action}")
                return False
            
            print(f"Executed {action} on device {device.id}")
            return True
            
        except Exception as e:
            print(f"Error executing action {command.action} on device {device.id}: {e}")
            return False
    
    async def get_device_status(self, device_id: str) -> Optional[DeviceStatus]:
        """获取设备状态"""
        device = self.devices.get(device_id)
        return device.status if device else None
    
    async def update_device_status(self, device_id: str, status_updates: Dict[str, Any]) -> bool:
        """更新设备状态"""
        try:
            device = self.devices.get(device_id)
            if not device:
                return False
            
            # 更新状态属性
            for key, value in status_updates.items():
                if hasattr(device.status, key):
                    setattr(device.status, key, value)
                else:
                    device.status.properties[key] = value
            
            device.status.last_seen = datetime.now()
            
            # 触发状态变化回调
            for callback in self.status_callbacks:
                try:
                    callback(device_id, device.status)
                except Exception as e:
                    print(f"Error in status callback: {e}")
            
            return True
            
        except Exception as e:
            print(f"Error updating device status {device_id}: {e}")
            return False
    
    def on_device_status_changed(self, callback):
        """注册设备状态变化回调"""
        self.status_callbacks.append(callback)
    
    def on_device_connected(self, callback):
        """注册设备连接回调"""
        self.connection_callbacks.append(callback)
    
    def on_device_disconnected(self, callback):
        """注册设备断开回调"""
        self.connection_callbacks.append(callback)
    
    def to_legacy_format(self) -> List[Dict[str, Any]]:
        """转换为旧版API格式，保持兼容性"""
        legacy_devices = []
        for device in self.devices.values():
            legacy_device = {
                "id": device.id,
                "name": device.name,
                "device_type": device.type.value,
                "status": device.status.power,
                "last_updated": int(device.status.last_seen.timestamp())
            }
            
            # 添加特定设备类型的属性
            if device.type in [DeviceType.AIR_CONDITIONER, DeviceType.AC]:
                legacy_device["value"] = device.status.properties.get("temperature", 24)
            
            legacy_devices.append(legacy_device)
        
        return legacy_devices

    # 同步方法版本（为了兼容性）
    def get_device_sync(self, device_id: str) -> Optional[DeviceInfo]:
        """获取设备信息（同步版本）"""
        return self.devices.get(device_id)
    
    def get_all_devices_sync(self) -> List[DeviceInfo]:
        """获取所有设备（同步版本）"""
        return list(self.devices.values())
    
    def execute_command_sync(self, command: DeviceCommand) -> CommandResult:
        """执行设备控制命令（同步版本）"""
        start_time = time.time()
        executed_at = datetime.now()
        
        try:
            device = self.devices.get(command.device_id)
            if not device:
                return CommandResult(
                    success=False,
                    device_id=command.device_id,
                    command=command,
                    executed_at=executed_at,
                    response_time=time.time() - start_time,
                    error="Device not found"
                )
            
            # 执行命令逻辑
            success = self._execute_device_action_sync(device, command)
            
            if success:
                # 更新设备状态
                device.status.last_seen = datetime.now()
                
                # 触发状态变化回调
                for callback in self.status_callbacks:
                    try:
                        callback(command.device_id, device.status)
                    except Exception as e:
                        print(f"Error in status callback: {e}")
            
            return CommandResult(
                success=success,
                device_id=command.device_id,
                command=command,
                executed_at=executed_at,
                response_time=time.time() - start_time,
                new_status=device.status if success else None
            )
            
        except Exception as e:
            return CommandResult(
                success=False,
                device_id=command.device_id,
                command=command,
                executed_at=executed_at,
                response_time=time.time() - start_time,
                error=str(e)
            )
    
    def _execute_device_action_sync(self, device: DeviceInfo, command: DeviceCommand) -> bool:
        """执行具体的设备动作（同步版本）"""
        try:
            action = command.action.lower()
            
            if action == "toggle":
                # 切换电源状态
                device.status.power = not device.status.power
                device.status.properties["power"] = device.status.power
                
            elif action == "on":
                device.status.power = True
                device.status.properties["power"] = True
                
            elif action == "off":
                device.status.power = False
                device.status.properties["power"] = False
                
            elif action == "set_temperature" and command.value is not None:
                if device.type in [DeviceType.AIR_CONDITIONER, DeviceType.AC]:
                    temp = float(command.value)
                    if 16 <= temp <= 30:
                        device.status.properties["temperature"] = temp
                    else:
                        return False
                else:
                    return False
                    
            elif action == "set_brightness" and command.value is not None:
                if device.type == DeviceType.LIGHT:
                    brightness = int(command.value)
                    if 0 <= brightness <= 100:
                        device.status.properties["brightness"] = brightness
                    else:
                        return False
                else:
                    return False
            else:
                print(f"Unknown action: {action}")
                return False
            
            print(f"Executed {action} on device {device.id}")
            return True
            
        except Exception as e:
            print(f"Error executing action {command.action} on device {device.id}: {e}")
            return False

# 全局设备管理器实例
device_manager = DeviceManager()