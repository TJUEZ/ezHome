/**
 * MQTT设备模拟器
 * 模拟STM32智能家电设备，通过MQTT协议与云平台和手环应用通信
 */

import mqtt, { MqttClient } from 'mqtt';

// 设备状态接口
interface DeviceState {
  id: string;
  name: string;
  room: string;
  type: 'light' | 'air_conditioner' | 'curtain' | 'fan' | 'tv' | 'sensor' | 'door' | 'window' | 'camera' | 'outlet';
  status: 'on' | 'off' | 'open' | 'closed';
  parameters: Record<string, any>;
  lastUpdate: number;
  online: boolean;
}

// MQTT消息接口
interface MQTTMessage {
  action: string;
  value?: any;
  timestamp?: number;
  source?: string;
}

// 设备控制命令接口
interface DeviceCommand {
  deviceId: string;
  action: string;
  value?: any;
  room?: string;
}

class MQTTDeviceSimulator {
  private mqttClient: MqttClient | null = null;
  private devices: Map<string, DeviceState> = new Map();
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private statusUpdateInterval: NodeJS.Timeout | null = null;

  // MQTT配置
  private config = {
    broker: 'ws://localhost:8083/mqtt', // WebSocket MQTT broker端口
    clientId: `stm32_simulator_${Date.now()}`,
    username: '',
    password: '',
    keepalive: 60,
    clean: true,
    reconnectPeriod: 3000,
    // WebSocket特定配置
    wsOptions: {
      protocol: 'mqtt'
    }
  };



  constructor() {
    this.initializeDevices();
    console.log('MQTT Device Simulator initialized');
  }

  /**
   * 初始化模拟设备
   */
  private initializeDevices(): void {
    const devices: Omit<DeviceState, 'lastUpdate' | 'online'>[] = [
      {
        id: 'light_001',
        name: '客厅主灯',
        room: 'living_room',
        type: 'light',
        status: 'off',
        parameters: {
          brightness: 50,
          color: '#FFFFFF',
          colorTemp: 4000,
        },
      },
      {
        id: 'light_002',
        name: '卧室台灯',
        room: 'bedroom',
        type: 'light',
        status: 'off',
        parameters: {
          brightness: 30,
          color: '#FFE4B5',
          colorTemp: 3000,
        },
      },
      {
        id: 'ac_001',
        name: '客厅空调',
        room: 'living_room',
        type: 'air_conditioner',
        status: 'off',
        parameters: {
          temperature: 24,
          targetTemp: 24,
          mode: 'cool',
          fanSpeed: 'auto',
          humidity: 55,
        },
      },
      {
        id: 'ac_002',
        name: '卧室空调',
        room: 'bedroom',
        type: 'air_conditioner',
        status: 'off',
        parameters: {
          temperature: 25,
          targetTemp: 25,
          mode: 'cool',
          fanSpeed: 'low',
          humidity: 60,
        },
      },
      {
        id: 'curtain_001',
        name: '客厅窗帘',
        room: 'living_room',
        type: 'curtain',
        status: 'closed',
        parameters: {
          position: 0,
          speed: 'normal',
        },
      },
      {
        id: 'curtain_002',
        name: '卧室窗帘',
        room: 'bedroom',
        type: 'curtain',
        status: 'closed',
        parameters: {
          position: 0,
          speed: 'normal',
        },
      },
      {
        id: 'fan_001',
        name: '厨房排风扇',
        room: 'kitchen',
        type: 'fan',
        status: 'off',
        parameters: {
          speed: 1,
          direction: 'forward',
          timer: 0,
        },
      },
    ];

    // 添加设备到Map中
    devices.forEach((device) => {
      this.devices.set(device.id, {
        ...device,
        lastUpdate: Date.now(),
        online: true,
      });
    });

    console.log(`Initialized ${devices.length} simulated devices`);
  }

  /**
   * 连接到MQTT代理
   */
  async connect(): Promise<boolean> {
    try {
      console.log('Connecting to MQTT broker...');

      this.mqttClient = mqtt.connect(this.config.broker, {
        clientId: this.config.clientId,
        username: this.config.username,
        password: this.config.password,
        keepalive: this.config.keepalive,
        clean: this.config.clean,
        reconnectPeriod: this.config.reconnectPeriod,
        protocolVersion: 4,
        connectTimeout: 30000,
        // WebSocket特定配置
        wsOptions: this.config.wsOptions
      });

      // 设置事件监听器
      this.setupEventListeners();

      return new Promise((resolve) => {
        this.mqttClient!.on('connect', () => {
          console.log('Connected to MQTT broker successfully');
          this.isConnected = true;
          this.reconnectAttempts = 0;

          // 订阅控制主题
          this.subscribeToControlTopics();

          // 发布初始设备状态
          this.publishInitialStatus();

          // 启动定期状态更新
          this.startStatusUpdates();

          resolve(true);
        });

        this.mqttClient!.on('error', (error) => {
          console.error('MQTT connection error:', error);
          this.isConnected = false;
          resolve(false);
        });
      });
    } catch (error) {
      console.error('Failed to connect to MQTT broker:', error);
      return false;
    }
  }

  /**
   * 设置MQTT事件监听器
   */
  private setupEventListeners(): void {
    if (!this.mqttClient) return;

    this.mqttClient.on('connect', () => {
      console.log('MQTT Client connected');
      this.isConnected = true;
      this.reconnectAttempts = 0; // 重置重连计数
    });

    this.mqttClient.on('disconnect', (packet) => {
      console.log('MQTT Client disconnected:', packet);
      this.isConnected = false;
    });

    this.mqttClient.on('error', (error) => {
      console.error('MQTT Client error:', error);
      this.isConnected = false;
      
      // 如果是WebSocket连接错误，尝试重新连接
      if (error.message.includes('WebSocket') || error.message.includes('ECONNREFUSED')) {
        console.log('WebSocket connection error detected, will attempt reconnection...');
      }
    });

    this.mqttClient.on('message', (topic, payload) => {
      this.handleIncomingMessage(topic, payload.toString());
    });

    this.mqttClient.on('reconnect', () => {
      console.log(`MQTT Client reconnecting... (attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts})`);
      this.reconnectAttempts++;

      if (this.reconnectAttempts > this.maxReconnectAttempts) {
        console.error('Max reconnect attempts reached, stopping reconnection');
        this.mqttClient?.end(true);
      }
    });

    this.mqttClient.on('close', () => {
      console.log('MQTT Client connection closed');
      this.isConnected = false;
    });

    this.mqttClient.on('offline', () => {
      console.log('MQTT Client went offline');
      this.isConnected = false;
    });
  }

  /**
   * 订阅控制主题
   */
  private subscribeToControlTopics(): void {
    if (!this.mqttClient || !this.isConnected) return;

    const controlTopics = [
      'smart_home/+/light/control',
      'smart_home/+/ac/control',
      'smart_home/+/curtain/control',
      'smart_home/+/fan/control',
      'smart_home/system/status_request',
    ];

    controlTopics.forEach((topic) => {
      this.mqttClient!.subscribe(topic, { qos: 1 }, (error) => {
        if (error) {
          console.error(`Failed to subscribe to ${topic}:`, error);
        } else {
          console.log(`Subscribed to ${topic}`);
        }
      });
    });
  }

  /**
   * 处理接收到的MQTT消息
   */
  private handleIncomingMessage(topic: string, payload: string): void {
    try {
      console.log(`Received message: ${topic} -> ${payload}`);

      // 解析主题
      const topicParts = topic.split('/');

      if (topicParts.length >= 4 && topicParts[0] === 'smart_home') {
        const room = topicParts[1];
        const deviceType = topicParts[2];
        const messageType = topicParts[3];

        if (messageType === 'control') {
          // 处理设备控制命令
          this.handleDeviceControl(room, deviceType, payload);
        }
      } else if (topic === 'smart_home/system/status_request') {
        // 处理系统状态请求
        this.handleSystemStatusRequest(payload);
      }
    } catch (error) {
      console.error('Error handling incoming message:', error);
    }
  }

  /**
   * 处理设备控制命令
   */
  private handleDeviceControl(
    room: string,
    deviceType: string,
    payload: string
  ): void {
    try {
      const command: MQTTMessage = JSON.parse(payload);

      // 查找匹配的设备
      const device = Array.from(this.devices.values()).find(
        (d) => d.room === room && d.type === deviceType
      );

      if (!device) {
        console.warn(`Device not found: ${room}/${deviceType}`);
        return;
      }

      console.log(`Controlling device ${device.id}: ${command.action}`);

      // 执行设备控制
      this.executeDeviceCommand(device, command);

      // 发布更新后的设备状态
      this.publishDeviceStatus(device);
    } catch (error) {
      console.error('Error handling device control:', error);
    }
  }

  /**
   * 执行设备控制命令
   */
  private executeDeviceCommand(
    device: DeviceState,
    command: MQTTMessage
  ): void {
    const { action, value } = command;

    switch (device.type) {
      case 'light':
        this.controlLight(device, action, value);
        break;
      case 'air_conditioner':
        this.controlAC(device, action, value);
        break;
      case 'curtain':
        this.controlCurtain(device, action, value);
        break;
      case 'fan':
        this.controlFan(device, action, value);
        break;
      default:
        console.warn(`Unknown device type: ${device.type}`);
    }

    device.lastUpdate = Date.now();
  }

  /**
   * 控制灯光设备
   */
  private controlLight(device: DeviceState, action: string, value?: any): void {
    switch (action.toLowerCase()) {
      case 'on':
        device.status = 'on';
        break;
      case 'off':
        device.status = 'off';
        break;
      case 'toggle':
        device.status = device.status === 'on' ? 'off' : 'on';
        break;
      case 'set_brightness':
      case 'setbrightness':
        if (typeof value === 'number') {
          device.parameters.brightness = Math.max(0, Math.min(100, value));
          if (device.parameters.brightness > 0) {
            device.status = 'on';
          }
        }
        break;
      case 'set_color':
        if (typeof value === 'string') {
          device.parameters.color = value;
        }
        break;
      default:
        console.warn(`Unknown light action: ${action}`);
    }
  }

  /**
   * 控制空调设备
   */
  private controlAC(device: DeviceState, action: string, value?: any): void {
    switch (action.toLowerCase()) {
      case 'on':
        device.status = 'on';
        break;
      case 'off':
        device.status = 'off';
        break;
      case 'toggle':
        device.status = device.status === 'on' ? 'off' : 'on';
        break;
      case 'set_temp':
      case 'set_temperature':
      case 'settemperature':
        if (typeof value === 'number') {
          device.parameters.targetTemp = Math.max(16, Math.min(30, value));
          device.status = 'on'; // 设置温度时自动开启
        }
        break;
      case 'set_mode':
      case 'setmode':
        if (
          typeof value === 'string' &&
          ['cool', 'heat', 'auto', 'fan'].includes(value)
        ) {
          device.parameters.mode = value;
        }
        break;
      case 'set_fan_speed':
        if (
          typeof value === 'string' &&
          ['low', 'medium', 'high', 'auto'].includes(value)
        ) {
          device.parameters.fanSpeed = value;
        }
        break;
      default:
        console.warn(`Unknown AC action: ${action}`);
    }
  }

  /**
   * 控制窗帘设备
   */
  private controlCurtain(
    device: DeviceState,
    action: string,
    value?: any
  ): void {
    switch (action.toLowerCase()) {
      case 'open':
        device.status = 'open';
        device.parameters.position = 100;
        break;
      case 'close':
        device.status = 'closed';
        device.parameters.position = 0;
        break;
      case 'toggle':
        if (device.status === 'open') {
          device.status = 'closed';
          device.parameters.position = 0;
        } else {
          device.status = 'open';
          device.parameters.position = 100;
        }
        break;
      case 'set_position':
      case 'setposition':
        if (typeof value === 'number') {
          device.parameters.position = Math.max(0, Math.min(100, value));
          device.status = device.parameters.position > 50 ? 'open' : 'closed';
        }
        break;
      default:
        console.warn(`Unknown curtain action: ${action}`);
    }
  }

  /**
   * 控制风扇设备
   */
  private controlFan(device: DeviceState, action: string, value?: any): void {
    switch (action.toLowerCase()) {
      case 'on':
        device.status = 'on';
        break;
      case 'off':
        device.status = 'off';
        break;
      case 'toggle':
        device.status = device.status === 'on' ? 'off' : 'on';
        break;
      case 'set_speed':
      case 'setspeed':
        if (typeof value === 'number') {
          device.parameters.speed = Math.max(1, Math.min(5, value));
          device.status = 'on';
        }
        break;
      case 'set_direction':
        if (
          typeof value === 'string' &&
          ['forward', 'reverse'].includes(value)
        ) {
          device.parameters.direction = value;
        }
        break;
      default:
        console.warn(`Unknown fan action: ${action}`);
    }
  }

  /**
   * 处理系统状态请求
   */
  private handleSystemStatusRequest(payload: string): void {
    try {
      JSON.parse(payload); // 验证payload格式
      const response = {
        timestamp: Date.now(),
        devices: Array.from(this.devices.values()),
        system: {
          connected: this.isConnected,
          clientId: this.config.clientId,
          uptime:
            Date.now() -
            (this.devices.values().next().value?.lastUpdate || Date.now()),
        },
      };

      this.publishMessage(
        'smart_home/system/status_response',
        JSON.stringify(response)
      );
    } catch (error) {
      console.error('Error handling system status request:', error);
    }
  }

  /**
   * 发布设备状态
   */
  private publishDeviceStatus(device: DeviceState): void {
    if (!this.isConnected || !this.mqttClient) return;

    const topic = `smart_home/${device.room}/${device.type}/status`;
    const payload = {
      device_id: device.id,
      name: device.name,
      status: device.status,
      parameters: device.parameters,
      timestamp: device.lastUpdate,
      online: device.online,
    };

    this.publishMessage(topic, JSON.stringify(payload), true); // 保留消息
  }

  /**
   * 发布初始设备状态
   */
  private publishInitialStatus(): void {
    console.log('Publishing initial device status...');

    this.devices.forEach((device) => {
      this.publishDeviceStatus(device);
    });
  }

  /**
   * 启动定期状态更新
   */
  private startStatusUpdates(): void {
    // 每30秒发布一次心跳和状态更新
    this.statusUpdateInterval = setInterval(() => {
      if (this.isConnected) {
        // 发布心跳
        this.publishHeartbeat();

        // 模拟一些设备参数的自然变化
        this.simulateEnvironmentalChanges();
      }
    }, 30000);
  }

  /**
   * 发布心跳消息
   */
  private publishHeartbeat(): void {
    const heartbeat = {
      timestamp: Date.now(),
      clientId: this.config.clientId,
      deviceCount: this.devices.size,
      status: 'online',
    };

    // 发送到云平台监听的STM32状态主题
    this.publishMessage(
      'smart_home/stm32/status',
      JSON.stringify(heartbeat)
    );
  }

  /**
   * 模拟环境变化
   */
  private simulateEnvironmentalChanges(): void {
    this.devices.forEach((device) => {
      if (device.type === 'air_conditioner' && device.status === 'on') {
        // 模拟空调运行时的温度变化
        const targetTemp = device.parameters.targetTemp;
        const currentTemp = device.parameters.temperature;
        const tempDiff = targetTemp - currentTemp;

        if (Math.abs(tempDiff) > 0.5) {
          // 逐渐接近目标温度
          const change = tempDiff > 0 ? 0.3 : -0.3;
          device.parameters.temperature =
            Math.round((currentTemp + change) * 10) / 10;
          device.lastUpdate = Date.now();

          // 发布更新的状态
          this.publishDeviceStatus(device);
        }
      }
    });
  }

  /**
   * 发布MQTT消息
   */
  private publishMessage(
    topic: string,
    payload: string,
    retain: boolean = false
  ): void {
    if (!this.mqttClient || !this.isConnected) {
      console.warn('MQTT client not connected, cannot publish message');
      return;
    }

    this.mqttClient.publish(topic, payload, { qos: 1, retain }, (error) => {
      if (error) {
        console.error(`Failed to publish to ${topic}:`, error);
      } else {
        console.log(
          `Published to ${topic}: ${payload.substring(0, 100)}${
            payload.length > 100 ? '...' : ''
          }`
        );
      }
    });
  }

  /**
   * 断开MQTT连接
   */
  async disconnect(): Promise<void> {
    if (this.statusUpdateInterval) {
      clearInterval(this.statusUpdateInterval);
      this.statusUpdateInterval = null;
    }

    if (this.mqttClient) {
      this.mqttClient.end();
      this.mqttClient = null;
    }

    this.isConnected = false;
    console.log('MQTT Device Simulator disconnected');
  }

  /**
   * 获取设备列表
   */
  getDevices(): DeviceState[] {
    return Array.from(this.devices.values());
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus(): {
    connected: boolean;
    clientId: string;
    deviceCount: number;
  } {
    return {
      connected: this.isConnected,
      clientId: this.config.clientId,
      deviceCount: this.devices.size,
    };
  }

  /**
   * 手动触发设备控制（用于UI测试）
   */
  manualControl(deviceId: string, action: string, value?: any): boolean {
    const device = this.devices.get(deviceId);
    if (!device) {
      console.error(`Device ${deviceId} not found`);
      return false;
    }

    const command: MQTTMessage = {
      action,
      value,
      timestamp: Date.now(),
      source: 'manual',
    };

    this.executeDeviceCommand(device, command);
    this.publishDeviceStatus(device);

    return true;
  }
}

export default MQTTDeviceSimulator;
export type { DeviceState, MQTTMessage, DeviceCommand };
