// performance-optimizer.js
// 性能优化工具

const { Logger } = require('./logger');

class PerformanceOptimizer {
  constructor() {
    this.metrics = {
      apiCalls: 0,
      apiResponseTimes: [],
      memoryUsage: [],
      recognitionEvents: 0,
      errors: 0,
    };

    this.optimizations = {
      debounceTimers: new Map(),
      requestCache: new Map(),
      cacheTimeout: 30000, // 30秒缓存
    };
  }

  // 记录API调用性能
  recordApiCall(startTime, endTime, success = true) {
    const responseTime = endTime - startTime;
    this.metrics.apiCalls++;
    this.metrics.apiResponseTimes.push(responseTime);

    if (!success) {
      this.metrics.errors++;
    }

    // 保持最近100次记录
    if (this.metrics.apiResponseTimes.length > 100) {
      this.metrics.apiResponseTimes.shift();
    }

    Logger.logSystem(`API调用耗时: ${responseTime}ms`);
  }

  // 获取API性能统计
  getApiPerformanceStats() {
    if (this.metrics.apiResponseTimes.length === 0) {
      return null;
    }

    const times = this.metrics.apiResponseTimes;
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const min = Math.min(...times);
    const max = Math.max(...times);

    return {
      totalCalls: this.metrics.apiCalls,
      averageResponseTime: Math.round(avg),
      minResponseTime: min,
      maxResponseTime: max,
      errorRate: ((this.metrics.errors / this.metrics.apiCalls) * 100).toFixed(
        1
      ),
      recentCalls: times.length,
    };
  }

  // 防抖优化
  debounce(key, func, delay = 300) {
    if (this.optimizations.debounceTimers.has(key)) {
      clearTimeout(this.optimizations.debounceTimers.get(key));
    }

    const timer = setTimeout(() => {
      func();
      this.optimizations.debounceTimers.delete(key);
    }, delay);

    this.optimizations.debounceTimers.set(key, timer);
  }

  // 请求缓存优化
  getCachedRequest(key) {
    const cached = this.optimizations.requestCache.get(key);
    if (
      cached &&
      Date.now() - cached.timestamp < this.optimizations.cacheTimeout
    ) {
      Logger.logSystem(`使用缓存数据: ${key}`);
      return cached.data;
    }
    return null;
  }

  // 设置请求缓存
  setCachedRequest(key, data) {
    this.optimizations.requestCache.set(key, {
      data,
      timestamp: Date.now(),
    });

    // 清理过期缓存
    this.cleanExpiredCache();
  }

  // 清理过期缓存
  cleanExpiredCache() {
    const now = Date.now();
    for (const [key, value] of this.optimizations.requestCache.entries()) {
      if (now - value.timestamp > this.optimizations.cacheTimeout) {
        this.optimizations.requestCache.delete(key);
      }
    }
  }

  // 内存使用监控
  recordMemoryUsage() {
    try {
      const systemInfo = wx.getSystemInfoSync();
      const memoryInfo = {
        timestamp: Date.now(),
        available: systemInfo.memorySize || 0,
        platform: systemInfo.platform,
        version: systemInfo.version,
      };

      this.metrics.memoryUsage.push(memoryInfo);

      // 保持最近50次记录
      if (this.metrics.memoryUsage.length > 50) {
        this.metrics.memoryUsage.shift();
      }

      Logger.logSystem(`内存使用记录: ${memoryInfo.available}MB`);
    } catch (error) {
      Logger.logSystem(`内存监控失败: ${error.message}`);
    }
  }

  // 获取内存使用统计
  getMemoryStats() {
    if (this.metrics.memoryUsage.length === 0) {
      return null;
    }

    const recent = this.metrics.memoryUsage.slice(-10);
    const avgMemory =
      recent.reduce((sum, item) => sum + item.available, 0) / recent.length;

    return {
      currentMemory: recent[recent.length - 1]?.available || 0,
      averageMemory: Math.round(avgMemory),
      recordCount: this.metrics.memoryUsage.length,
      platform: recent[0]?.platform || 'unknown',
    };
  }

  // 识别事件计数
  recordRecognitionEvent() {
    this.metrics.recognitionEvents++;
  }

  // 获取识别性能统计
  getRecognitionStats() {
    return {
      totalEvents: this.metrics.recognitionEvents,
      eventsPerMinute: this.calculateEventsPerMinute(),
    };
  }

  // 计算每分钟事件数
  calculateEventsPerMinute() {
    // 简化计算，实际应该基于时间窗口
    return Math.round(this.metrics.recognitionEvents / 5); // 假设运行5分钟
  }

  // 优化建议
  getOptimizationSuggestions() {
    const suggestions = [];
    const apiStats = this.getApiPerformanceStats();
    const memoryStats = this.getMemoryStats();

    if (apiStats) {
      if (apiStats.averageResponseTime > 2000) {
        suggestions.push('API响应时间较慢，建议检查网络连接');
      }

      if (parseFloat(apiStats.errorRate) > 10) {
        suggestions.push('API错误率较高，建议检查服务状态');
      }
    }

    if (memoryStats) {
      if (memoryStats.currentMemory < 100) {
        suggestions.push('可用内存较低，建议重启应用');
      }
    }

    if (this.optimizations.requestCache.size > 50) {
      suggestions.push('缓存数据较多，建议清理缓存');
    }

    if (suggestions.length === 0) {
      suggestions.push('系统运行良好，无需优化');
    }

    return suggestions;
  }

  // 生成性能报告
  generatePerformanceReport() {
    const apiStats = this.getApiPerformanceStats();
    const memoryStats = this.getMemoryStats();
    const recognitionStats = this.getRecognitionStats();
    const suggestions = this.getOptimizationSuggestions();

    return {
      timestamp: new Date().toLocaleString(),
      api: apiStats,
      memory: memoryStats,
      recognition: recognitionStats,
      cache: {
        size: this.optimizations.requestCache.size,
        debounceTimers: this.optimizations.debounceTimers.size,
      },
      suggestions,
      summary: {
        healthy:
          suggestions.length === 1 && suggestions[0].includes('运行良好'),
        totalMetrics: this.metrics.apiCalls + this.metrics.recognitionEvents,
      },
    };
  }

  // 清理所有数据
  reset() {
    this.metrics = {
      apiCalls: 0,
      apiResponseTimes: [],
      memoryUsage: [],
      recognitionEvents: 0,
      errors: 0,
    };

    // 清理定时器
    for (const timer of this.optimizations.debounceTimers.values()) {
      clearTimeout(timer);
    }

    this.optimizations.debounceTimers.clear();
    this.optimizations.requestCache.clear();

    Logger.logSystem('性能数据已重置');
  }

  // 自动优化
  autoOptimize() {
    Logger.logSystem('开始自动优化...');

    // 清理过期缓存
    this.cleanExpiredCache();

    // 清理过期防抖定时器
    const now = Date.now();
    for (const [key, timer] of this.optimizations.debounceTimers.entries()) {
      if (now - timer > 60000) {
        // 1分钟后清理
        clearTimeout(timer);
        this.optimizations.debounceTimers.delete(key);
      }
    }

    Logger.logSystem('自动优化完成');
  }
}

// 创建全局实例
const performanceOptimizer = new PerformanceOptimizer();

module.exports = {
  PerformanceOptimizer,
  performanceOptimizer,
};
