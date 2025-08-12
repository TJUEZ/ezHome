// index.ts
// 智能IoT控制应用主页面
import { Logger } from '../../utils/logger';

// 使用require导入JavaScript模块
const { VoiceRecognition } = require('../../services/voice-recognition');
const { SimpleApiService } = require('../../services/simple-api-fixed');

Component({
  data: {
    // 连接状态
    connectionStatus: 'disconnected',
    connectionText: '未连接',

    // 设备数据
    temperature: '--',
    humidity: '--',
    ledState: false,
    lastUpdate: '--',

    // 控制状态
    loading: false,
    refreshing: false,

    // 智能控制状态
    smartControlStatus: '智能控制系统初始化中...',
    smartControlIcon: '🔄',

    // 识别功能状态
    voiceActive: false,
    voiceEnabled: true,
    voiceStatus: '自动启动中...',
    voiceListening: false,
    voiceProcessing: false,

    gestureActive: false,
    gestureEnabled: true,
    gestureStatus: '自动启动中...',

    motionActive: false,
    motionEnabled: true,
    motionStatus: '自动启动中...',
    motionData: { x: 0, y: 0, z: 0 },
  },

  // 服务实例
  voiceRecognition: null as any,
  apiService: null as any,

  lifetimes: {
    attached() {
      console.log('IoT控制页面加载');
      this.initApp();
    },

    detached() {
      console.log('IoT控制页面卸载');
      this.cleanup();
    },
  },

  methods: {
    // 初始化应用
    async initApp() {
      try {
        this.setData({
          smartControlStatus: '正在初始化应用...',
          smartControlIcon: '🔄',
        });

        // 加载设置
        this.loadSettings();

        // 初始化设备连接
        await this.initDeviceConnection();

        // 获取初始数据
        await this.fetchDeviceData();

        // 初始化智能控制
        this.initSmartControls();

        this.setData({
          smartControlStatus: '智能控制系统已就绪',
          smartControlIcon: '✅',
        });

        Logger.logSystem('应用初始化成功');
        wx.showToast({
          title: '应用初始化成功',
          icon: 'success',
        });
      } catch (error) {
        console.error('应用初始化失败:', error);
        Logger.logSystem(`应用初始化失败: ${error}`);
        this.setData({
          smartControlStatus: '初始化失败',
          smartControlIcon: '❌',
        });
        wx.showToast({
          title: '初始化失败',
          icon: 'error',
        });
      }
    },

    // 加载设置
    loadSettings() {
      try {
        const settings = wx.getStorageSync('iot_settings');
        if (settings) {
          this.setData({
            voiceEnabled: settings.voiceEnabled !== false,
            gestureEnabled: settings.gestureEnabled !== false,
            motionEnabled: settings.motionEnabled !== false,
          });
        }
      } catch (error) {
        console.error('加载设置失败:', error);
      }
    },

    // 初始化设备连接
    async initDeviceConnection() {
      try {
        this.setData({
          connectionStatus: 'connecting',
          connectionText: '连接中...',
        });

        // 初始化API服务
        this.apiService = new SimpleApiService();

        // 测试连接
        const isConnected = await this.apiService.testConnection();

        if (isConnected) {
          this.setData({
            connectionStatus: 'connected',
            connectionText: '已连接',
          });
          Logger.logSystem('设备连接成功');
        } else {
          throw new Error('连接测试失败');
        }
      } catch (error) {
        Logger.logSystem(`设备连接失败: ${error}`);
        this.setData({
          connectionStatus: 'disconnected',
          connectionText: '连接失败',
        });
        // 不抛出错误，允许应用继续运行
      }
    },

    // 获取设备数据
    async fetchDeviceData() {
      try {
        this.setData({ loading: true });

        if (this.apiService) {
          // 使用真实API获取数据
          const deviceData = await this.apiService.fetchDeviceData();

          this.setData({
            temperature: deviceData.temperature,
            humidity: deviceData.humidity,
            ledState: deviceData.led,
            lastUpdate: new Date().toLocaleTimeString(),
            loading: false,
          });
        } else {
          // 备用模拟数据
          const mockData = {
            temperature: (20 + Math.random() * 10).toFixed(1),
            humidity: (40 + Math.random() * 20).toFixed(1),
            ledState: Math.random() > 0.5,
          };

          this.setData({
            temperature: mockData.temperature,
            humidity: mockData.humidity,
            ledState: mockData.ledState,
            lastUpdate: new Date().toLocaleTimeString(),
            loading: false,
          });
        }
      } catch (error) {
        console.error('获取设备数据失败:', error);
        Logger.logIoT(`获取设备数据失败: ${error}`);
        this.setData({ loading: false });

        // 显示具体错误信息
        const errorMsg = error.message || '数据获取失败';
        wx.showToast({
          title: errorMsg.length > 10 ? '数据获取失败' : errorMsg,
          icon: 'error',
        });
      }
    },

    // 初始化智能控制
    async initSmartControls() {
      try {
        // 初始化语音识别
        if (this.data.voiceEnabled) {
          try {
            this.voiceRecognition = new VoiceRecognition(this);
            await this.voiceRecognition.init();
            await this.voiceRecognition.start();
            this.setData({
              voiceActive: true,
              voiceStatus: '语音识别运行中',
            });
            Logger.logVoice('语音识别自动启动成功');
          } catch (error) {
            Logger.logVoice(`语音识别启动失败: ${error}`);
            this.setData({
              voiceActive: false,
              voiceStatus: '语音识别不可用（权限问题）',
              voiceEnabled: false, // 禁用语音功能
            });
            console.warn('语音识别启动失败，但应用继续运行:', error);

            // 显示友好提示
            wx.showToast({
              title: '语音功能不可用',
              icon: 'none',
              duration: 2000,
            });
          }
        }

        // 模拟手势识别启动
        setTimeout(() => {
          if (this.data.gestureEnabled) {
            this.setData({
              gestureActive: true,
              gestureStatus: '手势识别运行中',
            });
          }
        }, 1500);

        // 启动动作识别
        setTimeout(() => {
          if (this.data.motionEnabled) {
            this.setData({
              motionActive: true,
              motionStatus: '动作识别运行中',
            });
            this.startMotionMonitoring();
          }
        }, 2000);
      } catch (error) {
        Logger.logSystem(`智能控制初始化失败: ${error}`);
        console.error('智能控制初始化失败:', error);
      }
    },

    // 开始动作监听
    startMotionMonitoring() {
      wx.onAccelerometerChange((res) => {
        this.setData({
          motionData: {
            x: res.x.toFixed(2),
            y: res.y.toFixed(2),
            z: res.z.toFixed(2),
          },
        });

        // 检测摇晃
        const totalAcceleration = Math.sqrt(
          res.x * res.x + res.y * res.y + res.z * res.z
        );
        if (totalAcceleration > 15) {
          this.executeMotionCommand('shake');
        }
      });

      wx.startAccelerometer({
        interval: 'normal',
      });
    },

    // LED控制
    async toggleLED() {
      if (this.data.loading) return;

      try {
        this.setData({ loading: true });

        const newState = !this.data.ledState;

        if (this.apiService) {
          // 使用真实API控制LED
          await this.apiService.controlLED(newState);

          this.setData({
            ledState: newState,
            loading: false,
          });

          Logger.logIoT(`LED控制成功: ${newState ? '开启' : '关闭'}`);
          wx.showToast({
            title: `LED已${newState ? '开启' : '关闭'}`,
            icon: 'success',
          });
        } else {
          // 备用方案
          this.setData({
            ledState: newState,
            loading: false,
          });

          wx.showToast({
            title: `LED已${newState ? '开启' : '关闭'}（模拟）`,
            icon: 'success',
          });
        }
      } catch (error) {
        console.error('LED控制失败:', error);
        Logger.logIoT(`LED控制失败: ${error}`);
        this.setData({ loading: false });

        // 显示具体错误信息
        const errorMsg = error.message || 'LED控制失败';
        wx.showToast({
          title: errorMsg.length > 10 ? 'LED控制失败' : errorMsg,
          icon: 'error',
        });
      }
    },

    // 刷新数据
    async refreshData() {
      await this.fetchDeviceData();
    },

    // 下拉刷新
    async onRefresh() {
      this.setData({ refreshing: true });
      await this.fetchDeviceData();
      this.setData({ refreshing: false });
    },

    // 语音控制切换
    async toggleVoice() {
      if (!this.data.voiceEnabled) return;

      const newState = !this.data.voiceActive;

      try {
        if (newState) {
          // 启动语音识别
          if (!this.voiceRecognition) {
            this.voiceRecognition = new VoiceRecognition(this);
            await this.voiceRecognition.init();
          }
          await this.voiceRecognition.start();
          this.setData({
            voiceActive: true,
            voiceStatus: '正在监听语音命令...',
          });
          Logger.logVoice('用户手动启动语音识别');
        } else {
          // 停止语音识别
          if (this.voiceRecognition) {
            this.voiceRecognition.stop();
          }
          this.setData({
            voiceActive: false,
            voiceStatus: '语音识别已停止',
            voiceListening: false,
            voiceProcessing: false,
          });
          Logger.logVoice('用户手动停止语音识别');
        }
      } catch (error) {
        Logger.logVoice(`语音识别切换失败: ${error}`);
        wx.showToast({
          title: '语音识别操作失败',
          icon: 'error',
        });
        this.setData({
          voiceActive: false,
          voiceStatus: '语音识别启动失败',
        });
      }
    },

    // 手势控制切换
    toggleGesture() {
      if (!this.data.gestureEnabled) return;

      const newState = !this.data.gestureActive;
      this.setData({
        gestureActive: newState,
        gestureStatus: newState ? '正在识别手势...' : '手势识别已停止',
      });

      if (newState) {
        this.startGestureRecognition();
      } else {
        this.stopGestureRecognition();
      }
    },

    // 动作控制切换
    toggleMotion() {
      if (!this.data.motionEnabled) return;

      const newState = !this.data.motionActive;
      this.setData({
        motionActive: newState,
        motionStatus: newState ? '正在监听设备动作...' : '动作识别已停止',
      });

      if (newState) {
        this.startMotionMonitoring();
      } else {
        this.stopMotionMonitoring();
      }
    },

    // 手动触发语音识别
    async triggerVoiceRecognition() {
      if (!this.voiceRecognition || !this.data.voiceActive) {
        // 如果语音识别不可用，显示演示选项
        this.showVoiceDemo();
        return;
      }

      try {
        await this.voiceRecognition.startListening();
        Logger.logVoice('用户手动触发语音识别');
      } catch (error) {
        Logger.logVoice(`手动触发语音识别失败: ${error}`);
        wx.showToast({
          title: '语音识别失败',
          icon: 'error',
        });
      }
    },

    // 显示语音演示选项
    showVoiceDemo() {
      wx.showActionSheet({
        itemList: ['开灯', '关灯', '刷新数据', '显示状态'],
        success: (res) => {
          const commands = ['开灯', '关灯', '刷新数据', '状态'];
          const selectedCommand = commands[res.tapIndex];

          Logger.logVoice(`演示模式执行语音命令: ${selectedCommand}`);

          // 模拟语音识别结果
          this.setData({
            voiceStatus: `演示: 识别到"${selectedCommand}"`,
          });

          // 执行命令
          const {
            executeVoiceCommand,
          } = require('../../utils/command-executor');
          executeVoiceCommand(selectedCommand, this);

          // 恢复状态
          setTimeout(() => {
            this.setData({
              voiceStatus: '语音识别不可用（演示模式）',
            });
          }, 3000);
        },
      });
    },

    // 启动手势识别
    startGestureRecognition() {
      // TODO: 实现手势识别
      console.log('启动手势识别');
    },

    // 停止手势识别
    stopGestureRecognition() {
      // TODO: 停止手势识别
      console.log('停止手势识别');
    },

    // 停止动作监听
    stopMotionMonitoring() {
      wx.stopAccelerometer();
    },

    // 执行动作命令
    executeMotionCommand(motion: string) {
      console.log('执行动作命令:', motion);

      switch (motion) {
        case 'shake':
          this.refreshData();
          wx.showToast({
            title: '摇晃刷新数据',
            icon: 'success',
          });
          break;
        default:
          console.log('未识别的动作:', motion);
      }
    },

    // 清理资源
    cleanup() {
      wx.stopAccelerometer();

      // 清理语音识别服务
      if (this.voiceRecognition) {
        this.voiceRecognition.destroy();
        this.voiceRecognition = null;
      }

      Logger.logSystem('页面资源清理完成');
    },
  },
});
