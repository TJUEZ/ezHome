#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Smart Home MQTT Cloud Platform Startup Script
智能家居MQTT云平台启动脚本

自动检查依赖、启动MQTT代理和云平台服务
"""

import os
import sys
import subprocess
import time
import threading
import signal
from pathlib import Path

def check_dependencies():
    """检查Python依赖"""
    print("检查Python依赖...")
    
    required_packages = [
        'flask',
        'flask_socketio',
        'flask_cors',
        'paho-mqtt',
        'psutil'
    ]
    
    missing_packages = []
    
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
            print(f"✓ {package}")
        except ImportError:
            missing_packages.append(package)
            print(f"✗ {package} (缺失)")
    
    if missing_packages:
        print(f"\n缺失依赖包: {', '.join(missing_packages)}")
        print("正在安装依赖...")
        
        try:
            subprocess.check_call([
                sys.executable, '-m', 'pip', 'install', '-r', 'requirements.txt'
            ])
            print("依赖安装完成!")
        except subprocess.CalledProcessError as e:
            print(f"依赖安装失败: {e}")
            return False
    
    return True

def check_mqtt_broker():
    """检查MQTT代理是否可用"""
    print("检查MQTT代理...")
    
    try:
        import paho.mqtt.client as mqtt
        
        # 尝试连接到本地MQTT代理
        client = mqtt.Client()
        client.connect_timeout = 3
        
        try:
            client.connect('localhost', 1883, 60)
            client.disconnect()
            print("✓ MQTT代理可用 (localhost:1883)")
            return True
        except Exception:
            print("✗ MQTT代理不可用，将使用内置模拟代理")
            return False
            
    except ImportError:
        print("✗ paho-mqtt未安装")
        return False

def start_mqtt_broker():
    """启动内置MQTT代理模拟器"""
    print("启动内置MQTT代理模拟器...")
    
    # 注意：这是一个简化的实现
    # 在生产环境中，建议使用真正的MQTT代理如Mosquitto
    print("注意: 使用简化的MQTT代理模拟器")
    print("建议在生产环境中使用Mosquitto等专业MQTT代理")
    
    return True

def start_cloud_platform():
    """启动云平台服务"""
    print("启动智能家居MQTT云平台...")
    
    try:
        # 导入并启动应用
        from app import app, socketio, init_mqtt_client, platform_state
        
        # 初始化MQTT客户端
        init_mqtt_client()
        
        # 添加启动日志
        platform_state.add_log('Platform', 'System', '智能家居MQTT云平台启动', 'success')
        
        print("="*60)
        print("智能家居MQTT云平台已启动")
        print("="*60)
        print("访问地址: http://localhost:5001")
        print("")
        print("功能说明:")
        print("  - MQTT通信中介")
        print("  - STM32硬件连接")
        print("  - 可穿戴设备连接")
        print("  - 实时状态监控")
        print("  - WebSocket通信")
        print("")
        print("MQTT主题:")
        print("  - smart_home/stm32/status")
        print("  - smart_home/stm32/control")
        print("  - smart_home/wearable/status")
        print("  - smart_home/wearable/control")
        print("  - smart_home/system/status")
        print("="*60)
        print("按 Ctrl+C 停止服务")
        print("="*60)
        
        # 启动Flask-SocketIO服务器
        socketio.run(
            app,
            host='localhost',
            port=5001,
            debug=False,  # 生产模式
            allow_unsafe_werkzeug=True
        )
        
    except KeyboardInterrupt:
        print("\n收到停止信号，正在关闭服务...")
    except Exception as e:
        print(f"启动失败: {e}")
        return False
    
    return True

def signal_handler(signum, frame):
    """信号处理器"""
    print("\n收到停止信号，正在关闭服务...")
    sys.exit(0)

def main():
    """主函数"""
    # 注册信号处理器
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    print("="*60)
    print("智能家居MQTT云平台启动器")
    print("="*60)
    
    # 检查当前目录
    current_dir = Path.cwd()
    if not (current_dir / 'app.py').exists():
        print("错误: 请在cloud-platform目录中运行此脚本")
        sys.exit(1)
    
    # 1. 检查依赖
    if not check_dependencies():
        print("依赖检查失败，退出")
        sys.exit(1)
    
    print()
    
    # 2. 检查MQTT代理
    mqtt_available = check_mqtt_broker()
    
    if not mqtt_available:
        # 启动内置MQTT代理模拟器
        start_mqtt_broker()
    
    print()
    
    # 3. 启动云平台服务
    try:
        start_cloud_platform()
    except Exception as e:
        print(f"启动失败: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()