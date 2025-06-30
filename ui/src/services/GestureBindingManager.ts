/**
 * 手势绑定管理器
 * 管理手势与指令的绑定关系、手势学习和识别
 */

import { SmartCommandManager } from './SmartCommandManager';

export interface GestureBinding {
  id: string;
  gestureName: string;
  gestureType: string;
  command: string;
  confidence: number;
  createdAt: Date;
  lastUsed?: Date;
  useCount: number;
  isActive: boolean;
  customGestureData?: any; // 自定义手势的特征数据
}

export interface GestureRecognitionResult {
  gestureType: string;
  confidence: number;
  timestamp: Date;
}

export interface GestureLearningSession {
  id: string;
  gestureName: string;
  command: string;
  samples: any[]; // 手势样本数据
  isComplete: boolean;
  createdAt: Date;
}

export class GestureBindingManager {
  private bindings: Map<string, GestureBinding> = new Map();
  private learningSession: GestureLearningSession | null = null;
  private commandManager: SmartCommandManager;
  private storageKey = 'gesture_bindings';
  private isMonitoring = false;
  private onGestureDetected?: (gesture: GestureRecognitionResult, binding?: GestureBinding) => void;
  private onCommandExecuted?: (command: string, success: boolean) => void;

  constructor(commandManager: SmartCommandManager) {
    this.commandManager = commandManager;
    this.loadBindings();
  }

  /**
   * 开始手势学习会话
   */
  startLearningSession(gestureName: string, command: string): string {
    const sessionId = `session_${Date.now()}`;
    this.learningSession = {
      id: sessionId,
      gestureName,
      command,
      samples: [],
      isComplete: false,
      createdAt: new Date()
    };
    
    console.log(`开始手势学习会话: ${gestureName} -> ${command}`);
    return sessionId;
  }

  /**
   * 添加手势样本到学习会话
   */
  addGestureSample(gestureData: any): boolean {
    if (!this.learningSession) {
      console.error('没有活动的学习会话');
      return false;
    }

    this.learningSession.samples.push({
      data: gestureData,
      timestamp: new Date()
    });

    console.log(`添加手势样本，当前样本数: ${this.learningSession.samples.length}`);
    
    // 如果样本数量足够，可以完成学习
    if (this.learningSession.samples.length >= 3) {
      return this.completeLearningSession();
    }

    return true;
  }

  /**
   * 完成手势学习会话
   */
  completeLearningSession(): boolean {
    if (!this.learningSession || this.learningSession.samples.length < 3) {
      console.error('学习会话无效或样本不足');
      return false;
    }

    // 创建手势绑定
    const binding: GestureBinding = {
      id: `gesture_${Date.now()}`,
      gestureName: this.learningSession.gestureName,
      gestureType: 'custom',
      command: this.learningSession.command,
      confidence: 0.8, // 初始置信度
      createdAt: new Date(),
      useCount: 0,
      isActive: true,
      customGestureData: {
        samples: this.learningSession.samples,
        features: this.extractGestureFeatures(this.learningSession.samples)
      }
    };

    this.bindings.set(binding.id, binding);
    this.saveBindings();
    
    console.log(`手势学习完成: ${binding.gestureName}`);
    this.learningSession = null;
    return true;
  }

  /**
   * 取消手势学习会话
   */
  cancelLearningSession(): void {
    if (this.learningSession) {
      console.log(`取消手势学习会话: ${this.learningSession.gestureName}`);
      this.learningSession = null;
    }
  }

  /**
   * 绑定预定义手势到指令
   */
  bindPredefinedGesture(gestureType: string, gestureName: string, command: string): string {
    const binding: GestureBinding = {
      id: `gesture_${Date.now()}`,
      gestureName,
      gestureType,
      command,
      confidence: 0.9, // 预定义手势有更高的初始置信度
      createdAt: new Date(),
      useCount: 0,
      isActive: true
    };

    this.bindings.set(binding.id, binding);
    this.saveBindings();
    
    console.log(`绑定预定义手势: ${gestureName} (${gestureType}) -> ${command}`);
    return binding.id;
  }

  /**
   * 开始手势监控
   */
  startMonitoring(
    onGestureDetected?: (gesture: GestureRecognitionResult, binding?: GestureBinding) => void,
    onCommandExecuted?: (command: string, success: boolean) => void
  ): void {
    this.isMonitoring = true;
    this.onGestureDetected = onGestureDetected;
    this.onCommandExecuted = onCommandExecuted;
    console.log('开始手势监控');
  }

  /**
   * 停止手势监控
   */
  stopMonitoring(): void {
    this.isMonitoring = false;
    this.onGestureDetected = undefined;
    this.onCommandExecuted = undefined;
    console.log('停止手势监控');
  }

  /**
   * 处理检测到的手势
   */
  async handleDetectedGesture(
    gestureType: string,
    confidence: number,
    gestureData?: any,
    onControlDevice?: (deviceId: string, action: string, value?: any) => Promise<void>
  ): Promise<boolean> {
    if (!this.isMonitoring) {
      return false;
    }

    const gestureResult: GestureRecognitionResult = {
      gestureType,
      confidence,
      timestamp: new Date()
    };

    // 查找匹配的绑定
    const binding = this.findMatchingBinding(gestureType, confidence, gestureData);
    
    // 通知手势检测
    if (this.onGestureDetected) {
      this.onGestureDetected(gestureResult, binding);
    }

    // 如果找到绑定且置信度足够，执行指令
    if (binding && confidence >= 0.7) {
      return await this.executeGestureCommand(binding, onControlDevice);
    }

    return false;
  }

  /**
   * 查找匹配的手势绑定
   */
  private findMatchingBinding(
    gestureType: string,
    confidence: number,
    gestureData?: any
  ): GestureBinding | undefined {
    const activeBindings = Array.from(this.bindings.values()).filter(b => b.isActive);
    
    // 首先查找预定义手势的精确匹配
    const exactMatch = activeBindings.find(b => 
      b.gestureType === gestureType && b.gestureType !== 'custom'
    );
    
    if (exactMatch) {
      return exactMatch;
    }

    // 对于自定义手势，需要进行特征匹配
    if (gestureData) {
      const customBindings = activeBindings.filter(b => b.gestureType === 'custom');
      for (const binding of customBindings) {
        if (this.matchCustomGesture(binding, gestureData, confidence)) {
          return binding;
        }
      }
    }

    return undefined;
  }

  /**
   * 匹配自定义手势
   */
  private matchCustomGesture(
    binding: GestureBinding,
    gestureData: any,
    confidence: number
  ): boolean {
    if (!binding.customGestureData || !binding.customGestureData.features) {
      return false;
    }

    // 提取当前手势特征
    const currentFeatures = this.extractGestureFeatures([{ data: gestureData }]);
    
    // 计算特征相似度
    const similarity = this.calculateFeatureSimilarity(
      binding.customGestureData.features,
      currentFeatures
    );

    // 如果相似度足够高，认为匹配
    return similarity >= 0.8;
  }

  /**
   * 执行手势指令
   */
  private async executeGestureCommand(
    binding: GestureBinding,
    onControlDevice?: (deviceId: string, action: string, value?: any) => Promise<void>
  ): Promise<boolean> {
    try {
      console.log(`执行手势指令: ${binding.gestureName} -> ${binding.command}`);
      
      if (!onControlDevice) {
        console.error('设备控制函数未提供');
        return false;
      }

      // 使用智能命令管理器执行指令
      const result = await this.commandManager.executeCommand(
        binding.command, 
        async (deviceId: string, action: string, value?: any) => {
          return await onControlDevice(deviceId, action, value);
        }
      );
      
      // 更新绑定统计
      binding.lastUsed = new Date();
      binding.useCount++;
      this.saveBindings();
      
      // 通知指令执行结果
      if (this.onCommandExecuted) {
        this.onCommandExecuted(binding.command, result.success);
      }
      
      return result.success;
    } catch (error) {
      console.error('执行手势指令失败:', error);
      if (this.onCommandExecuted) {
        this.onCommandExecuted(binding.command, false);
      }
      return false;
    }
  }

  /**
   * 提取手势特征
   */
  private extractGestureFeatures(samples: any[]): any {
    // 这里实现手势特征提取逻辑
    // 可以提取手部关键点的相对位置、运动轨迹等特征
    return {
      sampleCount: samples.length,
      averageConfidence: samples.reduce((sum, s) => sum + (s.confidence || 0.5), 0) / samples.length,
      timestamp: new Date()
    };
  }

  /**
   * 计算特征相似度
   */
  private calculateFeatureSimilarity(features1: any, features2: any): number {
    // 简单的相似度计算，实际应用中可以使用更复杂的算法
    return 0.85; // 临时返回固定值
  }

  /**
   * 获取所有绑定
   */
  getAllBindings(): GestureBinding[] {
    return Array.from(this.bindings.values());
  }

  /**
   * 获取活动绑定
   */
  getActiveBindings(): GestureBinding[] {
    return Array.from(this.bindings.values()).filter(b => b.isActive);
  }

  /**
   * 删除绑定
   */
  deleteBinding(bindingId: string): boolean {
    const deleted = this.bindings.delete(bindingId);
    if (deleted) {
      this.saveBindings();
      console.log(`删除手势绑定: ${bindingId}`);
    }
    return deleted;
  }

  /**
   * 切换绑定状态
   */
  toggleBinding(bindingId: string): boolean {
    const binding = this.bindings.get(bindingId);
    if (binding) {
      binding.isActive = !binding.isActive;
      this.saveBindings();
      console.log(`切换手势绑定状态: ${bindingId} -> ${binding.isActive}`);
      return true;
    }
    return false;
  }

  /**
   * 更新绑定指令
   */
  updateBindingCommand(bindingId: string, newCommand: string): boolean {
    const binding = this.bindings.get(bindingId);
    if (binding) {
      binding.command = newCommand;
      this.saveBindings();
      console.log(`更新手势绑定指令: ${bindingId} -> ${newCommand}`);
      return true;
    }
    return false;
  }

  /**
   * 获取当前学习会话
   */
  getCurrentLearningSession(): GestureLearningSession | null {
    return this.learningSession;
  }

  /**
   * 获取绑定统计
   */
  getBindingStats(): {
    totalBindings: number;
    activeBindings: number;
    customGestures: number;
    predefinedGestures: number;
    mostUsedGestures: Array<{ name: string; useCount: number }>;
  } {
    const allBindings = this.getAllBindings();
    const activeBindings = allBindings.filter(b => b.isActive);
    const customGestures = allBindings.filter(b => b.gestureType === 'custom');
    const predefinedGestures = allBindings.filter(b => b.gestureType !== 'custom');
    
    const mostUsedGestures = allBindings
      .sort((a, b) => b.useCount - a.useCount)
      .slice(0, 5)
      .map(b => ({ name: b.gestureName, useCount: b.useCount }));

    return {
      totalBindings: allBindings.length,
      activeBindings: activeBindings.length,
      customGestures: customGestures.length,
      predefinedGestures: predefinedGestures.length,
      mostUsedGestures
    };
  }

  /**
   * 保存绑定到本地存储
   */
  private saveBindings(): void {
    try {
      const bindingsArray = Array.from(this.bindings.entries());
      localStorage.setItem(this.storageKey, JSON.stringify(bindingsArray));
    } catch (error) {
      console.error('保存手势绑定失败:', error);
    }
  }

  /**
   * 从本地存储加载绑定
   */
  private loadBindings(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const bindingsArray = JSON.parse(stored);
        this.bindings = new Map(bindingsArray.map(([id, binding]: [string, any]) => [
          id,
          {
            ...binding,
            createdAt: new Date(binding.createdAt),
            lastUsed: binding.lastUsed ? new Date(binding.lastUsed) : undefined
          }
        ]));
        console.log(`加载了 ${this.bindings.size} 个手势绑定`);
      }
    } catch (error) {
      console.error('加载手势绑定失败:', error);
      this.bindings = new Map();
    }
  }

  /**
   * 导出绑定数据
   */
  exportBindings(): string {
    const bindingsArray = Array.from(this.bindings.entries());
    return JSON.stringify(bindingsArray, null, 2);
  }

  /**
   * 导入绑定数据
   */
  importBindings(bindingsJson: string): boolean {
    try {
      const bindingsArray = JSON.parse(bindingsJson);
      this.bindings = new Map(bindingsArray.map(([id, binding]: [string, any]) => [
        id,
        {
          ...binding,
          createdAt: new Date(binding.createdAt),
          lastUsed: binding.lastUsed ? new Date(binding.lastUsed) : undefined
        }
      ]));
      this.saveBindings();
      console.log(`导入了 ${this.bindings.size} 个手势绑定`);
      return true;
    } catch (error) {
      console.error('导入手势绑定失败:', error);
      return false;
    }
  }

  /**
   * 清除所有绑定
   */
  clearAllBindings(): void {
    this.bindings.clear();
    this.saveBindings();
    console.log('清除所有手势绑定');
  }
}