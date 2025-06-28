/**
 * 智能指令解析器
 * 支持动态模式匹配、模糊匹配和可扩展的指令解析
 */

import { DEFAULT_COMMAND_CONFIG, CommandConfig, CommandTemplate, fuzzyMatch, calculateSimilarity } from './CommandConfig';
import { Room, Device } from '../types/home';
import { configManager } from './ConfigManager';

export interface ParsedCommand {
  type: 'global' | 'room' | 'device';
  action: 'on' | 'off';
  targetRoomId?: string;
  targetRoomName?: string;
  deviceType?: string;
  deviceName?: string;
  confidence: number;
  matchedTemplate?: string;
}

export class SmartCommandParser {
  private config: CommandConfig;
  private rooms: Room[];
  private devices: Device[];

  constructor(rooms: Room[] = [], devices: Device[] = [], config?: CommandConfig) {
    this.config = config || configManager.getConfig();
    this.rooms = rooms;
    this.devices = devices;
    
    // 自动学习设备和房间数据
    this.learnFromData();
  }

  /**
   * 更新房间和设备数据
   */
  updateData(rooms: Room[], devices: Device[]) {
    this.rooms = rooms;
    this.devices = devices;
    
    // 重新获取最新配置
    this.config = configManager.getConfig();
    
    // 自动学习新数据
    this.learnFromData();
  }

  /**
   * 从当前数据中学习
   */
  private learnFromData(): void {
    if (this.devices.length > 0) {
      configManager.learnFromDevices(this.devices);
    }
    if (this.rooms.length > 0) {
      configManager.learnFromRooms(this.rooms);
    }
    // 更新本地配置
    this.config = configManager.getConfig();
  }

  /**
   * 解析用户指令
   */
  parseCommand(input: string): ParsedCommand | null {
    const normalizedInput = this.normalizeInput(input);
    
    // 首先尝试精确匹配
    let matches = this.config.commandTemplates
      .map(template => this.matchTemplate(normalizedInput, template))
      .filter(match => match !== null)
      .sort((a, b) => b!.confidence - a!.confidence);

    // 如果没有匹配，尝试智能同义词匹配
    if (matches.length === 0) {
      matches = this.config.commandTemplates
        .map(template => this.matchTemplateWithSynonyms(normalizedInput, template))
        .filter(match => match !== null)
        .sort((a, b) => b!.confidence - a!.confidence);
    }

    if (matches.length === 0) {
      return null;
    }

    return matches[0];
  }

  /**
   * 标准化输入文本
   */
  private normalizeInput(input: string): string {
    return input.trim().replace(/\s+/g, '');
  }

  /**
   * 智能同义词匹配
   */
  private matchTemplateWithSynonyms(input: string, template: CommandTemplate): ParsedCommand | null {
    // 尝试使用同义词扩展匹配
    const expandedInput = this.expandSynonyms(input);
    
    for (const expanded of expandedInput) {
      const result = this.matchTemplate(expanded, template);
      if (result) {
        // 降低置信度，因为是同义词匹配
        result.confidence *= 0.85;
        return result;
      }
    }
    
    // 尝试部分匹配
    return this.partialMatch(input, template);
  }

  /**
   * 扩展同义词
   */
  private expandSynonyms(input: string): string[] {
    const results = [input];
    
    // 替换动作同义词
    for (const [standard, synonyms] of Object.entries(this.config.actionSynonyms)) {
      for (const synonym of synonyms) {
        if (input.includes(synonym)) {
          for (const replacement of synonyms) {
            if (replacement !== synonym) {
              results.push(input.replace(synonym, replacement));
            }
          }
        }
      }
    }
    
    // 替换范围同义词
    for (const [standard, synonyms] of Object.entries(this.config.scopeSynonyms)) {
      for (const synonym of synonyms) {
        if (input.includes(synonym)) {
          for (const replacement of synonyms) {
            if (replacement !== synonym) {
              results.push(input.replace(synonym, replacement));
            }
          }
        }
      }
    }
    
    // 替换设备同义词
    for (const [standard, synonyms] of Object.entries(this.config.deviceSynonyms)) {
      for (const synonym of synonyms) {
        if (input.includes(synonym)) {
          for (const replacement of synonyms) {
            if (replacement !== synonym) {
              results.push(input.replace(synonym, replacement));
            }
          }
        }
      }
    }
    
    return [...new Set(results)];
  }

  /**
   * 部分匹配
   */
  private partialMatch(input: string, template: CommandTemplate): ParsedCommand | null {
    // 检查是否包含关键词
    const hasAction = Object.values(this.config.actionSynonyms)
      .flat()
      .some(action => input.includes(action));
      
    const hasScope = Object.values(this.config.scopeSynonyms)
      .flat()
      .some(scope => input.includes(scope));
      
    const hasDevice = Object.values(this.config.deviceSynonyms)
      .flat()
      .some(device => input.includes(device));
    
    // 如果包含足够的关键词，尝试匹配
    if (hasAction && (hasScope || hasDevice)) {
      const action = this.extractAction(input);
      if (action && template.action === action) {
        return {
          type: template.type,
          action: template.action,
          confidence: 0.6, // 较低的置信度
          matchedTemplate: template.id + '_partial'
        };
      }
    }
    
    return null;
  }

  /**
   * 提取动作
   */
  private extractAction(input: string): 'on' | 'off' | null {
    const onActions = this.config.actionSynonyms['打开'] || [];
    const offActions = this.config.actionSynonyms['关闭'] || [];
    
    if (onActions.some(action => input.includes(action))) {
      return 'on';
    }
    
    if (offActions.some(action => input.includes(action))) {
      return 'off';
    }
    
    return null;
  }

  /**
   * 匹配指令模板
   */
  private matchTemplate(input: string, template: CommandTemplate): ParsedCommand | null {
    const pattern = this.buildRegexPattern(template);
    const match = input.match(pattern);
    
    if (!match) {
      return null;
    }

    const result: ParsedCommand = {
      type: template.type,
      action: template.action,
      confidence: this.calculateMatchConfidence(input, match, template),
      matchedTemplate: template.id
    };

    // 提取房间信息
    if (template.type === 'room' && match.groups?.room) {
      const roomInfo = this.findRoom(match.groups.room);
      if (roomInfo) {
        result.targetRoomId = roomInfo.id;
        result.targetRoomName = roomInfo.name;
      } else {
        // 房间未找到，降低置信度
        result.confidence *= 0.5;
      }
    }

    // 提取设备信息
    if (match.groups?.device) {
      const deviceType = this.findDeviceType(match.groups.device);
      if (deviceType) {
        result.deviceType = deviceType;
      }
    }

    return result;
  }

  /**
   * 构建正则表达式模式
   */
  private buildRegexPattern(template: CommandTemplate): RegExp {
    let pattern = template.pattern;
    
    // 替换变量为正则表达式组
    for (const [varName, values] of Object.entries(template.variables)) {
      const alternatives = values.join('|');
      pattern = pattern.replace(
        new RegExp(`\\{${varName}\\}`, 'g'),
        `(?<${varName}>${alternatives})`
      );
    }

    // 添加房间名称匹配（如果是房间类型指令）
    if (template.type === 'room') {
      const roomNames = this.getAllRoomNames();
      if (roomNames.length > 0) {
        pattern = pattern.replace(
          /\(\?<room>[^)]+\)/g,
          `(?<room>${roomNames.join('|')})`
        );
      }
    }

    return new RegExp(pattern, 'i');
  }

  /**
   * 获取所有房间名称（包括同义词）
   */
  private getAllRoomNames(): string[] {
    const names = new Set<string>();
    
    // 添加实际房间名称
    this.rooms.forEach(room => {
      names.add(room.name);
      if (room.alias) {
        names.add(room.alias);
      }
    });

    // 添加配置中的同义词
    Object.values(this.config.roomSynonyms).forEach(synonyms => {
      synonyms.forEach(synonym => names.add(synonym));
    });

    return Array.from(names);
  }

  /**
   * 查找房间
   */
  private findRoom(roomName: string): Room | null {
    // 精确匹配
    let room = this.rooms.find(r => 
      r.name === roomName || r.alias === roomName
    );
    
    if (room) {
      return room;
    }

    // 同义词匹配
    for (const [standardName, synonyms] of Object.entries(this.config.roomSynonyms)) {
      if (synonyms.includes(roomName)) {
        room = this.rooms.find(r => 
          r.name === standardName || r.alias === standardName
        );
        if (room) {
          return room;
        }
      }
    }

    // 模糊匹配
    const allRoomNames = this.rooms.flatMap(r => [r.name, r.alias].filter(Boolean));
    const fuzzyMatch = this.fuzzyMatchRoom(roomName, allRoomNames);
    if (fuzzyMatch) {
      return this.rooms.find(r => r.name === fuzzyMatch || r.alias === fuzzyMatch) || null;
    }

    return null;
  }

  /**
   * 查找设备类型
   */
  private findDeviceType(deviceName: string): string | null {
    // 同义词匹配
    for (const [standardType, synonyms] of Object.entries(this.config.deviceSynonyms)) {
      if (synonyms.includes(deviceName)) {
        return standardType;
      }
    }

    // 模糊匹配
    const allDeviceTypes = Object.keys(this.config.deviceSynonyms);
    return fuzzyMatch(deviceName, allDeviceTypes, 0.7);
  }

  /**
   * 房间模糊匹配
   */
  private fuzzyMatchRoom(input: string, candidates: string[]): string | null {
    return fuzzyMatch(input, candidates, 0.6);
  }

  /**
   * 计算匹配置信度
   */
  private calculateMatchConfidence(input: string, match: RegExpMatchArray, template: CommandTemplate): number {
    let confidence = 0.8; // 基础置信度
    
    // 根据匹配长度调整
    const matchLength = match[0].length;
    const inputLength = input.length;
    const coverageRatio = matchLength / inputLength;
    confidence *= coverageRatio;

    // 根据模板复杂度调整
    const templateComplexity = Object.keys(template.variables).length;
    confidence *= Math.min(1, templateComplexity / 3);

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * 获取房间中的设备类型
   */
  getDeviceTypesInRoom(roomId: string): string[] {
    const roomDevices = this.devices.filter(device => device.roomId === roomId);
    const deviceTypes = new Set(roomDevices.map(device => device.type));
    return Array.from(deviceTypes);
  }

  /**
   * 获取所有设备类型
   */
  getAllDeviceTypes(): string[] {
    const deviceTypes = new Set(this.devices.map(device => device.type));
    return Array.from(deviceTypes);
  }

  /**
   * 验证指令是否可执行
   */
  validateCommand(command: ParsedCommand): { valid: boolean; reason?: string } {
    if (command.type === 'room') {
      if (!command.targetRoomId) {
        return { valid: false, reason: '未找到指定房间' };
      }
      
      const deviceTypes = this.getDeviceTypesInRoom(command.targetRoomId);
      if (deviceTypes.length === 0) {
        return { valid: false, reason: '该房间没有可控制的设备' };
      }
    }

    if (command.type === 'global') {
      const allDeviceTypes = this.getAllDeviceTypes();
      if (allDeviceTypes.length === 0) {
        return { valid: false, reason: '没有可控制的设备' };
      }
    }

    return { valid: true };
  }
}