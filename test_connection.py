#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import requests
import json
import time

def test_backend_api():
    """测试后端API连接"""
    print("=== 测试后端API连接 ===")
    try:
        response = requests.get('http://127.0.0.1:5000/api/devices', timeout=5)
        if response.status_code == 200:
            devices = response.json()
            print(f"✓ 后端API连接正常，获取到 {len(devices)} 个设备")
            for device in devices:
                print(f"  - {device['name']} ({device['id']}): {'开启' if device['status'] else '关闭'}")
            return True
        else:
            print(f"✗ 后端API响应错误: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("✗ 无法连接到后端API (http://127.0.0.1:5000)")
        return False
    except Exception as e:
        print(f"✗ 后端API测试失败: {e}")
        return False

def test_device_control():
    """测试设备控制功能"""
    print("\n=== 测试设备控制功能 ===")
    try:
        # 测试控制客厅灯
        control_data = {
            'deviceId': 'light-1',
            'action': 'toggle'
        }
        response = requests.post('http://127.0.0.1:5000/api/control', 
                               json=control_data, timeout=5)
        if response.status_code == 200:
            result = response.json()
            print(f"✓ 设备控制命令发送成功: {result}")
            
            # 等待一下再检查状态
            time.sleep(2)
            devices_response = requests.get('http://127.0.0.1:5000/api/devices')
            if devices_response.status_code == 200:
                devices = devices_response.json()
                light1 = next((d for d in devices if d['id'] == 'light-1'), None)
                if light1:
                    print(f"  客厅灯当前状态: {'开启' if light1['status'] else '关闭'}")
            return True
        else:
            print(f"✗ 设备控制失败: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"✗ 设备控制测试失败: {e}")
        return False

def main():
    print("智能家居系统连接测试")
    print("=" * 40)
    
    # 测试后端API
    api_ok = test_backend_api()
    
    if api_ok:
        # 测试设备控制
        control_ok = test_device_control()
        
        if control_ok:
            print("\n🎉 所有测试通过！系统运行正常。")
        else:
            print("\n⚠️  设备控制功能有问题，请检查MQTT连接。")
    else:
        print("\n❌ 后端服务未启动或无法访问。")
    
    print("\n测试完成。")

if __name__ == '__main__':
    main()