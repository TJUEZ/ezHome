/**
 * 统一通信协议接口
 * 定义MQTT、WebSocket、蓝牙等通信协议的统一接口
 */

// 通信协议基础接口
export interface ICommunicationProtocol {
  name: string;
  isConnected: boolean;
  
  // 连接管理
  connect(config: ConnectionConfig): Promise<boolean>;
  disconnect(): Promise<boolean>;
  reconnect(): Promise<boolean>;
  
  // 消息传输
  send(topic: string, message: any): Promise<boolean>;
  subscribe(topic: string, callback: MessageCallback): Promise<boolean>;
  unsubscribe(topic: string): Promise<boolean>;
  
  // 事件监听
  onConnected(callback: () => void): void;
  onDisconnected(callback: () => void): void;
  onError(callback: (error: Error) => void): void;
  onMessage(callback: MessageCallback): void;
}

// 连接配置接口
export interface ConnectionConfig {
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  clientId?: string;
  keepAlive?: number;
  timeout?: number;
  ssl?: boolean;
  options?: Record<string, any>;
}

// 消息回调类型
export type MessageCallback = (topic: string, message: any, metadata?: MessageMetadata) => void;

// 消息元数据接口
export interface MessageMetadata {
  timestamp: Date;
  qos?: number;
  retain?: boolean;
  source?: string;
  messageId?: string;
}

// MQTT特定接口
export interface IMQTTProtocol extends ICommunicationProtocol {
  // MQTT特定方法
  publishWithQoS(topic: string, message: any, qos: 0 | 1 | 2): Promise<boolean>;
  subscribeWithQoS(topic: string, qos: 0 | 1 | 2, callback: MessageCallback): Promise<boolean>;
  
  // 遗嘱消息
  setWillMessage(topic: string, message: any): void;
  
  // 保留消息
  publishRetained(topic: string, message: any): Promise<boolean>;
}

// WebSocket特定接口
export interface IWebSocketProtocol extends ICommunicationProtocol {
  // WebSocket特定方法
  sendBinary(data: ArrayBuffer): Promise<boolean>;
  sendText(text: string): Promise<boolean>;
  
  // 心跳机制
  enableHeartbeat(interval: number): void;
  disableHeartbeat(): void;
}

// 蓝牙特定接口
export interface IBluetoothProtocol extends ICommunicationProtocol {
  // 蓝牙特定方法
  scan(timeout?: number): Promise<BluetoothDevice[]>;
  pair(deviceId: string): Promise<boolean>;
  unpair(deviceId: string): Promise<boolean>;
  
  // 服务发现
  discoverServices(deviceId: string): Promise<BluetoothService[]>;
  readCharacteristic(serviceId: string, characteristicId: string): Promise<any>;
  writeCharacteristic(serviceId: string, characteristicId: string, value: any): Promise<boolean>;
}

// 蓝牙设备接口
export interface BluetoothDevice {
  id: string;
  name: string;
  address: string;
  rssi: number;
  paired: boolean;
  connected: boolean;
}

// 蓝牙服务接口
export interface BluetoothService {
  id: string;
  uuid: string;
  characteristics: BluetoothCharacteristic[];
}

// 蓝牙特征接口
export interface BluetoothCharacteristic {
  id: string;
  uuid: string;
  properties: string[];
  value?: any;
}

// 通信管理器接口
export interface ICommunicationManager {
  // 协议管理
  registerProtocol(protocol: ICommunicationProtocol): void;
  unregisterProtocol(protocolName: string): void;
  getProtocol(protocolName: string): ICommunicationProtocol | null;
  getAllProtocols(): ICommunicationProtocol[];
  
  // 消息路由
  routeMessage(message: RoutedMessage): Promise<boolean>;
  broadcastMessage(message: any, excludeProtocols?: string[]): Promise<boolean>;
  
  // 协议选择策略
  setProtocolPriority(priorities: string[]): void;
  selectBestProtocol(criteria: ProtocolSelectionCriteria): ICommunicationProtocol | null;
}

// 路由消息接口
export interface RoutedMessage {
  destination: string;
  topic: string;
  payload: any;
  protocol?: string;
  priority?: number;
  timeout?: number;
}

// 协议选择标准接口
export interface ProtocolSelectionCriteria {
  latency?: 'low' | 'medium' | 'high';
  reliability?: 'low' | 'medium' | 'high';
  bandwidth?: 'low' | 'medium' | 'high';
  powerConsumption?: 'low' | 'medium' | 'high';
  range?: 'short' | 'medium' | 'long';
}

// 消息队列接口
export interface IMessageQueue {
  enqueue(message: QueuedMessage): Promise<boolean>;
  dequeue(): Promise<QueuedMessage | null>;
  peek(): Promise<QueuedMessage | null>;
  size(): Promise<number>;
  clear(): Promise<boolean>;
  
  // 优先级队列支持
  enqueuePriority(message: QueuedMessage, priority: number): Promise<boolean>;
  
  // 延迟消息支持
  enqueueDelayed(message: QueuedMessage, delay: number): Promise<boolean>;
}

// 队列消息接口
export interface QueuedMessage {
  id: string;
  topic: string;
  payload: any;
  timestamp: Date;
  attempts: number;
  maxAttempts: number;
  priority?: number;
  delay?: number;
  metadata?: Record<string, any>;
}