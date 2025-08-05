import mqtt from 'mqtt';
import { MQTTMessage, Device, SensorData } from '../types';

class MQTTService {
  private client: mqtt.MqttClient | null = null;
  private subscribers: Map<string, (message: MQTTMessage) => void> = new Map();
  private isConnected = false;
  
  // MQTT配置
  private readonly config = {
    host: 'localhost', // 可配置为云平台地址
    port: 1883,
    clientId: `smart_control_${Math.random().toString(16).substr(2, 8)}`,
    username: '',
    password: '',
    keepalive: 60,
    reconnectPeriod: 1000,
    connectTimeout: 30 * 1000
  };
  
  // 主题定义
  private readonly topics = {
    deviceControl: 'smart_home/device/control',
    deviceStatus: 'smart_home/device/status',
    sensorData: 'smart_home/sensor/data',
    systemStatus: 'smart_home/system/status'
  };
  
  /**
   * 连接MQTT代理
   */
  async connect(): Promise<boolean> {
    try {
      const brokerUrl = `mqtt://${this.config.host}:${this.config.port}`;
      
      this.client = mqtt.connect(brokerUrl, {
        clientId: this.config.clientId,
        username: this.config.username,
        password: this.config.password,
        keepalive: this.config.keepalive,
        reconnectPeriod: this.config.reconnectPeriod,
        connectTimeout: this.config.connectTimeout
      });
      
      return new Promise((resolve, reject) => {
        if (!this.client) {
          reject(new Error('MQTT client not initialized'));
          return;
        }
        
        this.client.on('connect', () => {
          console.log('MQTT连接成功');
          this.isConnected = true;
          this.subscribeToTopics();
          resolve(true);
        });
        
        this.client.on('error', (error) => {
          console.error('MQTT连接错误:', error);
          this.isConnected = false;
          reject(error);
        });
        
        this.client.on('message', this.handleMessage.bind(this));
        
        this.client.on('close', () => {
          console.log('MQTT连接关闭');
          this.isConnected = false;
        });
      });
    } catch (error) {
      console.error('MQTT连接失败:', error);
      return false;
    }
  }
  
  /**
   * 订阅主题
   */
  private subscribeToTopics(): void {
    if (!this.client || !this.isConnected) return;
    
    Object.values(this.topics).forEach(topic => {
      this.client!.subscribe(topic, (error) => {
        if (error) {
          console.error(`订阅主题失败 ${topic}:`, error);
        } else {
          console.log(`成功订阅主题: ${topic}`);
        }
      });
    });
  }
  
  /**
   * 处理接收到的消息
   */
  private handleMessage(topic: string, payload: Buffer): void {
    try {
      const message: MQTTMessage = {
        topic,
        payload: JSON.parse(payload.toString()),
        timestamp: new Date()
      };
      
      // 通知订阅者
      this.subscribers.forEach(callback => {
        callback(message);
      });
    } catch (error) {
      console.error('解析MQTT消息失败:', error);
    }
  }
  
  /**
   * 发布消息
   */
  publish(topic: string, payload: any): boolean {
    if (!this.client || !this.isConnected) {
      console.warn('MQTT未连接，无法发布消息');
      return false;
    }
    
    try {
      this.client.publish(topic, JSON.stringify(payload));
      return true;
    } catch (error) {
      console.error('发布MQTT消息失败:', error);
      return false;
    }
  }
  
  /**
   * 控制设备
   */
  controlDevice(deviceId: string, action: string, value?: any): boolean {
    const command = {
      deviceId,
      action,
      value,
      timestamp: new Date().toISOString()
    };
    
    return this.publish(this.topics.deviceControl, command);
  }
  
  /**
   * 订阅消息
   */
  subscribe(callback: (message: MQTTMessage) => void): string {
    const id = Math.random().toString(36).substr(2, 9);
    this.subscribers.set(id, callback);
    return id;
  }
  
  /**
   * 取消订阅
   */
  unsubscribe(id: string): void {
    this.subscribers.delete(id);
  }
  
  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.client) {
      this.client.end();
      this.client = null;
      this.isConnected = false;
    }
  }
  
  /**
   * 获取连接状态
   */
  getConnectionStatus(): boolean {
    return this.isConnected;
  }
}

// 导出单例实例
export const mqttService = new MQTTService();