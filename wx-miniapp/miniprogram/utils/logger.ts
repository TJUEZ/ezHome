// logger.ts
// IoT操作日志工具

export interface LogEntry {
  type: 'system' | 'iot' | 'voice' | 'gesture' | 'motion';
  message: string;
  date: string;
  timeStamp: number;
}

export class Logger {
  private static formatTime(date: Date): string {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const minute = date.getMinutes();
    const second = date.getSeconds();

    return `${year}-${month.toString().padStart(2, '0')}-${day
      .toString()
      .padStart(2, '0')} ${hour.toString().padStart(2, '0')}:${minute
      .toString()
      .padStart(2, '0')}:${second.toString().padStart(2, '0')}`;
  }

  static log(type: LogEntry['type'], message: string) {
    try {
      const logs = wx.getStorageSync('iot_logs') || [];
      const newLog: LogEntry = {
        type,
        message,
        date: this.formatTime(new Date()),
        timeStamp: Date.now(),
      };

      logs.unshift(newLog);

      // 保持最多100条日志
      if (logs.length > 100) {
        logs.splice(100);
      }

      wx.setStorageSync('iot_logs', logs);
      console.log(`[${type.toUpperCase()}] ${message}`);
    } catch (error) {
      console.error('记录日志失败:', error);
    }
  }

  static logSystem(message: string) {
    this.log('system', message);
  }

  static logIoT(message: string) {
    this.log('iot', message);
  }

  static logVoice(message: string) {
    this.log('voice', message);
  }

  static logGesture(message: string) {
    this.log('gesture', message);
  }

  static logMotion(message: string) {
    this.log('motion', message);
  }

  static getLogs(): LogEntry[] {
    try {
      return wx.getStorageSync('iot_logs') || [];
    } catch (error) {
      console.error('获取日志失败:', error);
      return [];
    }
  }

  static clearLogs() {
    try {
      wx.removeStorageSync('iot_logs');
      console.log('日志已清空');
    } catch (error) {
      console.error('清空日志失败:', error);
    }
  }
}
