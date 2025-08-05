import { Device, AIProcessingResult } from '../types';

interface CommandPattern {
  pattern: RegExp;
  intent: string;
  action: string;
  deviceType?: string;
  extractDevice?: (match: RegExpMatchArray, devices: Device[]) => Device | null;
}

class AIService {
  private commandPatterns: CommandPattern[] = [
    // 照明控制
    {
      pattern: /(?:打开|开启|开)(?:.*?)(?:灯|照明)/i,
      intent: 'device_control',
      action: 'turn_on',
      deviceType: 'light',
      extractDevice: (match, devices) => {
        const text = match[0];
        if (text.includes('客厅')) {
          return devices.find(d => d.type === 'light' && d.name.includes('客厅')) || null;
        }
        if (text.includes('卧室')) {
          return devices.find(d => d.type === 'light' && d.name.includes('卧室')) || null;
        }
        if (text.includes('所有') || text.includes('全部')) {
          return devices.find(d => d.type === 'light') || null;
        }
        return devices.find(d => d.type === 'light') || null;
      }
    },
    {
      pattern: /(?:关闭|关掉|关)(?:.*?)(?:灯|照明)/i,
      intent: 'device_control',
      action: 'turn_off',
      deviceType: 'light',
      extractDevice: (match, devices) => {
        const text = match[0];
        if (text.includes('客厅')) {
          return devices.find(d => d.type === 'light' && d.name.includes('客厅')) || null;
        }
        if (text.includes('卧室')) {
          return devices.find(d => d.type === 'light' && d.name.includes('卧室')) || null;
        }
        if (text.includes('所有') || text.includes('全部')) {
          return devices.find(d => d.type === 'light') || null;
        }
        return devices.find(d => d.type === 'light') || null;
      }
    },
    {
      pattern: /(?:关闭|关掉)(?:所有|全部)(?:灯|照明|设备)/i,
      intent: 'device_control',
      action: 'turn_off_all',
      extractDevice: () => null
    },
    
    // 传感器查询
    {
      pattern: /(?:查看|查询|获取|显示)(?:.*?)(?:温度|气温)/i,
      intent: 'device_query',
      action: 'get_temperature',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'sensor' && d.name.includes('温度')) || null;
      }
    },
    {
      pattern: /(?:查看|查询|获取|显示)(?:.*?)(?:湿度|湿气)/i,
      intent: 'device_query',
      action: 'get_humidity',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'sensor' && d.name.includes('湿度')) || null;
      }
    },
    
    // 设备状态查询
    {
      pattern: /(?:查看|查询|显示)(?:.*?)(?:设备|状态|情况)/i,
      intent: 'device_query',
      action: 'device_status',
      extractDevice: () => null
    },
    
    // 空调控制
    {
      pattern: /(?:打开|开启|开)(?:.*?)(?:空调|制冷|制热)/i,
      intent: 'device_control',
      action: 'turn_on',
      deviceType: 'air_conditioner',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'air_conditioner') || null;
      }
    },
    {
      pattern: /(?:关闭|关掉|关)(?:.*?)(?:空调|制冷|制热)/i,
      intent: 'device_control',
      action: 'turn_off',
      deviceType: 'air_conditioner',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'air_conditioner') || null;
      }
    },
    
    // 温度设置
    {
      pattern: /(?:设置|调节|调整)(?:.*?)(?:温度|气温)(?:.*?)(\d+)(?:度|°)/i,
      intent: 'device_control',
      action: 'set_temperature',
      deviceType: 'air_conditioner',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'air_conditioner') || null;
      }
    },
    
    // 风扇控制
    {
      pattern: /(?:打开|开启|开)(?:.*?)(?:风扇|电扇)/i,
      intent: 'device_control',
      action: 'turn_on',
      deviceType: 'fan',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'fan') || null;
      }
    },
    {
      pattern: /(?:关闭|关掉|关)(?:.*?)(?:风扇|电扇)/i,
      intent: 'device_control',
      action: 'turn_off',
      deviceType: 'fan',
      extractDevice: (match, devices) => {
        return devices.find(d => d.type === 'fan') || null;
      }
    },
    
    // 通用问候和帮助
    {
      pattern: /(?:你好|您好|嗨|hi|hello)/i,
      intent: 'general',
      action: 'greeting',
      extractDevice: () => null
    },
    {
      pattern: /(?:帮助|help|怎么|如何)/i,
      intent: 'general',
      action: 'help',
      extractDevice: () => null
    }
  ];

  async processVoiceCommand(text: string, devices: Device[]): Promise<AIProcessingResult> {
    const normalizedText = text.trim().toLowerCase();
    
    // 尝试匹配预定义的命令模式
    for (const pattern of this.commandPatterns) {
      const match = normalizedText.match(pattern.pattern);
      if (match) {
        const device = pattern.extractDevice ? pattern.extractDevice(match, devices) : null;
        
        const result: AIProcessingResult = {
          intent: pattern.intent,
          action: pattern.action,
          deviceId: device?.id,
          deviceType: pattern.deviceType,
          entities: this.extractEntities(text, match),
          confidence: this.calculateConfidence(match, pattern),
          originalText: text
        };
        
        return result;
      }
    }
    
    // 如果没有匹配到预定义模式，尝试模糊匹配
    return this.fuzzyMatch(text, devices);
  }

  private extractEntities(text: string, match: RegExpMatchArray): Record<string, any> {
    const entities: Record<string, any> = {};
    
    // 提取数字（温度、亮度等）
    const numberMatch = text.match(/(\d+)/);
    if (numberMatch) {
      entities.number = parseInt(numberMatch[1]);
    }
    
    // 提取房间信息
    const roomMatch = text.match(/(?:客厅|卧室|厨房|浴室|书房|阳台)/i);
    if (roomMatch) {
      entities.room = roomMatch[0];
    }
    
    // 提取颜色信息
    const colorMatch = text.match(/(?:红色|绿色|蓝色|黄色|白色|暖白|冷白)/i);
    if (colorMatch) {
      entities.color = colorMatch[0];
    }
    
    return entities;
  }

  private calculateConfidence(match: RegExpMatchArray, pattern: CommandPattern): number {
    // 基于匹配长度和模式复杂度计算置信度
    const matchLength = match[0].length;
    const baseConfidence = Math.min(matchLength / 10, 1);
    
    // 如果有设备类型匹配，增加置信度
    if (pattern.deviceType) {
      return Math.min(baseConfidence + 0.2, 1);
    }
    
    return baseConfidence;
  }

  private fuzzyMatch(text: string, devices: Device[]): AIProcessingResult {
    const normalizedText = text.toLowerCase();
    
    // 检查是否包含设备名称
    for (const device of devices) {
      const deviceName = device.name.toLowerCase();
      if (normalizedText.includes(deviceName)) {
        // 判断是开启还是关闭
        if (normalizedText.match(/(?:打开|开启|开|启动)/)) {
          return {
            intent: 'device_control',
            action: 'turn_on',
            deviceId: device.id,
            deviceType: device.type,
            entities: {},
            confidence: 0.7,
            originalText: text
          };
        } else if (normalizedText.match(/(?:关闭|关掉|关|停止)/)) {
          return {
            intent: 'device_control',
            action: 'turn_off',
            deviceId: device.id,
            deviceType: device.type,
            entities: {},
            confidence: 0.7,
            originalText: text
          };
        }
      }
    }
    
    // 默认返回通用响应
    return {
      intent: 'general',
      action: 'unknown',
      entities: {},
      confidence: 0.3,
      originalText: text
    };
  }

  async processNaturalLanguage(text: string): Promise<string> {
    // 这里可以集成真正的NLP服务，如OpenAI GPT、百度ERNIE等
    // 目前使用简单的规则匹配
    
    const normalizedText = text.toLowerCase();
    
    if (normalizedText.includes('天气')) {
      return '抱歉，我目前无法获取天气信息。请尝试控制智能设备或查询设备状态。';
    }
    
    if (normalizedText.includes('时间')) {
      const now = new Date();
      return `现在时间是 ${now.toLocaleTimeString()}`;
    }
    
    if (normalizedText.includes('日期')) {
      const now = new Date();
      return `今天是 ${now.toLocaleDateString()}`;
    }
    
    return '我是智能家居助手，可以帮您控制设备、查询状态。请告诉我您需要什么帮助。';
  }

  getAvailableCommands(): string[] {
    return [
      '打开客厅灯',
      '关闭所有灯',
      '查看温度',
      '查看湿度',
      '设备状态报告',
      '打开空调',
      '设置温度25度',
      '打开风扇'
    ];
  }

  getSupportedDeviceTypes(): string[] {
    return ['light', 'sensor', 'air_conditioner', 'fan', 'switch'];
  }
}

export const aiService = new AIService();
export default aiService;