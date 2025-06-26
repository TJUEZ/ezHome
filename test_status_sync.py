#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
测试设备状态同步功能
"""

import asyncio
import websockets
import json
import time

async def test_device_control():
    """测试设备控制和状态同步"""
    uri = "ws://localhost:8766"
    
    try:
        async with websockets.connect(uri) as websocket:
            print("✅ WebSocket连接成功")
            
            # 接收初始数据
            initial_data = await websocket.recv()
            print(f"📥 接收到初始数据: {json.loads(initial_data)['type']}")
            
            # 测试设备控制命令
            test_commands = [
                {"type": "device_command", "device_id": "ac_001", "action": "toggle"},
                {"type": "device_command", "device_id": "ac_001", "action": "set_temperature", "value": "24"},
            ]
            
            for cmd in test_commands:
                print(f"\n🔧 发送控制命令: {cmd}")
                await websocket.send(json.dumps(cmd))
                
                # 等待状态更新
                try:
                    response = await asyncio.wait_for(websocket.recv(), timeout=3.0)
                    response_data = json.loads(response)
                    print(f"📨 收到响应: {response_data['type']}")
                    
                    if response_data['type'] == 'device_status_update':
                        devices = response_data.get('data', {}).get('devices', [])
                        for device in devices:
                            if device['id'] == cmd['device_id']:
                                print(f"✅ 设备 {device['id']} 状态已更新: {device['status']}")
                                if 'temperature' in device:
                                    print(f"🌡️  温度: {device['temperature']}°C")
                                break
                except asyncio.TimeoutError:
                    print("⚠️  未收到状态更新响应")
                
                await asyncio.sleep(1)
            
            print("\n✅ 测试完成")
            
    except Exception as e:
        print(f"❌ 测试失败: {e}")

if __name__ == "__main__":
    print("🧪 开始测试设备状态同步功能...")
    asyncio.run(test_device_control())