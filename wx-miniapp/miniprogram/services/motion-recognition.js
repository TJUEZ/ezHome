// motion-recognition.js
// 动作识别服务 - 基于微信小程序设备运动API

const { Logger } = require('../utils/logger');

class MotionRecognition {
  constructor() {
    this.isActive = false;
    this.motionCallback = null;
    this.statusCallback = null;
    this.dataCallback = null;

    // 动作识别配置
    this.config = {
      interval: 'normal', // 监听频率
      shakeThreshold: 15, // 摇晃阈值
      tiltThreshold: 0.5, // 倾斜阈值
      debounceTime: 1000, // 防抖时间
    };

    // 运动数据历史
    this.motionHistory = [];
    this.maxHistoryLength = 10;

    // 防抖定时器
    this.debounceTimer = null;
    this.lastMotion = null;

    // 传感器数据
    this.sensorData = {
      x: 0,
      y: 0,
      z: 0,
      timestamp: 0,
    };
  }

  // 开始动作识别
  async startRecognition(motionCallback, statusCallback, dataCallback) {
    if (this.isActive) {
      Logger.logMotion('动作识别已在运行中');
      return true;
    }

    try {
      this.motionCallback = motionCallback;
      this.statusCallback = statusCallback;
      this.dataCallback = dataCallback;

      // 启动加速度计监听
      await this.startAccelerometerMonitoring();

      // 启动陀螺仪监听（如果支持）
      this.startGyroscopeMonitoring();

      this.isActive = true;
      Logger.logMotion('动作识别已启动');
      this.updateStatus('正在监听设备动作...', 'active');

      return true;
    } catch (error) {
      Logger.logMotion(`动作识别启动失败: ${error.message}`);
      this.updateStatus('动作识别启动失败', 'error');
      throw error;
    }
  }

  // 停止动作识别
  stopRecognition() {
    if (!this.isActive) {
      return;
    }

    this.isActive = false;

    // 停止加速度计监听
    wx.stopAccelerometer({
      success: () => {
        Logger.logMotion('加速度计监听已停止');
      },
    });

    // 停止陀螺仪监听
    wx.stopGyroscope({
      success: () => {
        Logger.logMotion('陀螺仪监听已停止');
      },
    });

    // 清除防抖定时器
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    Logger.logMotion('动作识别已停止');
    this.updateStatus('动作识别已停止', 'idle');
  }

  // 启动加速度计监听
  startAccelerometerMonitoring() {
    return new Promise((resolve, reject) => {
      // 设置加速度计监听
      wx.onAccelerometerChange((res) => {
        this.handleAccelerometerData(res);
      });

      // 启动加速度计
      wx.startAccelerometer({
        interval: this.config.interval,
        success: () => {
          Logger.logMotion('加速度计监听已启动');
          resolve();
        },
        fail: (error) => {
          Logger.logMotion(`加速度计启动失败: ${error.errMsg}`);
          reject(new Error(`加速度计启动失败: ${error.errMsg}`));
        },
      });
    });
  }

  // 启动陀螺仪监听
  startGyroscopeMonitoring() {
    // 设置陀螺仪监听
    wx.onGyroscopeChange((res) => {
      this.handleGyroscopeData(res);
    });

    // 启动陀螺仪
    wx.startGyroscope({
      interval: this.config.interval,
      success: () => {
        Logger.logMotion('陀螺仪监听已启动');
      },
      fail: (error) => {
        Logger.logMotion(`陀螺仪启动失败: ${error.errMsg}`);
        // 陀螺仪失败不影响整体功能
      },
    });
  }

  // 处理加速度计数据
  handleAccelerometerData(data) {
    if (!this.isActive) return;

    // 更新传感器数据
    this.sensorData = {
      x: data.x,
      y: data.y,
      z: data.z,
      timestamp: Date.now(),
    };

    // 更新数据回调
    if (this.dataCallback) {
      this.dataCallback({
        x: data.x.toFixed(2),
        y: data.y.toFixed(2),
        z: data.z.toFixed(2),
      });
    }

    // 添加到历史记录
    this.addToHistory(data);

    // 检测动作模式
    this.detectMotionPatterns(data);
  }

  // 处理陀螺仪数据
  handleGyroscopeData(data) {
    if (!this.isActive) return;

    // 可以在这里处理旋转动作
    // Logger.logMotion(`陀螺仪数据: x=${data.x}, y=${data.y}, z=${data.z}`);
  }

  // 添加到历史记录
  addToHistory(data) {
    this.motionHistory.push({
      ...data,
      timestamp: Date.now(),
    });

    // 保持历史记录长度
    if (this.motionHistory.length > this.maxHistoryLength) {
      this.motionHistory.shift();
    }
  }

  // 检测动作模式
  detectMotionPatterns(data) {
    // 检测摇晃动作
    const shakeMotion = this.detectShake(data);
    if (shakeMotion) {
      this.handleMotionDetected('shake');
      return;
    }

    // 检测倾斜动作
    const tiltMotion = this.detectTilt(data);
    if (tiltMotion) {
      this.handleMotionDetected(tiltMotion);
      return;
    }
  }

  // 检测摇晃动作
  detectShake(data) {
    // 计算总加速度
    const totalAcceleration = Math.sqrt(
      data.x * data.x + data.y * data.y + data.z * data.z
    );

    // 检查是否超过摇晃阈值
    if (totalAcceleration > this.config.shakeThreshold) {
      Logger.logMotion(
        `检测到摇晃动作，加速度: ${totalAcceleration.toFixed(2)}`
      );
      return true;
    }

    return false;
  }

  // 检测倾斜动作
  detectTilt(data) {
    // 检测左倾斜（x轴负值）
    if (data.x < -this.config.tiltThreshold) {
      Logger.logMotion(`检测到左倾斜，x轴: ${data.x.toFixed(2)}`);
      return 'tilt_left';
    }

    // 检测右倾斜（x轴正值）
    if (data.x > this.config.tiltThreshold) {
      Logger.logMotion(`检测到右倾斜，x轴: ${data.x.toFixed(2)}`);
      return 'tilt_right';
    }

    return null;
  }

  // 处理检测到的动作
  handleMotionDetected(motion) {
    // 防抖处理
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // 避免重复触发相同动作
    if (motion === this.lastMotion) {
      return;
    }

    this.debounceTimer = setTimeout(() => {
      this.lastMotion = motion;

      Logger.logMotion(`动作识别结果: ${motion}`);
      this.updateStatus(
        `检测到动作: ${this.getMotionDisplayName(motion)}`,
        'success'
      );

      // 执行动作命令
      if (this.motionCallback) {
        this.motionCallback(motion);
      }

      // 重置状态
      setTimeout(() => {
        if (this.isActive) {
          this.updateStatus('正在监听设备动作...', 'active');
          this.lastMotion = null;
        }
      }, 2000);
    }, this.config.debounceTime);
  }

  // 获取动作显示名称
  getMotionDisplayName(motion) {
    const motionNames = {
      shake: '摇晃',
      tilt_left: '左倾斜',
      tilt_right: '右倾斜',
    };
    return motionNames[motion] || motion;
  }

  // 更新状态
  updateStatus(message, type) {
    if (this.statusCallback) {
      this.statusCallback(message, type);
    }
  }

  // 获取当前状态
  getStatus() {
    return {
      isActive: this.isActive,
      sensorData: this.sensorData,
      historyLength: this.motionHistory.length,
      lastMotion: this.lastMotion,
    };
  }

  // 设置动作回调
  setMotionCallback(callback) {
    this.motionCallback = callback;
  }

  // 设置状态回调
  setStatusCallback(callback) {
    this.statusCallback = callback;
  }

  // 设置数据回调
  setDataCallback(callback) {
    this.dataCallback = callback;
  }

  // 校准传感器
  calibrateSensors() {
    Logger.logMotion('开始传感器校准...');

    // 重置历史数据
    this.motionHistory = [];
    this.lastMotion = null;

    // 清除防抖定时器
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    this.updateStatus('传感器已校准', 'success');

    setTimeout(() => {
      if (this.isActive) {
        this.updateStatus('正在监听设备动作...', 'active');
      }
    }, 1000);
  }
}

module.exports = {
  MotionRecognition,
};
