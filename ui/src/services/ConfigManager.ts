/**
 * 配置管理器
 * 支持动态配置更新和持久化存储
 */

import { CommandConfig, DEFAULT_COMMAND_CONFIG } from './CommandConfig';
import { Room, Device } from '../types/home';

export class ConfigManager {
  private config: CommandConfig;
  private storageKey = 'smart_home_command_config';

  constructor() {
    this.config = this.loadConfig();
  }

  /**
   * 从本地存储加载配置
   */
  private loadConfig(): CommandConfig {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const parsedConfig = JSON.parse(stored);
        // 合并默认配置和存储的配置
        return this.mergeConfigs(DEFAULT_COMMAND_CONFIG, parsedConfig);
      }
    } catch (error) {
      console.warn('ConfigManager: 加载配置失败，使用默认配置', error);
    }
    return { ...DEFAULT_COMMAND_CONFIG };
  }

  /**
   * 保存配置到本地存储
   */
  private saveConfig(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.config));
    } catch (error) {
      console.error('ConfigManager: 保存配置失败', error);
    }
  }

  /**
   * 合并配置
   */
  private mergeConfigs(defaultConfig: CommandConfig, userConfig: Partial<CommandConfig>): CommandConfig {
    return {
      deviceSynonyms: { ...defaultConfig.deviceSynonyms, ...userConfig.deviceSynonyms },
      roomSynonyms: { ...defaultConfig.roomSynonyms, ...userConfig.roomSynonyms },
      actionSynonyms: { ...defaultConfig.actionSynonyms, ...userConfig.actionSynonyms },
      scopeSynonyms: { ...defaultConfig.scopeSynonyms, ...userConfig.scopeSynonyms },
      commandTemplates: userConfig.commandTemplates || defaultConfig.commandTemplates
    };
  }

  /**
   * 获取当前配置
   */
  getConfig(): CommandConfig {
    return { ...this.config };
  }

  /**
   * 更新配置
   */
  updateConfig(updates: Partial<CommandConfig>): void {
    this.config = this.mergeConfigs(this.config, updates);
    this.saveConfig();
  }

  /**
   * 添加设备类型同义词
   */
  addDeviceSynonym(deviceType: string, synonyms: string[]): void {
    if (!this.config.deviceSynonyms[deviceType]) {
      this.config.deviceSynonyms[deviceType] = [];
    }
    
    // 去重添加
    const existing = new Set(this.config.deviceSynonyms[deviceType]);
    synonyms.forEach(synonym => existing.add(synonym));
    this.config.deviceSynonyms[deviceType] = Array.from(existing);
    
    this.saveConfig();
  }

  /**
   * 添加房间同义词
   */
  addRoomSynonym(roomName: string, synonyms: string[]): void {
    if (!this.config.roomSynonyms[roomName]) {
      this.config.roomSynonyms[roomName] = [];
    }
    
    const existing = new Set(this.config.roomSynonyms[roomName]);
    synonyms.forEach(synonym => existing.add(synonym));
    this.config.roomSynonyms[roomName] = Array.from(existing);
    
    this.saveConfig();
  }

  /**
   * 根据实际设备数据自动学习设备类型
   */
  learnFromDevices(devices: Device[]): void {
    const deviceTypes = new Set(devices.map(d => d.type));
    
    deviceTypes.forEach(type => {
      if (!this.config.deviceSynonyms[type]) {
        // 为新设备类型创建基础同义词
        this.config.deviceSynonyms[type] = [type];
        
        // 根据设备类型推断可能的同义词
        const inferredSynonyms = this.inferDeviceSynonyms(type);
        if (inferredSynonyms.length > 0) {
          this.config.deviceSynonyms[type].push(...inferredSynonyms);
        }
      }
    });
    
    this.saveConfig();
  }

  /**
   * 根据房间数据自动学习房间同义词
   */
  learnFromRooms(rooms: Room[]): void {
    rooms.forEach(room => {
      if (!this.config.roomSynonyms[room.name]) {
        this.config.roomSynonyms[room.name] = [room.name];
        
        if (room.alias) {
          this.config.roomSynonyms[room.name].push(room.alias);
        }
        
        // 推断可能的同义词
        const inferredSynonyms = this.inferRoomSynonyms(room.name);
        if (inferredSynonyms.length > 0) {
          this.config.roomSynonyms[room.name].push(...inferredSynonyms);
        }
      }
    });
    
    this.saveConfig();
  }

  /**
   * 推断设备类型同义词
   */
  private inferDeviceSynonyms(deviceType: string): string[] {
    const synonymMap: Record<string, string[]> = {
      'light': ['灯', '照明', '电灯'],
      'lamp': ['灯', '台灯', '落地灯'],
      'ac': ['空调', '冷气', '暖气'],
      'airconditioner': ['空调', '冷气'],
      'fan': ['风扇', '电扇'],
      'socket': ['插座', '电源'],
      'switch': ['开关', '电源开关'],
      'curtain': ['窗帘', '遮阳帘'],
      'blind': ['百叶窗', '遮光帘'],
      'tv': ['电视', '电视机'],
      'television': ['电视', '电视机'],
      'speaker': ['音响', '扬声器'],
      'camera': ['摄像头', '监控'],
      'sensor': ['传感器', '感应器']
    };
    
    const lowerType = deviceType.toLowerCase();
    return synonymMap[lowerType] || [];
  }

  /**
   * 推断房间同义词
   */
  private inferRoomSynonyms(roomName: string): string[] {
    const synonymMap: Record<string, string[]> = {
      '客厅': ['大厅', '起居室', '会客厅'],
      '卧室': ['睡房', '房间', '寝室'],
      '主卧': ['主人房', '主卧室', '主人卧室'],
      '厨房': ['灶间', '烹饪间'],
      '卫生间': ['洗手间', '厕所', '浴室'],
      '书房': ['工作室', '办公室'],
      '阳台': ['露台', '晾台'],
      '餐厅': ['饭厅', '用餐区'],
      '玄关': ['门厅', '入口'],
      '储物间': ['杂物间', '仓库']
    };
    
    return synonymMap[roomName] || [];
  }

  /**
   * 重置为默认配置
   */
  resetToDefault(): void {
    this.config = { ...DEFAULT_COMMAND_CONFIG };
    this.saveConfig();
  }

  /**
   * 导出配置
   */
  exportConfig(): string {
    return JSON.stringify(this.config, null, 2);
  }

  /**
   * 导入配置
   */
  importConfig(configJson: string): boolean {
    try {
      const importedConfig = JSON.parse(configJson);
      this.config = this.mergeConfigs(DEFAULT_COMMAND_CONFIG, importedConfig);
      this.saveConfig();
      return true;
    } catch (error) {
      console.error('ConfigManager: 导入配置失败', error);
      return false;
    }
  }
}

// 单例实例
export const configManager = new ConfigManager();