/**
 * 智能指令管理器
 * 统一管理指令解析、设备控制和配置管理
 */

import DeviceCommandProcessor from './DeviceCommandProcessor';
import { SmartCommandParser, ParsedCommand } from './SmartCommandParser';
import { configManager } from './ConfigManager';
import { SynonymGenerator } from './SynonymGenerator';
import { Room, Device } from '../types/home';

export interface CommandResult {
  success: boolean;
  message: string;
  confidence?: number;
  parsedCommand?: ParsedCommand;
  executionTime?: number;
}

export interface CommandStats {
  totalCommands: number;
  successfulCommands: number;
  failedCommands: number;
  averageConfidence: number;
  mostUsedCommands: Array<{ command: string; count: number }>;
}

export class SmartCommandManager {
  private processor: DeviceCommandProcessor;
  private parser: SmartCommandParser;
  private synonymGenerator: SynonymGenerator;
  private commandHistory: Array<{ command: string; result: CommandResult; timestamp: number }> = [];
  private maxHistorySize = 100;

  constructor(rooms: Room[] = [], devices: Device[] = []) {
    // 初始化同义词生成器并扩展配置
    const baseConfig = configManager.getConfig();
    this.synonymGenerator = new SynonymGenerator(baseConfig);
    const expandedConfig = this.synonymGenerator.expandConfigSynonyms();
    configManager.updateConfig(expandedConfig);
    
    this.processor = new DeviceCommandProcessor(devices, rooms);
    this.parser = new SmartCommandParser(rooms, devices, expandedConfig);
  }

  /**
   * 更新房间和设备数据
   */
  updateData(rooms: Room[], devices: Device[]): void {
    this.processor.updateDevices(devices, rooms);
    this.parser.updateData(rooms, devices);
  }

  /**
   * 执行智能指令
   */
  async executeCommand(
    command: string,
    onControlDevice: (deviceId: string, action: string, value?: any) => Promise<void>
  ): Promise<CommandResult> {
    const startTime = Date.now();
    
    try {
      console.log(`SmartCommandManager: 执行指令: ${command}`);
      
      // 首先尝试智能解析
      const parsedCommand = this.parser.parseCommand(command);
      
      // 执行指令
      const result = await this.processor.processCommand(command, onControlDevice);
      
      const executionTime = Date.now() - startTime;
      
      const commandResult: CommandResult = {
        ...result,
        confidence: parsedCommand?.confidence,
        parsedCommand,
        executionTime
      };
      
      // 记录到历史
      this.addToHistory(command, commandResult);
      
      // 如果解析成功但执行失败，可能需要学习
      if (parsedCommand && !result.success) {
        this.handleFailedCommand(command, parsedCommand, result);
      }
      
      return commandResult;
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorResult: CommandResult = {
        success: false,
        message: `指令执行出错: ${error instanceof Error ? error.message : '未知错误'}`,
        executionTime
      };
      
      this.addToHistory(command, errorResult);
      return errorResult;
    }
  }

  /**
   * 获取指令建议
   */
  getCommandSuggestions(partialCommand: string): string[] {
    const suggestions: string[] = [];
    
    // 基于历史指令的建议
    const historySuggestions = this.getHistoryBasedSuggestions(partialCommand);
    suggestions.push(...historySuggestions);
    
    // 基于模板的建议
    const templateSuggestions = this.getTemplateBasedSuggestions(partialCommand);
    suggestions.push(...templateSuggestions);
    
    // 去重并排序
    return Array.from(new Set(suggestions)).slice(0, 5);
  }

  /**
   * 基于历史的建议
   */
  private getHistoryBasedSuggestions(partialCommand: string): string[] {
    const partial = partialCommand.toLowerCase();
    return this.commandHistory
      .filter(h => h.result.success && h.command.toLowerCase().includes(partial))
      .map(h => h.command)
      .slice(0, 3);
  }

  /**
   * 基于模板的建议
   */
  private getTemplateBasedSuggestions(partialCommand: string): string[] {
    const suggestions: string[] = [];
    const config = configManager.getConfig();
    
    // 如果输入包含房间名，建议房间相关指令
    const rooms = this.parser['rooms'] || [];
    for (const room of rooms) {
      if (partialCommand.includes(room.name) || (room.alias && partialCommand.includes(room.alias))) {
        suggestions.push(`关闭${room.name}的所有电器`);
        suggestions.push(`打开${room.name}的所有电器`);
      }
    }
    
    // 如果输入包含设备类型，建议设备相关指令
    for (const [deviceType, synonyms] of Object.entries(config.deviceSynonyms)) {
      if (synonyms.some(synonym => partialCommand.includes(synonym))) {
        suggestions.push(`关闭所有${synonyms[0]}`);
        suggestions.push(`打开所有${synonyms[0]}`);
      }
    }
    
    return suggestions;
  }

  /**
   * 处理失败的指令
   */
  private handleFailedCommand(command: string, parsedCommand: ParsedCommand, result: CommandResult): void {
    console.log(`SmartCommandManager: 处理失败指令`, { command, parsedCommand, result });
    
    // 这里可以实现学习逻辑，比如：
    // 1. 如果是房间名识别错误，可以学习新的房间同义词
    // 2. 如果是设备类型识别错误，可以学习新的设备同义词
    // 3. 记录失败模式，用于改进解析算法
  }

  /**
   * 添加到历史记录
   */
  private addToHistory(command: string, result: CommandResult): void {
    this.commandHistory.unshift({
      command,
      result,
      timestamp: Date.now()
    });
    
    // 限制历史记录大小
    if (this.commandHistory.length > this.maxHistorySize) {
      this.commandHistory = this.commandHistory.slice(0, this.maxHistorySize);
    }
  }

  /**
   * 获取指令统计
   */
  getCommandStats(): CommandStats {
    const total = this.commandHistory.length;
    const successful = this.commandHistory.filter(h => h.result.success).length;
    const failed = total - successful;
    
    const confidences = this.commandHistory
      .map(h => h.result.confidence)
      .filter(c => c !== undefined) as number[];
    
    const averageConfidence = confidences.length > 0 
      ? confidences.reduce((sum, c) => sum + c, 0) / confidences.length 
      : 0;
    
    // 统计最常用的指令
    const commandCounts = new Map<string, number>();
    this.commandHistory.forEach(h => {
      const count = commandCounts.get(h.command) || 0;
      commandCounts.set(h.command, count + 1);
    });
    
    const mostUsedCommands = Array.from(commandCounts.entries())
      .map(([command, count]) => ({ command, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    return {
      totalCommands: total,
      successfulCommands: successful,
      failedCommands: failed,
      averageConfidence,
      mostUsedCommands
    };
  }

  /**
   * 清除历史记录
   */
  clearHistory(): void {
    this.commandHistory = [];
  }

  /**
   * 获取历史记录
   */
  getHistory(limit?: number): Array<{ command: string; result: CommandResult; timestamp: number }> {
    return limit ? this.commandHistory.slice(0, limit) : [...this.commandHistory];
  }

  /**
   * 导出配置和历史
   */
  exportData(): { config: string; history: any[] } {
    return {
      config: configManager.exportConfig(),
      history: this.commandHistory
    };
  }

  /**
   * 导入配置
   */
  importConfig(configJson: string): boolean {
    return configManager.importConfig(configJson);
  }

  /**
   * 重置配置
   */
  resetConfig(): void {
    configManager.resetToDefault();
    // 重新初始化同义词生成器和解析器
    const baseConfig = configManager.getConfig();
    this.synonymGenerator = new SynonymGenerator(baseConfig);
    const expandedConfig = this.synonymGenerator.expandConfigSynonyms();
    configManager.updateConfig(expandedConfig);
    
    const rooms = this.parser['rooms'] || [];
    const devices = this.parser['devices'] || [];
    this.parser = new SmartCommandParser(rooms, devices, expandedConfig);
  }

  /**
   * 验证指令
   */
  validateCommand(command: string): { valid: boolean; confidence?: number; suggestions?: string[] } {
    const parsedCommand = this.parser.parseCommand(command);
    
    if (!parsedCommand) {
      return {
        valid: false,
        suggestions: this.getCommandSuggestions(command)
      };
    }
    
    const validation = this.parser.validateCommand(parsedCommand);
    
    return {
      valid: validation.isValid,
      confidence: parsedCommand.confidence,
      suggestions: validation.isValid ? [] : this.getCommandSuggestions(command)
    };
  }

  /**
   * 生成指定动作的所有同义词
   */
  generateSynonyms(action: 'on' | 'off'): string[] {
    return this.synonymGenerator.generateActionSynonyms(action);
  }

  /**
   * 生成全局指令的所有同义表达
   */
  generateGlobalSynonyms(): string[] {
    return this.synonymGenerator.generateGlobalCommandSynonyms();
  }

  /**
   * 生成测试用例
   */
  generateTestCases(): { input: string; expected: { type: string; action: string } }[] {
    return this.synonymGenerator.generateTestCases();
  }

  /**
   * 测试同义词识别
   */
  testSynonymRecognition(): { total: number; passed: number; failed: number; details: any[] } {
    const testCases = this.generateTestCases();
    const results = {
      total: testCases.length,
      passed: 0,
      failed: 0,
      details: [] as any[]
    };

    for (const testCase of testCases) {
      const parsed = this.parser.parseCommand(testCase.input);
      const passed = parsed && 
        parsed.type === testCase.expected.type && 
        parsed.action === testCase.expected.action;

      if (passed) {
        results.passed++;
      } else {
        results.failed++;
      }

      results.details.push({
        input: testCase.input,
        expected: testCase.expected,
        actual: parsed ? { type: parsed.type, action: parsed.action } : null,
        passed,
        confidence: parsed?.confidence || 0
      });
    }

    return results;
  }

  /**
   * 获取扩展后的配置信息
   */
  getExpandedConfig() {
    return configManager.getConfig();
  }

  /**
   * 调试指令解析
   */
  debugCommand(command: string): {
    originalCommand: string;
    normalizedCommand: string;
    expandedSynonyms: string[];
    parseResults: any[];
    bestMatch: ParsedCommand | null;
  } {
    const normalizedCommand = command.trim().replace(/\s+/g, '');
    const expandedSynonyms = this.synonymGenerator['expandSynonyms'](normalizedCommand);
    
    const parseResults = [];
    let bestMatch: ParsedCommand | null = null;
    let bestConfidence = 0;

    // 测试所有扩展的同义词
    for (const synonym of expandedSynonyms) {
      const result = this.parser.parseCommand(synonym);
      if (result) {
        parseResults.push({
          synonym,
          result,
          confidence: result.confidence
        });
        
        if (result.confidence > bestConfidence) {
          bestConfidence = result.confidence;
          bestMatch = result;
        }
      }
    }

    return {
      originalCommand: command,
      normalizedCommand,
      expandedSynonyms,
      parseResults,
      bestMatch
    };
  }
}