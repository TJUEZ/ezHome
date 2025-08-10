// voice-recognition.ts
// 语音识别服务 - 微信小程序版本

import { Logger } from '../utils/logger';
import { executeVoiceCommand } from '../utils/command-executor';

export interface VoiceRecognitionConfig {
  duration: number; // 录音时长(ms)
  sampleRate: number; // 采样率
  numberOfChannels: number; // 声道数
  encodeBitRate: number; // 编码码率
  format: string; // 音频格式
  frameSize: number; // 指定帧大小
}

export interface VoiceRecognitionStatus {
  active: boolean;
  listening: boolean;
  processing: boolean;
  error: string | null;
  lastCommand: string | null;
  lastResult: string | null;
}

export class VoiceRecognition {
  private recorderManager: WechatMiniprogram.RecorderManager | null = null;
  private pageInstance: any;
  private config: VoiceRecognitionConfig;
  private status: VoiceRecognitionStatus;
  private isInitialized = false;
  private retryCount = 0;
  private maxRetries = 3;
  private debounceTimer: number | null = null;
  private debounceDelay = 1000; // 1秒防抖

  constructor(pageInstance: any) {
    this.pageInstance = pageInstance;
    this.config = {
      duration: 60000, // 60秒最大录音时长
      sampleRate: 16000, // 16kHz采样率
      numberOfChannels: 1, // 单声道
      encodeBitRate: 96000, // 96kbps编码率
      format: 'mp3', // MP3格式
      frameSize: 50, // 50ms帧大小
    };

    this.status = {
      active: false,
      listening: false,
      processing: false,
      error: null,
      lastCommand: null,
      lastResult: null,
    };
  }

  // 初始化语音识别
  async init(): Promise<void> {
    try {
      Logger.logVoice('开始初始化语音识别服务');

      // 检查权限
      await this.checkPermissions();

      // 创建录音管理器
      this.recorderManager = wx.getRecorderManager();

      // 设置事件监听
      this.setupEventListeners();

      this.isInitialized = true;
      this.status.active = true;
      this.status.error = null;

      Logger.logVoice('语音识别服务初始化成功');
      this.updatePageStatus('语音识别已就绪');
    } catch (error) {
      Logger.logVoice(`语音识别初始化失败: ${error}`);
      this.status.error = error.message;
      this.updatePageStatus('语音识别初始化失败');
      throw error;
    }
  }

  // 检查录音权限
  private async checkPermissions(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        wx.getSetting({
          success: (res) => {
            if (res.authSetting['scope.record'] === false) {
              // 权限被拒绝，引导用户开启
              wx.showModal({
                title: '需要录音权限',
                content:
                  '语音控制功能需要使用您的麦克风，请在设置中开启录音权限',
                confirmText: '去设置',
                cancelText: '跳过',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    wx.openSetting({
                      success: (settingRes) => {
                        if (settingRes.authSetting['scope.record']) {
                          resolve();
                        } else {
                          reject(new Error('用户拒绝录音权限'));
                        }
                      },
                      fail: (error) => {
                        console.error('打开设置失败:', error);
                        reject(new Error('打开设置失败'));
                      },
                    });
                  } else {
                    reject(new Error('用户取消权限设置'));
                  }
                },
              });
            } else if (res.authSetting['scope.record'] === undefined) {
              // 首次请求权限
              wx.authorize({
                scope: 'scope.record',
                success: () => resolve(),
                fail: (error) => {
                  console.error('录音权限授权失败:', error);
                  // 权限被拒绝，但不阻止应用运行，只是禁用语音功能
                  reject(new Error('录音权限授权失败'));
                },
              });
            } else {
              // 已有权限
              resolve();
            }
          },
          fail: (error) => {
            console.error('获取权限设置失败:', error);
            // 权限检查失败，但不阻止应用运行
            reject(new Error('获取权限设置失败'));
          },
        });
      } catch (error) {
        console.error('权限检查异常:', error);
        reject(new Error('权限检查异常'));
      }
    });
  }

  // 设置事件监听器
  private setupEventListeners(): void {
    if (!this.recorderManager) return;

    // 录音开始
    this.recorderManager.onStart(() => {
      Logger.logVoice('开始录音');
      this.status.listening = true;
      this.status.processing = false;
      this.status.error = null;
      this.updatePageStatus('正在监听语音命令...');
    });

    // 录音结束
    this.recorderManager.onStop((res) => {
      Logger.logVoice('录音结束');
      this.status.listening = false;
      this.status.processing = true;
      this.updatePageStatus('正在识别语音...');

      // 处理录音结果
      this.processAudioData(res);
    });

    // 录音错误
    this.recorderManager.onError((error) => {
      Logger.logVoice(`录音错误: ${error.errMsg}`);
      this.status.listening = false;
      this.status.processing = false;
      this.status.error = error.errMsg;
      this.updatePageStatus('录音失败');

      // 自动重试
      this.handleRecordingError(error);
    });

    // 录音帧数据
    this.recorderManager.onFrameRecorded((res) => {
      // 可以在这里实现实时语音识别
      // 目前使用简单的录音结束后识别方式
    });
  }

  // 开始语音识别
  async startListening(): Promise<void> {
    if (!this.isInitialized) {
      await this.init();
    }

    if (this.status.listening || this.status.processing) {
      Logger.logVoice('语音识别已在运行中');
      return;
    }

    try {
      Logger.logVoice('开始语音识别监听');

      this.recorderManager?.start({
        duration: this.config.duration,
        sampleRate: this.config.sampleRate,
        numberOfChannels: this.config.numberOfChannels,
        encodeBitRate: this.config.encodeBitRate,
        format: this.config.format as any,
        frameSize: this.config.frameSize,
      });

      // 自动停止录音（3秒后）
      setTimeout(() => {
        if (this.status.listening) {
          this.stopListening();
        }
      }, 3000);
    } catch (error) {
      Logger.logVoice(`启动语音识别失败: ${error}`);
      this.status.error = error.message;
      this.updatePageStatus('启动语音识别失败');
      throw error;
    }
  }

  // 停止语音识别
  stopListening(): void {
    if (!this.status.listening) {
      return;
    }

    try {
      Logger.logVoice('停止语音识别');
      this.recorderManager?.stop();
    } catch (error) {
      Logger.logVoice(`停止语音识别失败: ${error}`);
    }
  }

  // 处理音频数据
  private async processAudioData(audioData: any): Promise<void> {
    try {
      Logger.logVoice('开始处理音频数据');

      // 由于微信小程序没有内置的语音识别API，这里使用模拟识别
      // 在实际项目中，可以调用第三方语音识别服务
      const recognizedText = await this.simulateVoiceRecognition(audioData);

      this.status.processing = false;
      this.status.lastResult = recognizedText;

      if (recognizedText) {
        Logger.logVoice(`语音识别结果: ${recognizedText}`);
        this.updatePageStatus(`识别到: "${recognizedText}"`);

        // 防抖处理，避免重复执行命令
        this.executeCommandWithDebounce(recognizedText);
      } else {
        Logger.logVoice('未识别到有效语音命令');
        this.updatePageStatus('未识别到语音命令');
      }

      // 继续监听（如果处于活跃状态）
      if (this.status.active) {
        setTimeout(() => {
          this.startListening();
        }, 2000); // 2秒后重新开始监听
      }
    } catch (error) {
      Logger.logVoice(`处理音频数据失败: ${error}`);
      this.status.processing = false;
      this.status.error = error.message;
      this.updatePageStatus('语音识别失败');
    }
  }

  // 模拟语音识别（实际项目中应调用真实的语音识别服务）
  private async simulateVoiceRecognition(
    audioData: any
  ): Promise<string | null> {
    // 模拟网络延迟
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 模拟识别结果（实际应用中需要调用语音识别API）
    const commands = ['开灯', '关灯', '刷新', '刷新数据', '状态'];
    const randomCommand = commands[Math.floor(Math.random() * commands.length)];

    // 30%的概率返回识别结果，70%返回null（模拟识别失败）
    return Math.random() > 0.7 ? randomCommand : null;
  }

  // 带防抖的命令执行
  private executeCommandWithDebounce(command: string): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.executeCommand(command);
      this.debounceTimer = null;
    }, this.debounceDelay);
  }

  // 执行语音命令
  private executeCommand(command: string): void {
    try {
      Logger.logVoice(`执行语音命令: ${command}`);
      this.status.lastCommand = command;

      // 调用命令执行器
      executeVoiceCommand(command, this.pageInstance);

      // 语音反馈
      this.provideFeedback(command);
    } catch (error) {
      Logger.logVoice(`执行语音命令失败: ${error}`);
      wx.showToast({
        title: '命令执行失败',
        icon: 'error',
      });
    }
  }

  // 提供语音反馈
  private provideFeedback(command: string): void {
    let feedbackText = '';

    if (command.includes('开灯')) {
      feedbackText = 'LED灯已开启';
    } else if (command.includes('关灯')) {
      feedbackText = 'LED灯已关闭';
    } else if (command.includes('刷新')) {
      feedbackText = '数据已刷新';
    } else if (command.includes('状态')) {
      feedbackText = '显示设备状态';
    } else {
      feedbackText = '命令已执行';
    }

    // 显示文字反馈
    wx.showToast({
      title: feedbackText,
      icon: 'success',
    });

    // 震动反馈
    wx.vibrateShort({
      type: 'light',
    });
  }

  // 处理录音错误
  private handleRecordingError(error: any): void {
    this.retryCount++;

    if (this.retryCount <= this.maxRetries) {
      Logger.logVoice(
        `录音错误，准备重试 (${this.retryCount}/${this.maxRetries})`
      );

      setTimeout(() => {
        if (this.status.active) {
          this.startListening();
        }
      }, 2000 * this.retryCount); // 递增延迟重试
    } else {
      Logger.logVoice('录音错误重试次数已达上限，停止语音识别');
      this.status.active = false;
      this.updatePageStatus('语音识别已停止');
    }
  }

  // 更新页面状态
  private updatePageStatus(message: string): void {
    if (this.pageInstance && this.pageInstance.setData) {
      this.pageInstance.setData({
        voiceStatus: message,
      });
    }
  }

  // 启动语音识别
  async start(): Promise<void> {
    if (!this.isInitialized) {
      await this.init();
    }

    this.status.active = true;
    this.retryCount = 0;
    await this.startListening();
  }

  // 停止语音识别
  stop(): void {
    this.status.active = false;
    this.stopListening();

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    Logger.logVoice('语音识别已停止');
    this.updatePageStatus('语音识别已停止');
  }

  // 获取状态
  getStatus(): VoiceRecognitionStatus {
    return { ...this.status };
  }

  // 重置错误状态
  resetError(): void {
    this.status.error = null;
    this.retryCount = 0;
  }

  // 销毁服务
  destroy(): void {
    this.stop();

    if (this.recorderManager) {
      this.recorderManager.onStart(() => {});
      this.recorderManager.onStop(() => {});
      this.recorderManager.onError(() => {});
      this.recorderManager.onFrameRecorded(() => {});
    }

    this.recorderManager = null;
    this.isInitialized = false;

    Logger.logVoice('语音识别服务已销毁');
  }
}
