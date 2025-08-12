// smart-control-manager.js
// 智能控制管理器 - 微信小程序版本
// 基于smart-iot-app的SmartControlManager实现

const { Logger } = require('../utils/logger');
const { VoiceRecognition } = require('./voice-recognition');
const { GestureRecognition } = require('./gesture-recognition');
const { MotionRecognition } = require('./motion-recognition');
const {
  executeVoiceCommand,
  executeGestureCommand,
  executeMotionCommand,
} = require('../utils/command-executor');

class SmartControlManager {
  constructor(pageContext) {
    this.pageContext = pageContext;
    this.initialized = false;

    // 识别功能状态
    this.active = {
      voice: false,
      gesture: false,
      motion: false,
    };

    // 优先级设置：语音 > 手势 > 动作
    this.priority = ['voice', 'gesture', 'motion'];

    // 识别实例
    this.recognizers = {
      voice: null,
      gesture: null,
      motion: null,
    };

    // 自动重启配置
    this.autoRestart = {
      voice: true,
      gesture: true,
      motion: true,
    };

    // 防抖配置
    this.debounceTimers = {};
    this.debounceDelay = 1000; // 1秒防抖

    // 错误恢复机制
    this.errorCounts = {
      voice: 0,
      gesture: 0,
      motion: 0,
    };

    this.maxErrors = {
      voice: 5,
      gesture: 3,
      motion: 3,
    };

    this.restartDelays = {
      voice: 2000,
      gesture: 3000,
      motion: 2000,
    };

    // 活动时间跟踪
    this.lastActivity = {
      voice: Date.now(),
      gesture: Date.now(),
      motion: Date.now(),
    };

    // 健康检查
    this.healthCheckInterval = null;
    this.stabilityMonitor = {
      enabled: true,
      checkInterval: 30000, // 30秒检查一次
      inactivityThreshold: 120000, // 2分钟无活动则重启
    };

    Logger.logSystem('智能控制管理器初始化');
  }

  // 初始化所有识别功能
  async init() {
    if (this.initialized) {
      Logger.logSystem('SmartControlManager 已经初始化');
      this.updateSmartControlStatus('智能控制系统已就绪', '✅');
      return;
    }

    Logger.logSystem('开始初始化 SmartControlManager...');
    this.updateSmartControlStatus('正在初始化智能控制系统...', '🔄');

    try {
      // 初始化各个识别服务
      this.updateSmartControlStatus('正在初始化语音识别...', '🎤');
      await this.initVoiceRecognition();

      this.updateSmartControlStatus('正在初始化手势识别...', '👋');
      await this.initGestureRecognition();

      this.updateSmartControlStatus('正在初始化动作识别...', '📱');
      await this.initMotionRecognition();

      this.initialized = true;
      Logger.logSystem('SmartControlManager 初始化完成');

      // 启动健康检查
      this.startHealthCheck();

      // 自动启动所有识别功能
      this.updateSmartControlStatus('正在启动所有识别功能...', '🚀');
      await this.startAllRecognitions();

      // 最终状态更新
      setTimeout(() => {
        this.updateSmartControlStatus('智能控制系统已就绪', '✅');
      }, 2000);
    } catch (error) {
      Logger.logSystem(`SmartControlManager 初始化失败: ${error.message}`);
      this.updateSmartControlStatus('初始化失败', '❌');

      // 尝试恢复
      setTimeout(() => this.attemptRecovery(), 5000);
    }
  }

  // 初始化语音识别
  async initVoiceRecognition() {
    try {
      this.recognizers.voice = new VoiceRecognition();
      await this.recognizers.voice.init();
      Logger.logVoice('语音识别初始化成功');
    } catch (error) {
      Logger.logVoice(`语音识别初始化失败: ${error.message}`);
      // 不抛出错误，允许其他功能继续初始化
    }
  }

  // 初始化手势识别
  async initGestureRecognition() {
    try {
      this.recognizers.gesture = new GestureRecognition();
      Logger.logGesture('手势识别初始化成功');
    } catch (error) {
      Logger.logGesture(`手势识别初始化失败: ${error.message}`);
      // 不抛出错误，允许其他功能继续初始化
    }
  }

  // 初始化动作识别
  async initMotionRecognition() {
    try {
      this.recognizers.motion = new MotionRecognition();
      Logger.logMotion('动作识别初始化成功');
    } catch (error) {
      Logger.logMotion(`动作识别初始化失败: ${error.message}`);
      // 不抛出错误，允许其他功能继续初始化
    }
  }

  // 启动所有识别功能
  async startAllRecognitions() {
    Logger.logSystem('按优先级启动所有识别功能: 语音 > 手势 > 动作');

    const startResults = [];

    // 按优先级顺序启动
    for (let i = 0; i < this.priority.length; i++) {
      const type = this.priority[i];
      Logger.logSystem(`启动${type}识别 (优先级: ${i + 1})`);

      try {
        const success = await this.startRecognition(type);
        startResults.push({ type, success });

        if (success) {
          // 错开启动时间，避免冲突
          await new Promise((resolve) => setTimeout(resolve, 800));
          Logger.logSystem(`${type}识别已自动启动`);
        } else {
          Logger.logSystem(`${type}识别启动失败，跳过`);
        }
      } catch (error) {
        Logger.logSystem(`启动${type}识别时出错: ${error.message}`);
        startResults.push({ type, success: false, error: error.message });
      }
    }

    // 更新UI状态
    setTimeout(() => {
      const successCount = startResults.filter((r) => r.success).length;
      const message = `${successCount}/${this.priority.length} 个识别功能已启动`;
      this.updateSmartControlStatus(
        message,
        successCount === this.priority.length ? '✅' : '⚠️'
      );
    }, 1000);
  }

  // 启动指定类型的识别
  async startRecognition(type) {
    try {
      // 检查是否已经在运行
      if (this.active[type]) {
        Logger.logSystem(`${type}识别已在运行`);
        return true;
      }

      switch (type) {
        case 'voice':
          if (this.recognizers.voice) {
            await this.recognizers.voice.startRecognition(
              (command) => this.handleVoiceCommand(command),
              (message, status) =>
                this.updateRecognitionStatus('voice', message, status)
            );
            this.active.voice = true;
            Logger.logVoice('语音识别已启动');
            return true;
          }
          break;

        case 'gesture':
          if (this.recognizers.gesture) {
            await this.recognizers.gesture.startDetection(
              (gesture) => this.handleGestureCommand(gesture),
              (message, status) =>
                this.updateRecognitionStatus('gesture', message, status)
            );
            this.active.gesture = true;
            Logger.logGesture('手势识别已启动');
            return true;
          }
          break;

        case 'motion':
          if (this.recognizers.motion) {
            await this.recognizers.motion.startRecognition(
              (motion) => this.handleMotionCommand(motion),
              (message, status) =>
                this.updateRecognitionStatus('motion', message, status),
              (data) => this.updateMotionData(data)
            );
            this.active.motion = true;
            Logger.logMotion('动作识别已启动');
            return true;
          }
          break;
      }

      return false;
    } catch (error) {
      Logger.logSystem(`启动${type}识别失败: ${error.message}`);
      return false;
    }
  }

  // 停止指定类型的识别
  stopRecognition(type) {
    try {
      if (!this.active[type]) {
        return;
      }

      switch (type) {
        case 'voice':
          if (this.recognizers.voice) {
            this.recognizers.voice.stopRecognition();
            this.active.voice = false;
          }
          break;

        case 'gesture':
          if (this.recognizers.gesture) {
            this.recognizers.gesture.stopDetection();
            this.active.gesture = false;
          }
          break;

        case 'motion':
          if (this.recognizers.motion) {
            this.recognizers.motion.stopRecognition();
            this.active.motion = false;
          }
          break;
      }

      Logger.logSystem(`${type}识别已停止`);
    } catch (error) {
      Logger.logSystem(`停止${type}识别失败: ${error.message}`);
    }
  }

  // 处理语音命令
  handleVoiceCommand(command) {
    Logger.logVoice(`智能管理器处理语音命令: ${command}`);

    // 暂停其他识别以避免冲突
    this.pauseOtherRecognitions('voice');

    // 防抖处理
    if (this.debounceTimers.voice) {
      clearTimeout(this.debounceTimers.voice);
    }

    this.debounceTimers.voice = setTimeout(() => {
      // 执行命令
      executeVoiceCommand(command, this.pageContext);
      this.updateActivity('voice');

      // 延迟恢复其他识别
      setTimeout(() => {
        this.resumeOtherRecognitions('voice');
      }, 1500);
    }, 200);
  }

  // 处理手势命令
  handleGestureCommand(gesture) {
    Logger.logGesture(`智能管理器处理手势命令: ${gesture}`);

    // 检查优先级冲突
    if (this.active.voice) {
      Logger.logGesture('语音识别优先级更高，跳过手势命令');
      return;
    }

    // 暂停其他识别
    this.pauseOtherRecognitions('gesture');

    // 防抖处理
    if (this.debounceTimers.gesture) {
      clearTimeout(this.debounceTimers.gesture);
    }

    this.debounceTimers.gesture = setTimeout(() => {
      // 执行命令
      executeGestureCommand(gesture, this.pageContext);
      this.updateActivity('gesture');

      // 延迟恢复其他识别
      setTimeout(() => {
        this.resumeOtherRecognitions('gesture');
      }, 1500);
    }, 500);
  }

  // 处理动作命令
  handleMotionCommand(motion) {
    Logger.logMotion(`智能管理器处理动作命令: ${motion}`);

    // 检查优先级冲突
    if (this.active.voice || this.active.gesture) {
      Logger.logMotion('语音或手势识别优先级更高，跳过动作命令');
      return;
    }

    // 防抖处理
    if (this.debounceTimers.motion) {
      clearTimeout(this.debounceTimers.motion);
    }

    this.debounceTimers.motion = setTimeout(() => {
      // 执行命令
      executeMotionCommand(motion, this.pageContext);
      this.updateActivity('motion');
    }, 800);
  }

  // 暂停其他识别功能
  pauseOtherRecognitions(activeType) {
    for (const type of this.priority) {
      if (type !== activeType && this.active[type]) {
        // 动作识别不需要暂停，只是降低优先级
        if (type !== 'motion') {
          this.pauseRecognition(type);
        }
      }
    }
  }

  // 恢复其他识别功能
  resumeOtherRecognitions(activeType) {
    for (const type of this.priority) {
      if (type !== activeType && this.autoRestart[type]) {
        // 延迟重启，避免冲突
        setTimeout(() => {
          this.startRecognition(type);
        }, 1000);
      }
    }
  }

  // 暂停指定识别
  pauseRecognition(type) {
    try {
      switch (type) {
        case 'voice':
          // 语音识别不暂停，因为它是最高优先级
          break;
        case 'gesture':
          if (this.recognizers.gesture) {
            this.recognizers.gesture.stopDetection();
            this.active.gesture = false;
          }
          break;
        case 'motion':
          // 动作识别不完全停止，只是降低响应
          break;
      }
    } catch (error) {
      Logger.logSystem(`暂停${type}识别失败: ${error.message}`);
    }
  }

  // 更新活动时间
  updateActivity(type) {
    this.lastActivity[type] = Date.now();
  }

  // 更新识别状态
  updateRecognitionStatus(type, message, status) {
    if (this.pageContext) {
      switch (type) {
        case 'voice':
          this.pageContext.setData({ voiceStatus: message });
          break;
        case 'gesture':
          this.pageContext.setData({ gestureStatus: message });
          break;
        case 'motion':
          this.pageContext.setData({ motionStatus: message });
          break;
      }
    }
  }

  // 更新动作数据
  updateMotionData(data) {
    if (this.pageContext) {
      this.pageContext.setData({ motionData: data });
    }
  }

  // 更新智能控制系统总状态
  updateSmartControlStatus(message, icon = '🔄') {
    if (this.pageContext) {
      this.pageContext.setData({
        smartControlStatus: message,
        smartControlIcon: icon,
      });
    }
  }

  // 启动健康检查
  startHealthCheck() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, this.stabilityMonitor.checkInterval);

    Logger.logSystem('健康检查已启动');
  }

  // 执行健康检查
  performHealthCheck() {
    if (!this.stabilityMonitor.enabled) return;

    const now = Date.now();
    const types = ['voice', 'gesture', 'motion'];

    types.forEach((type) => {
      if (this.active[type]) {
        const inactiveTime = now - this.lastActivity[type];

        if (inactiveTime > this.stabilityMonitor.inactivityThreshold) {
          Logger.logSystem(`${type}识别长时间无活动，准备重启`);
          this.handleInactivity(type);
        }
      }
    });

    // 检查错误计数
    types.forEach((type) => {
      if (this.errorCounts[type] >= this.maxErrors[type]) {
        Logger.logSystem(`${type}识别错误次数过多，暂时禁用`);
        this.disableRecognition(type);
      }
    });
  }

  // 处理非活动状态
  handleInactivity(type) {
    Logger.logSystem(`重启非活动的${type}识别`);
    this.restartRecognition(type);
    this.lastActivity[type] = Date.now();
  }

  // 重启识别功能
  async restartRecognition(type) {
    try {
      // 先停止
      this.stopRecognition(type);

      // 等待一段时间
      await new Promise((resolve) =>
        setTimeout(resolve, this.restartDelays[type])
      );

      // 重新启动
      const success = await this.startRecognition(type);

      if (success) {
        Logger.logSystem(`${type}识别重启成功`);
        this.errorCounts[type] = Math.max(0, this.errorCounts[type] - 1);
        this.lastActivity[type] = Date.now();
      } else {
        this.handleRecognitionError(type, new Error('重启失败'));
      }
    } catch (error) {
      this.handleRecognitionError(type, error);
    }
  }

  // 处理识别错误
  handleRecognitionError(type, error) {
    this.errorCounts[type]++;
    Logger.logSystem(
      `${type}识别错误 (${this.errorCounts[type]}/${this.maxErrors[type]}): ${error.message}`
    );

    if (this.errorCounts[type] < this.maxErrors[type]) {
      // 延迟重试
      setTimeout(() => {
        this.restartRecognition(type);
      }, this.restartDelays[type] * this.errorCounts[type]);
    } else {
      this.disableRecognition(type);
    }
  }

  // 禁用识别功能
  disableRecognition(type) {
    this.stopRecognition(type);
    this.autoRestart[type] = false;
    this.updateRecognitionStatus(
      type,
      `${type}识别已禁用（错误过多）`,
      'error'
    );

    // 5分钟后重新启用
    setTimeout(() => {
      this.enableRecognition(type);
    }, 300000);
  }

  // 启用识别功能
  enableRecognition(type) {
    this.errorCounts[type] = 0;
    this.autoRestart[type] = true;
    Logger.logSystem(`${type}识别已重新启用`);
    this.startRecognition(type);
  }

  // 尝试系统恢复
  async attemptRecovery() {
    Logger.logSystem('尝试系统恢复...');

    try {
      // 停止所有功能
      this.stopAll();

      // 等待资源释放
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // 重新初始化
      await this.init();

      Logger.logSystem('系统恢复成功');
    } catch (error) {
      Logger.logSystem(`系统恢复失败: ${error.message}`);

      // 再次尝试恢复
      setTimeout(() => this.attemptRecovery(), 10000);
    }
  }

  // 停止所有识别
  stopAll() {
    Logger.logSystem('停止所有识别功能');

    // 停止健康检查
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }

    // 停止所有识别
    this.priority.forEach((type) => {
      this.stopRecognition(type);
      this.autoRestart[type] = false;
    });

    // 清除防抖定时器
    Object.keys(this.debounceTimers).forEach((key) => {
      if (this.debounceTimers[key]) {
        clearTimeout(this.debounceTimers[key]);
      }
    });

    // 重置状态
    this.active = {
      voice: false,
      gesture: false,
      motion: false,
    };

    this.updateSmartControlStatus('所有识别功能已停止', '⏹️');
  }

  // 获取当前状态
  getStatus() {
    return {
      initialized: this.initialized,
      active: { ...this.active },
      priority: [...this.priority],
      autoRestart: { ...this.autoRestart },
      errorCounts: { ...this.errorCounts },
      lastActivity: { ...this.lastActivity },
    };
  }
}

module.exports = {
  SmartControlManager,
};
