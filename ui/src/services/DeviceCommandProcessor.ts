/**
 * 设备命令处理器 - 专门处理电器操控逻辑的小语言模型
 * 集成智能指令解析器，支持动态设备类型发现和模糊匹配
 */

import { SmartCommandParser, ParsedCommand } from './SmartCommandParser';
import { Room, Device } from '../types/home';

interface DeviceCommand {
  deviceType: string;
  action: string;
  value?: any;
  confidence: number;
  isGlobal?: boolean;  // 是否为全局指令
  isRoomSpecific?: boolean;  // 是否为房间特定指令
  targetRoomId?: string;  // 目标房间ID
  targetRoomName?: string;  // 目标房间名称
}

class DeviceCommandProcessor {
  private devices: Device[] = [];
  private rooms: Room[] = [];
  private smartParser: SmartCommandParser;

  // 设备类型关键词映射（保留向后兼容）
  private deviceKeywords = {
    'light': ['灯', '照明', '电灯', '台灯', '吊灯'],
    'ac': ['空调', '冷气', '暖气', '制冷', '制热'],
    'fan': ['风扇', '电扇', '吊扇'],
    'curtain': ['窗帘', '遮阳帘', '百叶窗'],
    'socket': ['插座', '电源', '开关']
  };

  // 动作关键词映射（保留向后兼容）
  private actionKeywords = {
    'on': ['打开', '开启', '启动', '开'],
    'off': ['关闭', '关掉', '停止', '关'],
    'set_temperature': ['设置温度', '调节温度', '温度设置', '调温', '设温'],
    'toggle': ['切换', '开关']
  };

  // 中文数字转换
  private chineseNumbers: {[key: string]: number} = {
    '零': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
    '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
    '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15,
    '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20,
    '二十一': 21, '二十二': 22, '二十三': 23, '二十四': 24, '二十五': 25,
    '二十六': 26, '二十七': 27, '二十八': 28, '二十九': 29, '三十': 30
  };

  constructor(devices: Device[] = [], rooms: Room[] = []) {
    this.devices = devices;
    this.rooms = rooms;
    this.smartParser = new SmartCommandParser(rooms, devices);
  }

  updateDevices(devices: Device[], rooms: Room[]) {
    this.devices = devices;
    this.rooms = rooms;
    this.smartParser.updateData(rooms, devices);
  }

  /**
   * 处理命令并执行设备控制
   * 优先使用智能解析器，失败时回退到传统解析
   */
  async processCommand(command: string, onControlDevice: (deviceId: string, action: string, value?: any) => void): Promise<{success: boolean, message: string}> {
    console.log(`DeviceCommandProcessor: 开始处理指令: ${command}`);
    
    // 首先尝试智能解析
    const smartCommand = this.smartParser.parseCommand(command);
    if (smartCommand && smartCommand.confidence > 0.5) {
      console.log(`DeviceCommandProcessor: 智能解析成功:`, smartCommand);
      
      // 验证指令可执行性
      const validation = this.smartParser.validateCommand(smartCommand);
      if (!validation.valid) {
        return {
          success: false,
          message: validation.reason || '指令无法执行'
        };
      }
      
      // 转换为DeviceCommand格式并执行
      const deviceCommands = this.convertSmartCommandToDeviceCommands(smartCommand);
      return this.processDeviceCommands(deviceCommands, command, onControlDevice);
    }
    
    console.log(`DeviceCommandProcessor: 智能解析失败，使用传统解析`);
    
    // 回退到传统解析逻辑
    const commands = this.parseComplexCommand(command);
    
    if (!commands || commands.length === 0) {
      return {
        success: false,
        message: '命令识别失败或置信度过低'
      };
    }
    
    return this.processDeviceCommands(commands, command, onControlDevice);
  }

  /**
   * 处理设备命令数组
   */
  async processDeviceCommands(
     commands: DeviceCommand[], 
     command: string, 
     onControlDevice: (deviceId: string, action: string, value?: any) => Promise<void>
   ): Promise<{success: boolean, message: string}> {
    const messages: string[] = [];
    let successCount = 0;
    
    // 检查是否为房间级别指令，如果是则进行汇总处理
    const isRoomCommand = commands.length > 0 && commands[0].isRoomSpecific;
    let roomTotalDevices = 0;
    let roomSuccessDevices = 0;
    const roomName = commands[0]?.targetRoomName;
    const action = commands[0]?.action;
    
    // 执行所有解析出的指令
    for (const deviceCommand of commands) {
      console.log(`DeviceCommandProcessor: 处理设备命令:`, deviceCommand);
      
      // 根据指令类型查找设备
      let targetDevices: Device[] = [];
      
      if (deviceCommand.isGlobal) {
        // 全局指令：查找所有指定类型的设备
        targetDevices = this.devices.filter(device => device.type === deviceCommand.deviceType);
        console.log(`DeviceCommandProcessor: 全局指令，找到 ${targetDevices.length} 个 ${deviceCommand.deviceType} 设备`);
      } else if (deviceCommand.isRoomSpecific && deviceCommand.targetRoomId) {
        // 房间特定指令：查找指定房间的指定类型设备
        targetDevices = this.devices.filter(device => 
          device.type === deviceCommand.deviceType && device.roomId === deviceCommand.targetRoomId
        );
        console.log(`DeviceCommandProcessor: 房间指令，在房间 ${deviceCommand.targetRoomName} 找到 ${targetDevices.length} 个 ${deviceCommand.deviceType} 设备`);
      } else {
        // 普通指令：使用原有的单设备匹配逻辑
        const device = this.findMatchingDevice(deviceCommand.deviceType, command);
        if (device) {
          targetDevices = [device];
        }
        console.log(`DeviceCommandProcessor: 普通指令，为设备类型 ${deviceCommand.deviceType} 找到的设备:`, device);
      }
      
      if (targetDevices.length === 0) {
        if (!isRoomCommand) {
          const errorMsg = deviceCommand.isGlobal 
            ? `未找到任何${deviceCommand.deviceType}设备`
            : deviceCommand.isRoomSpecific 
              ? `在${deviceCommand.targetRoomName}未找到${deviceCommand.deviceType}设备`
              : `未找到匹配的${deviceCommand.deviceType}设备`;
          console.log(`DeviceCommandProcessor: ${errorMsg}`);
          messages.push(errorMsg);
        }
        continue;
      }
      
      // 执行所有目标设备的控制
      let deviceSuccessCount = 0;
      for (const device of targetDevices) {
        try {
          await onControlDevice(device.id, deviceCommand.action, deviceCommand.value);
          deviceSuccessCount++;
        } catch (error) {
          console.log(`DeviceCommandProcessor: 设备 ${device.name} 控制失败:`, error);
        }
      }
      
      if (isRoomCommand) {
        // 房间指令汇总统计
        roomTotalDevices += targetDevices.length;
        roomSuccessDevices += deviceSuccessCount;
        if (deviceSuccessCount > 0) {
          successCount++;
        }
      } else {
        // 非房间指令的原有逻辑
        if (deviceSuccessCount > 0) {
          let message = '';
          if (deviceCommand.isGlobal) {
            message = `已${action === 'off' ? '关闭' : '打开'}所有${this.getDeviceTypeName(deviceCommand.deviceType)}（${deviceSuccessCount}/${targetDevices.length}）`;
          } else {
            message = `已${this.getActionDescription(deviceCommand.action)}`;
            if (deviceCommand.value !== undefined) {
              message += `，参数：${deviceCommand.value}`;
            }
          }
          messages.push(message);
          successCount++;
        } else {
          messages.push(`${this.getDeviceTypeName(deviceCommand.deviceType)}控制失败`);
        }
      }
    }
    
    // 房间指令的汇总反馈
    if (isRoomCommand) {
      if (roomSuccessDevices > 0) {
        const actionText = action === 'off' ? '关闭' : '打开';
        messages.push(`已${actionText}${roomName}的所有电器（${roomSuccessDevices}/${roomTotalDevices}）`);
      } else {
        messages.push(`${roomName}中没有可控制的设备`);
      }
    }
    
    return {
      success: successCount > 0,
      message: messages.join('；')
    };
  }

  /**
   * 获取动作描述
   */
  private getActionDescription(action: string): string {
    const descriptions: {[key: string]: string} = {
      'on': '打开设备',
      'off': '关闭设备',
      'set_temperature': '设置温度',
      'toggle': '切换设备状态'
    };
    return descriptions[action] || '执行操作';
  }

  /**
   * 获取设备类型中文名称
   */
  private getDeviceTypeName(deviceType: string): string {
    const typeNames: {[key: string]: string} = {
      'light': '灯',
      'ac': '空调',
      'fan': '风扇',
      'curtain': '窗帘',
      'socket': '插座'
    };
    return typeNames[deviceType] || deviceType;
  }

  /**
   * 将智能解析结果转换为DeviceCommand数组
   */
  private convertSmartCommandToDeviceCommands(smartCommand: ParsedCommand): DeviceCommand[] {
    const commands: DeviceCommand[] = [];
    
    if (smartCommand.type === 'global') {
      // 全局指令：为所有存在的设备类型创建指令
      const existingDeviceTypes = this.smartParser.getAllDeviceTypes();
      for (const deviceType of existingDeviceTypes) {
        commands.push({
          deviceType,
          action: smartCommand.action,
          confidence: smartCommand.confidence,
          isGlobal: true
        });
      }
    } else if (smartCommand.type === 'room' && smartCommand.targetRoomId) {
      // 房间指令：仅为指定房间中存在的设备类型创建指令
      const roomDeviceTypes = this.smartParser.getDeviceTypesInRoom(smartCommand.targetRoomId);
      console.log(`DeviceCommandProcessor: 房间 ${smartCommand.targetRoomName} 中的设备类型:`, roomDeviceTypes);
      
      for (const deviceType of roomDeviceTypes) {
        commands.push({
          deviceType,
          action: smartCommand.action,
          confidence: smartCommand.confidence,
          isRoomSpecific: true,
          targetRoomId: smartCommand.targetRoomId,
          targetRoomName: smartCommand.targetRoomName
        });
      }
    } else if (smartCommand.type === 'device' && smartCommand.deviceType) {
      // 设备特定指令
      commands.push({
        deviceType: smartCommand.deviceType,
        action: smartCommand.action,
        confidence: smartCommand.confidence,
        targetRoomId: smartCommand.targetRoomId,
        targetRoomName: smartCommand.targetRoomName
      });
    }
    
    return commands;
  }

  /**
   * 检查是否为全局关闭指令
   */
  private isGlobalOffCommand(command: string): boolean {
    const globalOffPatterns = [
      '关闭所有电器',
      '关掉所有电器',
      '关闭全部电器',
      '关掉全部电器',
      '全部关闭',
      '所有设备关闭',
      '关闭所有设备',
      // 支持同义词
      '关闭所有家电',
      '关掉所有家电',
      '关闭全部家电',
      '关掉全部家电',
      '关闭所有家具',
      '关掉所有家具',
      '关闭全部家具',
      '关掉全部家具'
    ];
    
    return globalOffPatterns.some(pattern => command.includes(pattern));
  }

  /**
   * 检查是否为全局打开指令
   */
  private isGlobalOnCommand(command: string): boolean {
    const globalOnPatterns = [
      '打开所有电器',
      '开启所有电器',
      '打开全部电器',
      '开启全部电器',
      '全部打开',
      '全部开启',
      '所有设备打开',
      '打开所有设备',
      '开启所有设备',
      // 支持同义词
      '打开所有家电',
      '开启所有家电',
      '打开全部家电',
      '开启全部家电',
      '打开所有家具',
      '开启所有家具',
      '打开全部家具',
      '开启全部家具'
    ];
    
    return globalOnPatterns.some(pattern => command.includes(pattern));
  }

  /**
   * 创建全局关闭指令
   */
  private createGlobalOffCommands(): DeviceCommand[] {
    const commands: DeviceCommand[] = [];
    const deviceTypes = ['light', 'ac', 'fan', 'socket'];
    
    for (const deviceType of deviceTypes) {
      commands.push({
        deviceType,
        action: 'off',
        confidence: 1.0,
        isGlobal: true
      });
    }
    
    console.log('DeviceCommandProcessor: 创建全局关闭指令:', commands);
    return commands;
  }

  /**
   * 创建全局打开指令
   */
  private createGlobalOnCommands(): DeviceCommand[] {
    const commands: DeviceCommand[] = [];
    const deviceTypes = ['light', 'ac', 'fan', 'socket'];
    
    for (const deviceType of deviceTypes) {
      commands.push({
        deviceType,
        action: 'on',
        confidence: 1.0,
        isGlobal: true
      });
    }
    
    console.log('DeviceCommandProcessor: 创建全局打开指令:', commands);
    return commands;
  }

  /**
   * 解析房间级别关闭指令
   */
  private parseRoomOffCommand(command: string): DeviceCommand[] | null {
    // 匹配房间关闭模式："关闭[房间名]的所有电器"
    const roomOffPatterns = [
      /关闭(.+?)的所有电器/,
      /关掉(.+?)的所有电器/,
      /关闭(.+?)所有设备/,
      /关掉(.+?)所有设备/,
      /(.+?)所有电器关闭/,
      /(.+?)全部关闭/,
      // 支持逗号分隔的格式
      /关闭(.+?)[，,]\s*所有电器/,
      /关掉(.+?)[，,]\s*所有电器/,
      /关闭(.+?)[，,]\s*所有设备/,
      /关掉(.+?)[，,]\s*所有设备/,
      // 支持同义词：家具、家电、电子设备等
      /关闭(.+?)的所有家具/,
      /关掉(.+?)的所有家具/,
      /关闭(.+?)所有家具/,
      /关掉(.+?)所有家具/,
      /关闭(.+?)的所有家电/,
      /关掉(.+?)的所有家电/,
      /关闭(.+?)所有家电/,
      /关掉(.+?)所有家电/,
      /关闭(.+?)[，,]\s*所有家具/,
      /关掉(.+?)[，,]\s*所有家具/,
      /关闭(.+?)[，,]\s*所有家电/,
      /关掉(.+?)[，,]\s*所有家电/
    ];
    
    for (const pattern of roomOffPatterns) {
      const match = command.match(pattern);
      if (match) {
        const roomName = match[1].trim();
        console.log('DeviceCommandProcessor: 识别到房间关闭指令，房间:', roomName);
        
        // 查找匹配的房间
        const room = this.rooms.find(r => 
          r.name.toLowerCase().includes(roomName.toLowerCase()) ||
          roomName.toLowerCase().includes(r.name.toLowerCase())
        );
        
        if (room) {
          return this.createRoomOffCommands(room.id, roomName);
        } else {
          console.log('DeviceCommandProcessor: 未找到匹配的房间:', roomName);
        }
      }
    }
    
    return null;
  }

  /**
   * 解析房间级别打开指令
   */
  private parseRoomOnCommand(command: string): DeviceCommand[] | null {
    // 匹配房间打开模式："打开[房间名]的所有电器"
    const roomOnPatterns = [
      /打开(.+?)的所有电器/,
      /开启(.+?)的所有电器/,
      /打开(.+?)所有设备/,
      /开启(.+?)所有设备/,
      /(.+?)所有电器打开/,
      /(.+?)全部打开/,
      /(.+?)全部开启/,
      // 支持逗号分隔的格式
      /打开(.+?)[，,]\s*所有电器/,
      /开启(.+?)[，,]\s*所有电器/,
      /打开(.+?)[，,]\s*所有设备/,
      /开启(.+?)[，,]\s*所有设备/,
      // 支持同义词：家具、家电、电子设备等
      /打开(.+?)的所有家具/,
      /开启(.+?)的所有家具/,
      /打开(.+?)所有家具/,
      /开启(.+?)所有家具/,
      /打开(.+?)的所有家电/,
      /开启(.+?)的所有家电/,
      /打开(.+?)所有家电/,
      /开启(.+?)所有家电/,
      /打开(.+?)[，,]\s*所有家具/,
      /开启(.+?)[，,]\s*所有家具/,
      /打开(.+?)[，,]\s*所有家电/,
      /开启(.+?)[，,]\s*所有家电/
    ];
    
    for (const pattern of roomOnPatterns) {
      const match = command.match(pattern);
      if (match) {
        const roomName = match[1].trim();
        console.log('DeviceCommandProcessor: 识别到房间打开指令，房间:', roomName);
        
        // 查找匹配的房间
        const room = this.rooms.find(r => 
          r.name.toLowerCase().includes(roomName.toLowerCase()) ||
          roomName.toLowerCase().includes(r.name.toLowerCase())
        );
        
        if (room) {
          return this.createRoomOnCommands(room.id, roomName);
        } else {
          console.log('DeviceCommandProcessor: 未找到匹配的房间:', roomName);
        }
      }
    }
    
    return null;
  }

  /**
   * 创建房间关闭指令
   */
  private createRoomOffCommands(roomId: string, roomName: string): DeviceCommand[] {
    const commands: DeviceCommand[] = [];
    
    // 只为房间中实际存在的设备类型创建指令
    const roomDevices = this.devices.filter(device => device.roomId === roomId);
    const existingDeviceTypes = [...new Set(roomDevices.map(device => device.type))];
    
    console.log(`DeviceCommandProcessor: 房间 ${roomName} 中存在的设备类型:`, existingDeviceTypes);
    
    for (const deviceType of existingDeviceTypes) {
      commands.push({
        deviceType,
        action: 'off',
        confidence: 1.0,
        isRoomSpecific: true,
        targetRoomId: roomId,
        targetRoomName: roomName
      });
    }
    
    console.log('DeviceCommandProcessor: 创建房间关闭指令:', commands);
    return commands;
  }

  /**
   * 创建房间打开指令
   */
  private createRoomOnCommands(roomId: string, roomName: string): DeviceCommand[] {
    const commands: DeviceCommand[] = [];
    
    // 只为房间中实际存在的设备类型创建指令
    const roomDevices = this.devices.filter(device => device.roomId === roomId);
    const existingDeviceTypes = [...new Set(roomDevices.map(device => device.type))];
    
    console.log(`DeviceCommandProcessor: 房间 ${roomName} 中存在的设备类型:`, existingDeviceTypes);
    
    for (const deviceType of existingDeviceTypes) {
      commands.push({
        deviceType,
        action: 'on',
        confidence: 1.0,
        isRoomSpecific: true,
        targetRoomId: roomId,
        targetRoomName: roomName
      });
    }
    
    console.log('DeviceCommandProcessor: 创建房间打开指令:', commands);
    return commands;
  }

  /**
   * 解析复合语音命令并返回设备控制指令数组
   */
  parseComplexCommand(command: string): DeviceCommand[] | null {
    console.log('DeviceCommandProcessor: 解析复合命令:', command);
    
    // 预处理命令文本
    const normalizedCommand = this.normalizeCommand(command);
    console.log('DeviceCommandProcessor: 标准化命令:', normalizedCommand);
    
    const commands: DeviceCommand[] = [];
    
    // 检查是否为全局关闭指令
    if (this.isGlobalOffCommand(normalizedCommand)) {
      return this.createGlobalOffCommands();
    }
    
    // 检查是否为全局打开指令
    if (this.isGlobalOnCommand(normalizedCommand)) {
      return this.createGlobalOnCommands();
    }
    
    // 检查是否为房间级别关闭指令
    const roomOffCommand = this.parseRoomOffCommand(normalizedCommand);
    if (roomOffCommand) {
      return roomOffCommand;
    }
    
    // 检查是否为房间级别打开指令
    const roomOnCommand = this.parseRoomOnCommand(normalizedCommand);
    if (roomOnCommand) {
      return roomOnCommand;
    }
    
    // 识别所有可能的设备类型
    const deviceTypes = this.identifyAllDeviceTypes(normalizedCommand);
    if (deviceTypes.length === 0) {
      console.log('DeviceCommandProcessor: 未识别到任何设备类型');
      return null;
    }
    
    console.log('DeviceCommandProcessor: 识别到的设备类型:', deviceTypes);
    
    // 为每个设备类型生成相应的指令
    for (const deviceType of deviceTypes) {
      // 检查是否包含开启/关闭动作
      const powerAction = this.identifyPowerAction(normalizedCommand);
      if (powerAction) {
        const confidence = this.calculateConfidence(normalizedCommand, deviceType, powerAction);
        commands.push({
          deviceType,
          action: powerAction,
          confidence
        });
      }
      
      // 检查是否包含温度设置（仅对空调）
      if ((deviceType === 'ac' || deviceType === 'air_conditioner') && 
          (normalizedCommand.includes('温度') || normalizedCommand.includes('度'))) {
        const temperature = this.extractTemperature(normalizedCommand);
        if (temperature) {
          const confidence = this.calculateConfidence(normalizedCommand, deviceType, 'set_temperature');
          commands.push({
            deviceType,
            action: 'set_temperature',
            value: temperature,
            confidence
          });
        }
      }
      
      // 如果没有识别到电源动作，尝试其他动作识别
      if (!powerAction) {
        const action = this.identifyAction(normalizedCommand, deviceType);
        if (action) {
          const value = this.extractValue(normalizedCommand, action);
          const confidence = this.calculateConfidence(normalizedCommand, deviceType, action);
          commands.push({
            deviceType,
            action,
            value,
            confidence
          });
        }
      }
    }
    
    // 过滤置信度过低的命令
    const validCommands = commands.filter(cmd => cmd.confidence >= 0.6);
    
    console.log('DeviceCommandProcessor: 解析结果:', validCommands);
    return validCommands.length > 0 ? validCommands : null;
  }

  /**
   * 解析语音命令并返回设备控制指令（保留原方法用于兼容）
   */
  parseCommand(command: string): DeviceCommand | null {
    const commands = this.parseComplexCommand(command);
    return commands && commands.length > 0 ? commands[0] : null;
  }

  /**
   * 标准化命令文本
   */
  private normalizeCommand(command: string): string {
    return command
      .toLowerCase()
      .replace(/[。！？；：]/g, '') // 移除标点符号，但保留逗号
      .replace(/\s+/g, ' ') // 将多个空格替换为单个空格
      .trim();
  }

  /**
   * 识别所有设备类型
   */
  private identifyAllDeviceTypes(command: string): string[] {
    const deviceTypes: string[] = [];
    
    // 按优先级顺序检查设备类型
    const priorityOrder = ['light', 'ac', 'fan', 'curtain', 'socket'];
    
    for (const type of priorityOrder) {
      const keywords = this.deviceKeywords[type];
      if (keywords && keywords.some(keyword => command.includes(keyword))) {
        deviceTypes.push(type);
      }
    }
    
    console.log('DeviceCommandProcessor: 命令中识别到的设备类型:', deviceTypes);
    return deviceTypes;
  }

  /**
   * 识别设备类型（保留原方法用于兼容）
   */
  private identifyDeviceType(command: string): string | null {
    const deviceTypes = this.identifyAllDeviceTypes(command);
    return deviceTypes.length > 0 ? deviceTypes[0] : null;
  }

  /**
   * 识别电源动作（开启/关闭）
   */
  private identifyPowerAction(command: string): string | null {
    // 检查开启动作
    const onKeywords = this.actionKeywords['on'];
    if (onKeywords.some(keyword => command.includes(keyword))) {
      return 'on';
    }
    
    // 检查关闭动作
    const offKeywords = this.actionKeywords['off'];
    if (offKeywords.some(keyword => command.includes(keyword))) {
      return 'off';
    }
    
    return null;
  }

  /**
   * 识别动作
   */
  private identifyAction(command: string, deviceType: string): string | null {
    // 温度相关的特殊处理
    if ((deviceType === 'ac' || deviceType === 'air_conditioner') && 
        (command.includes('温度') || command.includes('度'))) {
      return 'set_temperature';
    }
    
    // 通用动作识别
    for (const [action, keywords] of Object.entries(this.actionKeywords)) {
      if (keywords.some(keyword => command.includes(keyword))) {
        return action;
      }
    }
    
    return null;
  }

  /**
   * 提取参数值
   */
  private extractValue(command: string, action: string): any {
    if (action === 'set_temperature') {
      return this.extractTemperature(command);
    }
    return undefined;
  }

  /**
   * 提取温度值
   */
  private extractTemperature(command: string): number | null {
    // 匹配阿拉伯数字
    const numberMatch = command.match(/(\d+)度?/);
    if (numberMatch) {
      const temp = parseInt(numberMatch[1]);
      if (temp >= 16 && temp <= 30) {
        return temp;
      }
    }
    
    // 匹配中文数字
    for (const [chinese, number] of Object.entries(this.chineseNumbers)) {
      if (command.includes(chinese + '度')) {
        if (number >= 16 && number <= 30) {
          return number;
        }
      }
    }
    
    // 匹配复合中文数字（如二十五）
    const complexMatch = command.match(/(二十[一二三四五六七八九])度?/);
    if (complexMatch) {
      const chineseNum = complexMatch[1];
      const number = this.chineseNumbers[chineseNum];
      if (number && number >= 16 && number <= 30) {
        return number;
      }
    }
    
    return null;
  }

  /**
   * 计算置信度
   */
  private calculateConfidence(command: string, deviceType: string, action: string): number {
    let confidence = 0.5; // 基础置信度
    
    // 设备类型匹配度
    const deviceKeywords = this.deviceKeywords[deviceType as keyof typeof this.deviceKeywords] || [];
    const deviceMatches = deviceKeywords.filter(keyword => command.includes(keyword)).length;
    confidence += deviceMatches * 0.2;
    
    // 动作匹配度
    const actionKeywords = this.actionKeywords[action as keyof typeof this.actionKeywords] || [];
    const actionMatches = actionKeywords.filter(keyword => command.includes(keyword)).length;
    confidence += actionMatches * 0.2;
    
    // 温度值匹配度
    if (action === 'set_temperature' && this.extractTemperature(command)) {
      confidence += 0.3;
    }
    
    return Math.min(confidence, 1.0);
  }

  /**
   * 查找匹配的设备
   */
  findMatchingDevice(deviceType: string, command: string): Device | null {
    // 按设备类型过滤
    const candidateDevices = this.devices.filter(device => 
      device.type === deviceType || 
      (deviceType === 'ac' && device.type === 'air_conditioner') ||
      (deviceType === 'air_conditioner' && device.type === 'ac')
    );
    
    if (candidateDevices.length === 0) {
      return null;
    }
    
    // 如果只有一个设备，直接返回
    if (candidateDevices.length === 1) {
      return candidateDevices[0];
    }
    
    // 尝试通过房间名称匹配
    const normalizedCommand = command.toLowerCase();
    for (const device of candidateDevices) {
      const room = this.rooms.find(r => r.id === device.roomId);
      if (room && normalizedCommand.includes(room.name.toLowerCase())) {
        console.log(`DeviceCommandProcessor: 通过房间名称匹配到设备: ${device.name} (房间: ${room.name})`);
        return device;
      }
    }
    
    // 尝试通过设备名称匹配
    for (const device of candidateDevices) {
      if (normalizedCommand.includes(device.name.toLowerCase())) {
        console.log(`DeviceCommandProcessor: 通过设备名称匹配到设备: ${device.name}`);
        return device;
      }
    }
    
    // 返回第一个匹配的设备
    return candidateDevices[0];
  }
}

export default DeviceCommandProcessor;
export type { DeviceCommand, Device };