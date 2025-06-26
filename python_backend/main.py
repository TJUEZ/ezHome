from flask import Flask, jsonify, request
from flask_cors import CORS
import time
import paho.mqtt.client as mqtt
import threading
import json

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# In-memory database for simulation
simulated_devices = {
    "light-1": {
        "id": "light-1",
        "name": "客厅灯",
        "device_type": "light",
        "status": False,
        "last_updated": int(time.time())
    },
    "light-2": {
        "id": "light-2",
        "name": "卧室灯",
        "device_type": "light",
        "status": False,
        "last_updated": int(time.time())
    },
    "ac-1": {
        "id": "ac-1",
        "name": "主卧空调",
        "device_type": "air_conditioner",
        "status": False,
        "value": 24,
        "last_updated": int(time.time())
    }
}

@app.route('/api/devices', methods=['GET'])
def get_devices():
    """Returns the current status of all devices."""
    # In a real application, you would get this from the STM32 simulator
    return jsonify(list(simulated_devices.values()))

@app.route('/api/control', methods=['POST'])
def control_device():
    """Controls a device based on the provided action."""
    data = request.get_json()
    print(f"[API /control] Received data: {data}")
    device_id = data.get('deviceId')
    action = data.get('action')
    value = data.get('value')

    if not device_id or device_id not in simulated_devices:
        return jsonify({"error": "Device not found"}), 404

    device = simulated_devices[device_id]

    topic = None
    payload = None

    if device['device_type'] == 'light':
        if device_id == 'light-1':
            topic = "home/light1"
        elif device_id == 'light-2':
            topic = "home/light2"
        if action.lower() == 'toggle':
            payload = 'TOGGLE'
    elif device['device_type'] == 'air_conditioner':
        topic = "home/air_conditioner"
        if action.lower() == 'toggle':
            payload = 'TOGGLE'
        elif action.lower() == 'set_temperature':
            payload = f'SET_TEMP:{value}'

    if topic and payload:
        mqtt_client.publish(topic, payload)
        print(f"[Control] Published to {topic}: {payload}")
        # We don't update the state here directly anymore.
        # The state will be updated via the MQTT on_message callback when the simulator reports back.
        return jsonify({"status": "command sent"})
    else:
        return jsonify({"error": "Invalid action or device type"}), 400

# --- MQTT Client Setup ---
MQTT_BROKER = "broker.emqx.io"
MQTT_PORT = 1883
MQTT_TOPIC_LIGHT_1 = "home/light1"
MQTT_TOPIC_LIGHT_2 = "home/light2"
MQTT_TOPIC_AC = "home/air_conditioner"
MQTT_TOPIC_LIGHT_1_STATUS = "home/light1/status"
MQTT_TOPIC_LIGHT_2_STATUS = "home/light2/status"
MQTT_TOPIC_AC_STATUS = "home/air_conditioner/status"

mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)

def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print("Connected to MQTT Broker!")
        client.subscribe(MQTT_TOPIC_LIGHT_1_STATUS)
        client.subscribe(MQTT_TOPIC_LIGHT_2_STATUS)
        client.subscribe(MQTT_TOPIC_AC_STATUS)
        print(f"Subscribed to {MQTT_TOPIC_LIGHT_1_STATUS}, {MQTT_TOPIC_LIGHT_2_STATUS} and {MQTT_TOPIC_AC_STATUS}")
    else:
        print(f"Failed to connect, return code {rc}\n")

def on_message(client, userdata, msg):
    print(f"Received message from topic {msg.topic}: {msg.payload.decode()}")
    payload = msg.payload.decode()
    device_id = None
    if msg.topic == MQTT_TOPIC_LIGHT_1_STATUS:
        device_id = "light-1"
        if payload == "ON":
            simulated_devices[device_id]['status'] = True
        else:
            simulated_devices[device_id]['status'] = False
    elif msg.topic == MQTT_TOPIC_LIGHT_2_STATUS:
        device_id = "light-2"
        if payload == "ON":
            simulated_devices[device_id]['status'] = True
        else:
            simulated_devices[device_id]['status'] = False
    elif msg.topic == MQTT_TOPIC_AC_STATUS:
        device_id = "ac-1"
        parts = payload.split(':')
        if len(parts) == 2:
            status_str, temp_str = parts
            if status_str == "ON":
                simulated_devices[device_id]['status'] = True
            else:
                simulated_devices[device_id]['status'] = False
            simulated_devices[device_id]['value'] = int(temp_str)

    if device_id:
        simulated_devices[device_id]['last_updated'] = int(time.time())
        print(f"Updated device {device_id} with new state: {simulated_devices[device_id]}")

def mqtt_listener(client):
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect(MQTT_BROKER, MQTT_PORT, 60)
    client.loop_forever()

if __name__ == '__main__':
    # Start MQTT listener in a background thread
    mqtt_thread = threading.Thread(target=mqtt_listener, args=(mqtt_client,), daemon=True)
    mqtt_thread.start()

    # Start Flask app
    app.run(host='0.0.0.0', port=5000, debug=False)