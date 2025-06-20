import socket
import paho.mqtt.client as mqtt
import time

# MQTT Broker 配置
MQTT_BROKER = "localhost"
MQTT_PORT = 1883
MQTT_TOPIC_LIGHT = "home/light"
MQTT_TOPIC_AC = "home/air_conditioner"

class Device:
    def __init__(self, name, initial_status):
        self.name = name
        self.status = initial_status

    def toggle(self):
        self.status = not self.status
        print(f"[{self.name}] 状态: {'开启' if self.status else '关闭'}")

class AirConditioner(Device):
    def __init__(self, name, initial_status, initial_temp):
        super().__init__(name, initial_status)
        self.temperature = initial_temp

    def set_temperature(self, temp):
        self.temperature = temp
        print(f"[{self.name}] 温度设置为: {self.temperature}°C")

    def toggle(self):
        super().toggle()
        if self.status:
            print(f"[{self.name}] 当前温度: {self.temperature}°C")

# 模拟设备实例
light = Device('智能灯', False)
air_conditioner = AirConditioner('空调', False, 26)

# MQTT 客户端回调函数
def on_connect(client, userdata, flags, rc):
    print(f"连接到 MQTT Broker, 返回码: {rc}")
    if rc == 0:
        client.subscribe(MQTT_TOPIC_LIGHT)
        client.subscribe(MQTT_TOPIC_AC)
        print(f"已订阅主题: {MQTT_TOPIC_LIGHT} 和 {MQTT_TOPIC_AC}")
    else:
        print("连接失败")

def on_message(client, userdata, msg):
    print(f"收到主题: {msg.topic} 消息: {msg.payload.decode()}")
    command = msg.payload.decode().strip()

    if msg.topic == MQTT_TOPIC_LIGHT:
        if command == 'ON':
            if not light.status:
                light.toggle()
        elif command == 'OFF':
            if light.status:
                light.toggle()
    elif msg.topic == MQTT_TOPIC_AC:
        if command == 'ON':
            if not air_conditioner.status:
                air_conditioner.toggle()
        elif command == 'OFF':
            if air_conditioner.status:
                air_conditioner.toggle()
        elif command.startswith('SET_TEMP:'):
            try:
                temp = int(command.split(':')[1])
                air_conditioner.set_temperature(temp)
            except ValueError:
                print("无效的温度值")

def start_mqtt_client():
    client = mqtt.Client()
    client.on_connect = on_connect
    client.on_message = on_message

    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.loop_forever()
    except Exception as e:
        print(f"MQTT 连接错误: {e}")

if __name__ == '__main__':
    start_mqtt_client()