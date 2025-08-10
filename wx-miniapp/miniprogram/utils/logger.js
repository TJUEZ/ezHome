// logger.js
// IoT操作日志工具

function formatTime(date) {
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

const Logger = {
  log(type, message) {
    try {
      const logs = wx.getStorageSync('iot_logs') || [];
      const newLog = {
        type,
        message,
        date: formatTime(new Date()),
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
  },

  logSystem(message) {
    this.log('system', message);
  },

  logIoT(message) {
    this.log('iot', message);
  },

  logVoice(message) {
    this.log('voice', message);
  },

  logGesture(message) {
    this.log('gesture', message);
  },

  logMotion(message) {
    this.log('motion', message);
  },

  getLogs() {
    try {
      return wx.getStorageSync('iot_logs') || [];
    } catch (error) {
      console.error('获取日志失败:', error);
      return [];
    }
  },

  clearLogs() {
    try {
      wx.removeStorageSync('iot_logs');
      console.log('日志已清空');
    } catch (error) {
      console.error('清空日志失败:', error);
    }
  },
};

module.exports = {
  Logger,
};
