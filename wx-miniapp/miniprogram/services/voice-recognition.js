// voice-recognition.js
// 语音识别服务 - 基于微信小程序语音API

const { Logger } = require('../utils/logger');

class VoiceRecognition {
  constructor() {
    this.isActive = false;
    this.recorderManager = null;
    this.voiceCallback = null;
    this.statusCallback = null;

    // 语音识别配置
    this.config = {
      duration: 60000, // 最长录音时间60秒
      sampleRate: 16000, // 采样率
      numberOfChannels: 1, // 录音通道数
      encodeBitRate: 96000, // 编码码率
      format: 'mp3', // 音频格式
      frameSize: 50, // 指定帧大小
    };

    this.isListening = false;
    this.autoRestart = true;
  }

  // 初始化录音管理器
  init() {
    try {
      this.recorderManager = wx.getRecorderManager();
      this.setupRecorderEvents();
      Logger.logVoice('语音识别管理器初始化成功');
      return true;
    } catch (error) {
      Logger.logVoice(`语音识别初始化失败: ${error.message}`);
      throw error;
    }
  }

  // 设置录音事件监听
  setupRecorderEvents() {
    if (!this.recorderManager) return;

    // 录音开始
    this.recorderManager.onStart(() => {
      this.isListening = true;
      Logger.logVoice('开始录音');
      this.updateStatus('正在监听语音命令...', 'listening');
    });

    // 录音结束
    this.recorderManager.onStop((res) => {
      this.isListening = false;
      Logger.logVoice('录音结束');

      if (res.tempFilePath) {
        this.processVoiceFile(res.tempFilePath);
      }
    });

    // 录音错误
    this.recorderManager.onError((error) => {
      this.isListening = false;
      Logger.logVoice(`录音错误: ${error.errMsg}`);
      this.updateStatus('语音识别错误', 'error');

      // 自动重启
      if (this.autoRestart && this.isActive) {
        setTimeout(() => {
          this.startListening();
        }, 2000);
      }
    });

    // 录音帧数据
    this.recorderManager.onFrameRecorded((res) => {
      // 可以在这里处理实时音频数据
      // console.log('录音帧数据', res.frameBuffer);
    });
  }

  // 开始语音识别
  async startRecognition(voiceCallback, statusCallback) {
    if (this.isActive) {
      Logger.logVoice('语音识别已在运行中');
      return true;
    }

    try {
      this.voiceCallback = voiceCallback;
      this.statusCallback = statusCallback;

      // 请求录音权限
      const authResult = await this.requestRecordPermission();
      if (!authResult) {
        throw new Error('录音权限被拒绝');
      }

      // 初始化录音管理器
      if (!this.recorderManager) {
        this.init();
      }

      this.isActive = true;
      this.autoRestart = true;

      // 开始监听
      this.startListening();

      Logger.logVoice('语音识别已启动');
      return true;
    } catch (error) {
      Logger.logVoice(`语音识别启动失败: ${error.message}`);
      this.updateStatus('语音识别启动失败', 'error');
      throw error;
    }
  }

  // 停止语音识别
  stopRecognition() {
    if (!this.isActive) {
      return;
    }

    this.isActive = false;
    this.autoRestart = false;

    if (this.isListening && this.recorderManager) {
      this.recorderManager.stop();
    }

    Logger.logVoice('语音识别已停止');
    this.updateStatus('语音识别已停止', 'idle');
  }

  // 请求录音权限
  requestRecordPermission() {
    return new Promise((resolve) => {
      wx.authorize({
        scope: 'scope.record',
        success: () => {
          Logger.logVoice('录音权限授权成功');
          resolve(true);
        },
        fail: () => {
          // 权限被拒绝，引导用户到设置页面
          wx.showModal({
            title: '需要录音权限',
            content: '语音识别需要使用麦克风，请在设置中开启权限',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting({
                  success: (settingRes) => {
                    if (settingRes.authSetting['scope.record']) {
                      Logger.logVoice('用户已开启录音权限');
                      resolve(true);
                    } else {
                      Logger.logVoice('用户未开启录音权限');
                      resolve(false);
                    }
                  },
                });
              } else {
                resolve(false);
              }
            },
          });
        },
      });
    });
  }

  // 开始监听
  startListening() {
    if (!this.isActive || this.isListening) {
      return;
    }

    try {
      this.recorderManager.start(this.config);

      // 设置自动停止录音（模拟语音命令检测）
      setTimeout(() => {
        if (this.isListening) {
          this.recorderManager.stop();
        }
      }, 3000); // 3秒后停止录音
    } catch (error) {
      Logger.logVoice(`开始录音失败: ${error.message}`);
      this.updateStatus('录音启动失败', 'error');
    }
  }

  // 处理语音文件
  processVoiceFile(filePath) {
    Logger.logVoice(`处理语音文件: ${filePath}`);

    // 模拟语音识别结果（实际项目中需要调用语音识别API）
    const mockResult = this.simulateVoiceRecognition();

    if (mockResult) {
      this.handleVoiceResult(mockResult);
    }

    // 自动重启监听
    if (this.autoRestart && this.isActive) {
      setTimeout(() => {
        this.startListening();
      }, 1000);
    }
  }

  // 模拟语音识别（用于演示）
  simulateVoiceRecognition() {
    // 这里应该调用真实的语音识别API
    // 为了演示，我们随机返回一些命令（实际使用时需要删除）
    const commands = ['开灯', '关灯', '刷新', '状态'];
    const randomValue = Math.random();

    // 30%的概率识别到命令
    if (randomValue < 0.3) {
      const commandIndex = Math.floor(Math.random() * commands.length);
      return commands[commandIndex];
    }

    return null;
  }

  // 处理语音识别结果
  handleVoiceResult(result) {
    Logger.logVoice(`语音识别结果: ${result}`);
    this.updateStatus(`识别到: "${result}"`, 'success');

    // 执行语音命令
    if (this.voiceCallback) {
      this.voiceCallback(result);
    }

    // 重置状态
    setTimeout(() => {
      if (this.isActive) {
        this.updateStatus('继续监听语音命令...', 'listening');
      }
    }, 2000);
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
      isListening: this.isListening,
      autoRestart: this.autoRestart,
    };
  }

  // 设置语音回调
  setVoiceCallback(callback) {
    this.voiceCallback = callback;
  }

  // 设置状态回调
  setStatusCallback(callback) {
    this.statusCallback = callback;
  }
}

module.exports = {
  VoiceRecognition,
};
