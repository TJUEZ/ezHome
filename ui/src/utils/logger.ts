// 日志管理器

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogEntry {
  timestamp: number;
  level: LogLevel;
  category: string;
  message: string;
  data?: any;
  stack?: string;
}

export class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];
  private maxLogs = 1000;
  private logLevel = LogLevel.INFO;
  private categories = new Set<string>();
  private listeners: ((entry: LogEntry) => void)[] = [];

  private constructor() {
    // 私有构造函数，实现单例模式
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  public setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  public setMaxLogs(max: number): void {
    this.maxLogs = max;
    this.trimLogs();
  }

  public addListener(listener: (entry: LogEntry) => void): void {
    this.listeners.push(listener);
  }

  public removeListener(listener: (entry: LogEntry) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  private log(level: LogLevel, category: string, message: string, data?: any): void {
    if (level < this.logLevel) {
      return;
    }

    const entry: LogEntry = {
      timestamp: Date.now(),
      level,
      category,
      message,
      data,
      stack: level >= LogLevel.ERROR ? new Error().stack : undefined,
    };

    this.logs.push(entry);
    this.categories.add(category);
    this.trimLogs();

    // 通知监听器
    this.listeners.forEach(listener => {
      try {
        listener(entry);
      } catch (error) {
        console.error('日志监听器错误:', error);
      }
    });

    // 输出到控制台
    this.outputToConsole(entry);
  }

  private outputToConsole(entry: LogEntry): void {
    const timestamp = new Date(entry.timestamp).toISOString();
    const prefix = `[${timestamp}] [${entry.category}]`;
    const message = `${prefix} ${entry.message}`;

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(message, entry.data);
        break;
      case LogLevel.INFO:
        console.info(message, entry.data);
        break;
      case LogLevel.WARN:
        console.warn(message, entry.data);
        break;
      case LogLevel.ERROR:
        console.error(message, entry.data);
        if (entry.stack) {
          console.error('Stack trace:', entry.stack);
        }
        break;
    }
  }

  private trimLogs(): void {
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  public debug(category: string, message: string, data?: any): void {
    this.log(LogLevel.DEBUG, category, message, data);
  }

  public info(category: string, message: string, data?: any): void {
    this.log(LogLevel.INFO, category, message, data);
  }

  public warn(category: string, message: string, data?: any): void {
    this.log(LogLevel.WARN, category, message, data);
  }

  public error(category: string, message: string, data?: any): void {
    this.log(LogLevel.ERROR, category, message, data);
  }

  public getLogs(category?: string, level?: LogLevel): LogEntry[] {
    let filteredLogs = this.logs;

    if (category) {
      filteredLogs = filteredLogs.filter(log => log.category === category);
    }

    if (level !== undefined) {
      filteredLogs = filteredLogs.filter(log => log.level >= level);
    }

    return [...filteredLogs];
  }

  public getCategories(): string[] {
    return Array.from(this.categories);
  }

  public clearLogs(category?: string): void {
    if (category) {
      this.logs = this.logs.filter(log => log.category !== category);
    } else {
      this.logs = [];
      this.categories.clear();
    }
  }

  public exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  public getStats(): {
    totalLogs: number;
    categories: number;
    levelCounts: Record<string, number>;
    oldestLog?: number;
    newestLog?: number;
  } {
    const levelCounts: Record<string, number> = {
      DEBUG: 0,
      INFO: 0,
      WARN: 0,
      ERROR: 0,
    };

    this.logs.forEach(log => {
      const levelName = LogLevel[log.level];
      levelCounts[levelName] = (levelCounts[levelName] || 0) + 1;
    });

    return {
      totalLogs: this.logs.length,
      categories: this.categories.size,
      levelCounts,
      oldestLog: this.logs.length > 0 ? this.logs[0].timestamp : undefined,
      newestLog: this.logs.length > 0 ? this.logs[this.logs.length - 1].timestamp : undefined,
    };
  }
}

// 创建全局日志实例
const logger = Logger.getInstance();

// 导出便捷的日志函数
export const log = {
  debug: (category: string, message: string, data?: any) => logger.debug(category, message, data),
  info: (category: string, message: string, data?: any) => logger.info(category, message, data),
  warn: (category: string, message: string, data?: any) => logger.warn(category, message, data),
  error: (category: string, message: string, data?: any) => logger.error(category, message, data),
};

// 导出日志类别常量
export const LOG_CATEGORIES = {
  MEDIAPIPE: 'MediaPipe',
  CAMERA: 'Camera',
  GESTURE: 'Gesture',
  PERFORMANCE: 'Performance',
  UI: 'UI',
  ERROR: 'Error',
  SYSTEM: 'System',
} as const;

// 性能日志记录器
export class PerformanceLogger {
  private static measurements = new Map<string, number>();
  private static logger = Logger.getInstance();

  public static start(name: string): void {
    this.measurements.set(name, performance.now());
  }

  public static end(name: string, category = LOG_CATEGORIES.PERFORMANCE): number {
    const startTime = this.measurements.get(name);
    if (startTime === undefined) {
      this.logger.warn(category, `性能测量 '${name}' 未找到开始时间`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.measurements.delete(name);

    this.logger.debug(category, `性能测量: ${name}`, { duration: `${duration.toFixed(2)}ms` });
    return duration;
  }

  public static measure<T>(name: string, fn: () => T, category = LOG_CATEGORIES.PERFORMANCE): T {
    this.start(name);
    try {
      const result = fn();
      this.end(name, category);
      return result;
    } catch (error) {
      this.end(name, category);
      throw error;
    }
  }

  public static async measureAsync<T>(
    name: string,
    fn: () => Promise<T>,
    category = LOG_CATEGORIES.PERFORMANCE
  ): Promise<T> {
    this.start(name);
    try {
      const result = await fn();
      this.end(name, category);
      return result;
    } catch (error) {
      this.end(name, category);
      throw error;
    }
  }
}

// 错误日志记录器
export class ErrorLogger {
  private static logger = Logger.getInstance();
  private static errorCounts = new Map<string, number>();
  private static lastErrors = new Map<string, number>();

  public static logError(
    category: string,
    error: Error | string,
    context?: any,
    throttleMs = 1000
  ): void {
    const errorKey = typeof error === 'string' ? error : error.message;
    const now = Date.now();
    const lastTime = this.lastErrors.get(errorKey) || 0;

    // 错误节流
    if (now - lastTime < throttleMs) {
      return;
    }

    this.lastErrors.set(errorKey, now);
    const count = (this.errorCounts.get(errorKey) || 0) + 1;
    this.errorCounts.set(errorKey, count);

    const message = typeof error === 'string' ? error : error.message;
    const data = {
      count,
      context,
      stack: typeof error === 'object' ? error.stack : undefined,
    };

    this.logger.error(category, message, data);
  }

  public static getErrorStats(): Record<string, number> {
    return Object.fromEntries(this.errorCounts);
  }

  public static clearErrorStats(): void {
    this.errorCounts.clear();
    this.lastErrors.clear();
  }
}

export { logger };
export default Logger;