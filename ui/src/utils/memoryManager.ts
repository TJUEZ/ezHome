// 内存管理工具

import { log, LOG_CATEGORIES } from './logger';

export interface MemoryStats {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
  usedPercent: number;
  timestamp: number;
}

export interface MemoryThresholds {
  warning: number; // 警告阈值 (字节)
  critical: number; // 危险阈值 (字节)
  maxPercent: number; // 最大使用百分比
}

export class MemoryManager {
  private static instance: MemoryManager;
  private monitoringInterval: number | null = null;
  private statsHistory: MemoryStats[] = [];
  private maxHistorySize = 100;
  private thresholds: MemoryThresholds;
  private listeners: ((stats: MemoryStats) => void)[] = [];
  private cleanupCallbacks: (() => void)[] = [];

  private constructor() {
    this.thresholds = {
      warning: 100 * 1024 * 1024, // 100MB
      critical: 200 * 1024 * 1024, // 200MB
      maxPercent: 80, // 80%
    };
  }

  public static getInstance(): MemoryManager {
    if (!MemoryManager.instance) {
      MemoryManager.instance = new MemoryManager();
    }
    return MemoryManager.instance;
  }

  public setThresholds(thresholds: Partial<MemoryThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  public addListener(listener: (stats: MemoryStats) => void): void {
    this.listeners.push(listener);
  }

  public removeListener(listener: (stats: MemoryStats) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  public addCleanupCallback(callback: () => void): void {
    this.cleanupCallbacks.push(callback);
  }

  public removeCleanupCallback(callback: () => void): void {
    const index = this.cleanupCallbacks.indexOf(callback);
    if (index > -1) {
      this.cleanupCallbacks.splice(index, 1);
    }
  }

  public getCurrentStats(): MemoryStats | null {
    if (!this.isMemoryAPIAvailable()) {
      return null;
    }

    const memory = (performance as any).memory;
    const stats: MemoryStats = {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
      usedPercent: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100,
      timestamp: Date.now(),
    };

    return stats;
  }

  public startMonitoring(intervalMs = 5000): void {
    if (this.monitoringInterval !== null) {
      this.stopMonitoring();
    }

    if (!this.isMemoryAPIAvailable()) {
      log.warn(LOG_CATEGORIES.PERFORMANCE, '内存API不可用，无法启动内存监控');
      return;
    }

    log.info(LOG_CATEGORIES.PERFORMANCE, `启动内存监控，间隔: ${intervalMs}ms`);

    this.monitoringInterval = window.setInterval(() => {
      const stats = this.getCurrentStats();
      if (stats) {
        this.recordStats(stats);
        this.checkThresholds(stats);
        this.notifyListeners(stats);
      }
    }, intervalMs);
  }

  public stopMonitoring(): void {
    if (this.monitoringInterval !== null) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
      log.info(LOG_CATEGORIES.PERFORMANCE, '停止内存监控');
    }
  }

  public getStatsHistory(): MemoryStats[] {
    return [...this.statsHistory];
  }

  public clearHistory(): void {
    this.statsHistory = [];
  }

  public getMemoryTrend(minutes = 5): {
    trend: 'increasing' | 'decreasing' | 'stable';
    changePercent: number;
    avgUsage: number;
  } {
    const cutoffTime = Date.now() - minutes * 60 * 1000;
    const recentStats = this.statsHistory.filter(stat => stat.timestamp >= cutoffTime);

    if (recentStats.length < 2) {
      return { trend: 'stable', changePercent: 0, avgUsage: 0 };
    }

    const firstStat = recentStats[0];
    const lastStat = recentStats[recentStats.length - 1];
    const changePercent = ((lastStat.usedJSHeapSize - firstStat.usedJSHeapSize) / firstStat.usedJSHeapSize) * 100;
    const avgUsage = recentStats.reduce((sum, stat) => sum + stat.usedJSHeapSize, 0) / recentStats.length;

    let trend: 'increasing' | 'decreasing' | 'stable';
    if (Math.abs(changePercent) < 5) {
      trend = 'stable';
    } else if (changePercent > 0) {
      trend = 'increasing';
    } else {
      trend = 'decreasing';
    }

    return { trend, changePercent, avgUsage };
  }

  public async forceGarbageCollection(): Promise<boolean> {
    try {
      // 尝试手动触发垃圾回收（仅在开发环境或特定浏览器中可用）
      if ((window as any).gc) {
        (window as any).gc();
        log.info(LOG_CATEGORIES.PERFORMANCE, '手动触发垃圾回收');
        return true;
      }

      // 备用方法：创建大量对象然后释放，希望触发GC
      const largeArray = new Array(1000000).fill(null);
      largeArray.length = 0;

      // 执行清理回调
      this.executeCleanupCallbacks();

      log.info(LOG_CATEGORIES.PERFORMANCE, '尝试触发垃圾回收（备用方法）');
      return true;
    } catch (error) {
      log.error(LOG_CATEGORIES.PERFORMANCE, '强制垃圾回收失败', error);
      return false;
    }
  }

  public async optimizeMemory(): Promise<void> {
    log.info(LOG_CATEGORIES.PERFORMANCE, '开始内存优化');

    // 执行所有清理回调
    this.executeCleanupCallbacks();

    // 清理历史数据
    if (this.statsHistory.length > this.maxHistorySize / 2) {
      this.statsHistory = this.statsHistory.slice(-this.maxHistorySize / 2);
    }

    // 尝试垃圾回收
    await this.forceGarbageCollection();

    // 等待一段时间让GC完成
    await new Promise(resolve => setTimeout(resolve, 100));

    const stats = this.getCurrentStats();
    if (stats) {
      log.info(LOG_CATEGORIES.PERFORMANCE, '内存优化完成', {
        usedMB: (stats.usedJSHeapSize / 1024 / 1024).toFixed(2),
        usedPercent: stats.usedPercent.toFixed(2),
      });
    }
  }

  public getMemoryPressureLevel(): 'low' | 'medium' | 'high' | 'critical' {
    const stats = this.getCurrentStats();
    if (!stats) {
      return 'low';
    }

    if (stats.usedJSHeapSize >= this.thresholds.critical) {
      return 'critical';
    } else if (stats.usedJSHeapSize >= this.thresholds.warning) {
      return 'high';
    } else if (stats.usedPercent >= this.thresholds.maxPercent) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  public formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }

  private isMemoryAPIAvailable(): boolean {
    return typeof performance !== 'undefined' && 
           'memory' in performance && 
           typeof (performance as any).memory === 'object';
  }

  private recordStats(stats: MemoryStats): void {
    this.statsHistory.push(stats);
    if (this.statsHistory.length > this.maxHistorySize) {
      this.statsHistory = this.statsHistory.slice(-this.maxHistorySize);
    }
  }

  private checkThresholds(stats: MemoryStats): void {
    const usedMB = stats.usedJSHeapSize / 1024 / 1024;
    const warningMB = this.thresholds.warning / 1024 / 1024;
    const criticalMB = this.thresholds.critical / 1024 / 1024;

    if (stats.usedJSHeapSize >= this.thresholds.critical) {
      log.error(LOG_CATEGORIES.PERFORMANCE, 
        `内存使用达到危险水平: ${usedMB.toFixed(2)}MB (阈值: ${criticalMB.toFixed(2)}MB)`);
      
      // 自动执行内存优化
      this.optimizeMemory();
    } else if (stats.usedJSHeapSize >= this.thresholds.warning) {
      log.warn(LOG_CATEGORIES.PERFORMANCE, 
        `内存使用达到警告水平: ${usedMB.toFixed(2)}MB (阈值: ${warningMB.toFixed(2)}MB)`);
    } else if (stats.usedPercent >= this.thresholds.maxPercent) {
      log.warn(LOG_CATEGORIES.PERFORMANCE, 
        `内存使用百分比过高: ${stats.usedPercent.toFixed(2)}% (阈值: ${this.thresholds.maxPercent}%)`);
    }
  }

  private notifyListeners(stats: MemoryStats): void {
    this.listeners.forEach(listener => {
      try {
        listener(stats);
      } catch (error) {
        log.error(LOG_CATEGORIES.PERFORMANCE, '内存监控监听器错误', error);
      }
    });
  }

  private executeCleanupCallbacks(): void {
    this.cleanupCallbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        log.error(LOG_CATEGORIES.PERFORMANCE, '内存清理回调错误', error);
      }
    });
  }
}

// 创建全局内存管理器实例
export const memoryManager = MemoryManager.getInstance();

// 便捷函数
export const memory = {
  getCurrentStats: () => memoryManager.getCurrentStats(),
  startMonitoring: (intervalMs?: number) => memoryManager.startMonitoring(intervalMs),
  stopMonitoring: () => memoryManager.stopMonitoring(),
  optimizeMemory: () => memoryManager.optimizeMemory(),
  getPressureLevel: () => memoryManager.getMemoryPressureLevel(),
  formatBytes: (bytes: number) => memoryManager.formatBytes(bytes),
  addCleanupCallback: (callback: () => void) => memoryManager.addCleanupCallback(callback),
  removeCleanupCallback: (callback: () => void) => memoryManager.removeCleanupCallback(callback),
};

export default MemoryManager;