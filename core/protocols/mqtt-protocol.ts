/**
 * MQTT通信协议规范
 * 定义系统中MQTT通信的标准化协议和消息格式
 */

// MQTT主题结构规范
export class MQTTTopicStructure {
  // 基础主题前缀
  static readonly BASE_PREFIX = "smart_home";
  
  // 设备控制主题模板
  static readonly DEVICE_COMMAND = "{base}/{room_id}/{device_id}/command";
  static readonly DEVICE_STATUS = "{base}/{room_id}/{device_id}/status";
  static readonly DEVICE_CONFIG = "{base}/{room_id}/{device_id}/config";
  
  // 系统级主题
  static readonly SYSTEM_STATUS = "{base}/system/status";
  static readonly SYSTEM_CONFIG = "{base}/system/config";
  static readonly SYSTEM_DISCOVERY = "{base}/system/discovery";
  
  // 用户交互主题
  static readonly USER_COMMAND = "{base}/user/{user_id}/command";
  static readonly USER_FEEDBACK = "{base}/user/{user_id}/feedback";
  
  // 健康监测主题
  static readonly HEALTH_DATA = "{base}/health/{user_id}/data";
  static readonly HEALTH_ALERT = "{base}/health/{user_id}/alert";
  
  // 多模态输入主题
  static readonly VOICE_INPUT = "{base}/input/voice/{user_id}";
  static readonly GESTURE_INPUT = "{base}/input/gesture/{user_id}";
  static readonly ACTION_INPUT = "{base}/input/action/{user_id}";
  
  /**
   * 构建设备命令主题
   */
  static buildDeviceCommandTopic(roomId: string, deviceId: string): string {
    return this.DEVICE_COMMAND
      .replace("{base}", this.BASE_PREFIX)
      .replace("{room_id}", roomId)
      .replace("{device_id}", deviceId);
  }
  
  /**
   * 构建设备状态主题
   */
  static buildDeviceStatusTopic(roomId: string, deviceId: string): string {
    return this.DEVICE_STATUS
      .replace("{base}", this.BASE_PREFIX)
      .replace("{room_id}", roomId)
      .replace("{device_id}", deviceId);
  }
  
  /**
   * 构建用户命令主题
   */
  static buildUserCommandTopic(userId: string): string {
    return this.USER_COMMAND
      .replace("{base}", this.BASE_PREFIX)
      .replace("{user_id}", userId);
  }
  
  /**
   * 构建健康数据主题
   */
  static buildHealthDataTopic(userId: string): string {
    return this.HEALTH_DATA
      .replace("{base}", this.BASE_PREFIX)
      .replace("{user_id}", userId);
  }
  
  /**
   * 解析主题获取组件信息
   */
  static parseDeviceTopic(topic: string): {roomId: string, deviceId: string, type: string} | null {
    const pattern = new RegExp(`^${this.BASE_PREFIX}/([^/]+)/([^/]+)/(command|status|config)$`);
    const match = topic.match(pattern);
    
    if (match) {
      return {
        roomId: match[1],
        deviceId: match[2],
        type: match[3]
      };
    }
    
    return null;
  }
}

// MQTT消息格式规范
export interface MQTTMessage {
  messageId: string;
  timestamp: Date;
  version: string;
  source: string;
  type: MessageType;
  payload: any;
  metadata?: MessageMetadata;
}

// 消息类型枚举
export enum MessageType {
  // 设备控制消息
  DEVICE_COMMAND = "device_command",
  DEVICE_STATUS = "device_status",
  DEVICE_CONFIG = "device_config",
  DEVICE_DISCOVERY = "device_discovery",
  
  // 系统消息
  SYSTEM_STATUS = "system_status",
  SYSTEM_CONFIG = "system_config",
  SYSTEM_HEARTBEAT = "system_heartbeat",
  
  // 用户交互消息
  USER_COMMAND = "user_command",
  USER_FEEDBACK = "user_feedback",
  
  // 健康监测消息
  HEALTH_DATA = "health_data",
  HEALTH_ALERT = "health_alert",
  HEALTH_REMINDER = "health_reminder",
  
  // 多模态输入消息
  VOICE_INPUT = "voice_input",
  GESTURE_INPUT = "gesture_input",
  ACTION_INPUT = "action_input",
  
  // 错误和状态消息
  ERROR = "error",
  ACK = "ack",
  NACK = "nack"
}

// 消息元数据接口
export interface MessageMetadata {
  qos?: 0 | 1 | 2;
  retain?: boolean;
  priority?: number;
  timeout?: number;
  retryCount?: number;
  correlationId?: string;
  replyTo?: string;
}

// 设备命令消息载荷
export interface DeviceCommandPayload {
  deviceId: string;
  action: string;
  value?: any;
  parameters?: Record<string, any>;
  requestId?: string;
  timeout?: number;
}

// 设备状态消息载荷
export interface DeviceStatusPayload {
  deviceId: string;
  status: {
    online: boolean;
    power: boolean;
    properties: Record<string, any>;
    lastSeen: Date;
    errorCode?: string;
    errorMessage?: string;
  };
  capabilities?: Array<{
    name: string;
    type: string;
    range?: [number, number];
    options?: string[];
  }>;
}

// 设备发现消息载荷
export interface DeviceDiscoveryPayload {
  deviceId: string;
  deviceType: string;
  name: string;
  roomId: string;
  capabilities: string[];
  connectionTypes: string[];
  manufacturer?: string;
  model?: string;
  version?: string;
}

// 用户命令消息载荷
export interface UserCommandPayload {
  userId: string;
  command: string;
  modality: string; // voice, gesture, action
  confidence: number;
  parameters?: Record<string, any>;
  context?: {
    location?: string;
    time?: Date;
    environment?: Record<string, any>;
  };
}

// 健康数据消息载荷
export interface HealthDataPayload {
  userId: string;
  dataType: string;
  value: any;
  unit?: string;
  timestamp: Date;
  source: string;
  metadata?: Record<string, any>;
}

// 健康警报消息载荷
export interface HealthAlertPayload {
  userId: string;
  alertType: string;
  severity: string;
  title: string;
  message: string;
  triggeredAt: Date;
  data?: any;
  recommendations?: string[];
}

// MQTT消息构建器
export class MQTTMessageBuilder {
  private message: Partial<MQTTMessage> = {
    version: "1.0",
    timestamp: new Date(),
    messageId: this.generateMessageId()
  };
  
  /**
   * 设置消息来源
   */
  setSource(source: string): this {
    this.message.source = source;
    return this;
  }
  
  /**
   * 设置消息类型
   */
  setType(type: MessageType): this {
    this.message.type = type;
    return this;
  }
  
  /**
   * 设置消息载荷
   */
  setPayload(payload: any): this {
    this.message.payload = payload;
    return this;
  }
  
  /**
   * 设置消息元数据
   */
  setMetadata(metadata: MessageMetadata): this {
    this.message.metadata = metadata;
    return this;
  }
  
  /**
   * 构建设备命令消息
   */
  static deviceCommand(deviceId: string, action: string, value?: any): MQTTMessageBuilder {
    return new MQTTMessageBuilder()
      .setType(MessageType.DEVICE_COMMAND)
      .setPayload({
        deviceId,
        action,
        value,
        requestId: this.generateRequestId()
      } as DeviceCommandPayload);
  }
  
  /**
   * 构建设备状态消息
   */
  static deviceStatus(deviceId: string, status: any): MQTTMessageBuilder {
    return new MQTTMessageBuilder()
      .setType(MessageType.DEVICE_STATUS)
      .setPayload({
        deviceId,
        status
      } as DeviceStatusPayload);
  }
  
  /**
   * 构建用户命令消息
   */
  static userCommand(userId: string, command: string, modality: string, confidence: number): MQTTMessageBuilder {
    return new MQTTMessageBuilder()
      .setType(MessageType.USER_COMMAND)
      .setPayload({
        userId,
        command,
        modality,
        confidence
      } as UserCommandPayload);
  }
  
  /**
   * 构建健康数据消息
   */
  static healthData(userId: string, dataType: string, value: any, source: string): MQTTMessageBuilder {
    return new MQTTMessageBuilder()
      .setType(MessageType.HEALTH_DATA)
      .setPayload({
        userId,
        dataType,
        value,
        source,
        timestamp: new Date()
      } as HealthDataPayload);
  }
  
  /**
   * 构建消息
   */
  build(): MQTTMessage {
    if (!this.message.source || !this.message.type || !this.message.payload) {
      throw new Error("Missing required message fields: source, type, or payload");
    }
    
    return this.message as MQTTMessage;
  }
  
  /**
   * 生成消息ID
   */
  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * 生成请求ID
   */
  private static generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// MQTT QoS级别配置
export class MQTTQoSConfig {
  // 设备控制命令 - 需要确保送达
  static readonly DEVICE_COMMAND = 1;
  
  // 设备状态更新 - 最新状态即可
  static readonly DEVICE_STATUS = 0;
  
  // 系统心跳 - 最新状态即可
  static readonly SYSTEM_HEARTBEAT = 0;
  
  // 健康警报 - 需要确保送达
  static readonly HEALTH_ALERT = 2;
  
  // 健康数据 - 需要确保送达
  static readonly HEALTH_DATA = 1;
  
  // 用户命令 - 需要确保送达
  static readonly USER_COMMAND = 1;
  
  // 错误消息 - 需要确保送达
  static readonly ERROR = 2;
}

// MQTT保留消息配置
export class MQTTRetainConfig {
  // 设备状态 - 保留最新状态
  static readonly DEVICE_STATUS = true;
  
  // 设备配置 - 保留配置信息
  static readonly DEVICE_CONFIG = true;
  
  // 系统状态 - 保留系统状态
  static readonly SYSTEM_STATUS = true;
  
  // 其他消息 - 不保留
  static readonly DEFAULT = false;
}

// MQTT连接配置
export interface MQTTConnectionConfig {
  broker: {
    host: string;
    port: number;
    protocol: 'mqtt' | 'mqtts' | 'ws' | 'wss';
  };
  
  client: {
    clientId: string;
    username?: string;
    password?: string;
    keepAlive: number;
    connectTimeout: number;
    reconnectPeriod: number;
    clean: boolean;
  };
  
  will?: {
    topic: string;
    payload: string;
    qos: 0 | 1 | 2;
    retain: boolean;
  };
  
  ssl?: {
    ca?: Buffer;
    cert?: Buffer;
    key?: Buffer;
    rejectUnauthorized: boolean;
  };
}

// 默认MQTT配置
export const DEFAULT_MQTT_CONFIG: MQTTConnectionConfig = {
  broker: {
    host: "broker.emqx.io",
    port: 1883,
    protocol: 'mqtt'
  },
  
  client: {
    clientId: `smart_home_${Math.random().toString(36).substr(2, 9)}`,
    keepAlive: 60,
    connectTimeout: 30000,
    reconnectPeriod: 1000,
    clean: true
  },
  
  will: {
    topic: MQTTTopicStructure.SYSTEM_STATUS.replace("{base}", MQTTTopicStructure.BASE_PREFIX),
    payload: JSON.stringify({
      status: "offline",
      timestamp: new Date().toISOString()
    }),
    qos: 1,
    retain: true
  }
};