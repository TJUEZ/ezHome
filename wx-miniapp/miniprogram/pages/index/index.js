// index.js
// 智能IoT控制应用主页面
const { Logger } = require('../../utils/logger');
const { SimpleApiService } = require('../../services/simple-api');
const {
  executeVoiceCommand,
  executeGestureCommand,
  executeMotionCommand,
} = require('../../utils/command-executor');
const { SmartControlManager } = require('../../services/smart-control-manager');
const { debugHelper } = require('../../utils/debug-helper');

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

    gestureActive: false,
    gestureEnabled: true,
    gestureStatus: '自动启动中...',

    motionActive: false,
    motionEnabled: true,
    motionStatus: '自动启动中...',
    motionData: { x: 0, y: 0, z: 0 },

    // 手势摄像头状态
    showGestureCamera: false,
  },

  // API服务实例
  apiService: null,

  // 智能控制管理器实例
  smartControlManager: null,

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
        Logger.logSystem('开始初始化IoT控制应用');

        this.setData({
          smartControlStatus: '正在初始化应用...',
          smartControlIcon: '🔄',
        });

        // 加载设置
        this.loadSettings();
        Logger.logSystem('设置加载完成');

        // 初始化API服务
        await this.initApiService();
        Logger.logSystem('API服务初始化完成');

        // 初始化设备连接
        await this.initDeviceConnection();
        Logger.logIoT('设备连接初始化完成');

        // 获取初始数据
        await this.fetchDeviceData();
        Logger.logIoT('设备数据获取完成');

        // 初始化智能控制
        this.initSmartControls();
        Logger.logSystem('智能控制系统初始化完成');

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

    // 初始化API服务
    async initApiService() {
      try {
        // 获取全局配置
        const app = getApp();
        const config = app.globalData.oneNetConfig;

        // 创建API服务实例
        this.apiService = new SimpleApiService();
        Logger.logSystem('OneNet API服务初始化成功');
      } catch (error) {
        Logger.logSystem(`API服务初始化失败: ${error}`);
        throw error;
      }
    },

    // 初始化设备连接
    async initDeviceConnection() {
      this.setData({
        connectionStatus: 'connecting',
        connectionText: '连接中...',
      });

      // 模拟连接过程
      await new Promise((resolve) => setTimeout(resolve, 1000));

      this.setData({
        connectionStatus: 'connected',
        connectionText: '已连接',
      });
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
            connectionStatus: 'connected',
            connectionText: '已连接',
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
        Logger.logIoT(`设备数据获取失败: ${error}`);

        this.setData({
          loading: false,
          connectionStatus: 'disconnected',
          connectionText: '连接失败',
        });

        const errorInfo = this.apiService
          ? this.apiService.classifyError(error)
          : null;
        wx.showToast({
          title: errorInfo ? errorInfo.message : '数据获取失败',
          icon: 'error',
        });
      }
    },

    // 初始化智能控制
    async initSmartControls() {
      try {
        // 创建智能控制管理器
        this.smartControlManager = new SmartControlManager(this);

        // 初始化管理器
        await this.smartControlManager.init();

        // 更新UI状态
        const status = this.smartControlManager.getStatus();
        this.setData({
          voiceActive: status.active.voice,
          gestureActive: status.active.gesture,
          motionActive: status.active.motion,
        });

        Logger.logSystem('智能控制管理器初始化完成');
      } catch (error) {
        Logger.logSystem(`智能控制初始化失败: ${error.message}`);
        this.setData({
          smartControlStatus: '智能控制初始化失败',
          smartControlIcon: '❌',
        });
      }
    },

    // 更新动作状态
    updateMotionStatus(message, type) {
      this.setData({
        motionStatus: message,
      });
    },

    // 更新动作数据
    updateMotionData(data) {
      this.setData({
        motionData: data,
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
        } else {
          // 备用模拟控制
          await new Promise((resolve) => setTimeout(resolve, 500));
          this.setData({
            ledState: newState,
            loading: false,
          });
        }

        Logger.logIoT(`LED已${newState ? '开启' : '关闭'}`);
        wx.showToast({
          title: `LED已${newState ? '开启' : '关闭'}`,
          icon: 'success',
        });
      } catch (error) {
        console.error('LED控制失败:', error);
        Logger.logIoT(`LED控制失败: ${error}`);
        this.setData({ loading: false });

        const errorInfo = this.apiService
          ? this.apiService.classifyError(error)
          : null;
        wx.showToast({
          title: errorInfo ? errorInfo.message : 'LED控制失败',
          icon: 'error',
        });
      }
    },

    // 刷新数据
    async refreshData() {
      Logger.logIoT('手动刷新设备数据');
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
      if (!this.data.voiceEnabled || !this.smartControlManager) return;

      const newState = !this.data.voiceActive;

      try {
        if (newState) {
          await this.smartControlManager.startRecognition('voice');
          this.setData({
            voiceActive: true,
            voiceStatus: '正在监听语音命令...',
          });
          Logger.logVoice('语音识别已启动');
        } else {
          this.smartControlManager.stopRecognition('voice');
          this.setData({
            voiceActive: false,
            voiceStatus: '语音识别已停止',
          });
          Logger.logVoice('语音识别已停止');
        }
      } catch (error) {
        Logger.logVoice(`语音识别切换失败: ${error.message}`);
        this.setData({
          voiceStatus: '语音识别操作失败',
        });
      }
    },

    // 手势控制切换
    async toggleGesture() {
      if (!this.data.gestureEnabled || !this.smartControlManager) return;

      const newState = !this.data.gestureActive;

      try {
        if (newState) {
          await this.smartControlManager.startRecognition('gesture');
          this.setData({
            gestureActive: true,
            gestureStatus: '正在识别手势...',
            showGestureCamera: true,
          });
          Logger.logGesture('手势识别已启动');
        } else {
          this.smartControlManager.stopRecognition('gesture');
          this.setData({
            gestureActive: false,
            gestureStatus: '手势识别已停止',
            showGestureCamera: false,
          });
          Logger.logGesture('手势识别已停止');
        }
      } catch (error) {
        Logger.logGesture(`手势识别切换失败: ${error.message}`);
        this.setData({
          gestureStatus: '手势识别操作失败',
        });
      }
    },

    // 动作控制切换
    async toggleMotion() {
      if (!this.data.motionEnabled || !this.smartControlManager) return;

      const newState = !this.data.motionActive;

      try {
        if (newState) {
          await this.smartControlManager.startRecognition('motion');
          this.setData({
            motionActive: true,
            motionStatus: '正在监听设备动作...',
          });
          Logger.logMotion('动作识别已启动');
        } else {
          this.smartControlManager.stopRecognition('motion');
          this.setData({
            motionActive: false,
            motionStatus: '动作识别已停止',
          });
          Logger.logMotion('动作识别已停止');
        }
      } catch (error) {
        Logger.logMotion(`动作识别切换失败: ${error.message}`);
        this.setData({
          motionStatus: '动作识别操作失败',
        });
      }
    },

    // 更新语音状态
    updateVoiceStatus(message, type) {
      this.setData({
        voiceStatus: message,
      });
    },

    // 更新手势状态
    updateGestureStatus(message, type) {
      this.setData({
        gestureStatus: message,
      });
    },

    // LED控制 - 支持直接设置状态
    async controlLED(state) {
      if (this.data.loading) return;

      try {
        this.setData({ loading: true });

        if (this.apiService) {
          // 使用真实API控制LED
          await this.apiService.controlLED(state);
        }

        this.setData({
          ledState: state,
          loading: false,
        });

        Logger.logIoT(`LED已${state ? '开启' : '关闭'}`);
        wx.showToast({
          title: `LED已${state ? '开启' : '关闭'}`,
          icon: 'success',
        });
      } catch (error) {
        console.error('LED控制失败:', error);
        Logger.logIoT(`LED控制失败: ${error}`);
        this.setData({ loading: false });

        const errorInfo = this.apiService
          ? this.apiService.classifyError(error)
          : null;
        wx.showToast({
          title: errorInfo ? errorInfo.message : 'LED控制失败',
          icon: 'error',
        });
      }
    },

    // 校准动作传感器
    calibrateMotionSensors() {
      if (this.motionRecognition && this.data.motionActive) {
        this.motionRecognition.calibrateSensors();
        wx.showToast({
          title: '传感器已校准',
          icon: 'success',
        });
      } else {
        wx.showToast({
          title: '请先启动动作识别',
          icon: 'none',
        });
      }
    },

    // 清理资源
    cleanup() {
      // 停止智能控制管理器
      if (this.smartControlManager) {
        this.smartControlManager.stopAll();
      }

      Logger.logSystem('资源清理完成');
    },

    // 手势摄像头事件处理
    onGestureCameraClose() {
      this.setData({
        showGestureCamera: false,
      });
    },

    onGestureCameraReady() {
      Logger.logGesture('手势识别摄像头已准备就绪');
    },

    onGestureCameraError(error) {
      Logger.logGesture(`手势识别摄像头错误: ${error.detail}`);
      this.setData({
        showGestureCamera: false,
        gestureStatus: '摄像头错误',
      });
    },

    // 触发语音识别演示
    triggerVoiceRecognition() {
      if (this.data.voiceActive) {
        // 显示命令选择
        wx.showActionSheet({
          itemList: ['开灯', '关灯', '刷新数据', '显示状态'],
          success: (res) => {
            const commands = ['开灯', '关灯', '刷新', '状态'];
            const selectedCommand = commands[res.tapIndex];

            // 模拟语音识别过程
            this.setData({ voiceStatus: `模拟识别: "${selectedCommand}"` });

            setTimeout(() => {
              executeVoiceCommand(selectedCommand, this);
            }, 500);
          },
        });
      } else {
        wx.showToast({
          title: '请先启动语音识别',
          icon: 'none',
        });
      }
    },

    // 显示系统状态
    showSystemStatus() {
      if (this.smartControlManager) {
        const status = this.smartControlManager.getStatus();
        const statusText = `系统状态:
- 语音识别: ${status.active.voice ? '运行中' : '已停止'}
- 手势识别: ${status.active.gesture ? '运行中' : '已停止'}  
- 动作识别: ${status.active.motion ? '运行中' : '已停止'}

设备状态:
- 温度: ${this.data.temperature}°C
- 湿度: ${this.data.humidity}%
- LED: ${this.data.ledState ? '开启' : '关闭'}`;

        wx.showModal({
          title: '系统状态',
          content: statusText,
          showCancel: false,
          confirmText: '确定',
        });
      }
    },

    // 重置所有识别功能
    resetAllRecognitions() {
      wx.showModal({
        title: '重置确认',
        content: '确定要重置所有识别功能吗？',
        success: (res) => {
          if (res.confirm && this.smartControlManager) {
            this.smartControlManager.stopAll();

            setTimeout(async () => {
              try {
                await this.smartControlManager.init();
                wx.showToast({
                  title: '重置成功',
                  icon: 'success',
                });
              } catch (error) {
                wx.showToast({
                  title: '重置失败',
                  icon: 'error',
                });
              }
            }, 1000);
          }
        },
      });
    },

    // 运行系统测试
    async runSystemTest() {
      wx.showLoading({
        title: '正在运行测试...',
        mask: true,
      });

      try {
        const testResults = await debugHelper.runFullTestSuite(this);

        wx.hideLoading();

        const resultText = `测试完成！
通过: ${testResults.passed}/${testResults.total}
成功率: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%

${testResults.success ? '✅ 所有测试通过' : '⚠️ 部分测试失败'}`;

        wx.showModal({
          title: '测试结果',
          content: resultText,
          showCancel: false,
          confirmText: '查看详情',
          success: (res) => {
            if (res.confirm) {
              this.showDetailedTestResults();
            }
          },
        });
      } catch (error) {
        wx.hideLoading();
        wx.showToast({
          title: '测试执行失败',
          icon: 'error',
        });
        Logger.logSystem(`测试执行失败: ${error.message}`);
      }
    },

    // 显示详细测试结果
    showDetailedTestResults() {
      const report = debugHelper.generateTestReport();
      const detailText = report.details
        .map(
          (test) => `${test.passed ? '✅' : '❌'} ${test.name}: ${test.message}`
        )
        .join('\n');

      wx.showModal({
        title: '详细测试结果',
        content: detailText,
        showCancel: false,
        confirmText: '确定',
      });
    },

    // 模拟命令测试
    simulateCommands() {
      wx.showActionSheet({
        itemList: ['语音命令', '手势命令', '动作命令'],
        success: (res) => {
          switch (res.tapIndex) {
            case 0:
              this.simulateVoiceCommands();
              break;
            case 1:
              this.simulateGestureCommands();
              break;
            case 2:
              this.simulateMotionCommands();
              break;
          }
        },
      });
    },

    // 模拟语音命令
    simulateVoiceCommands() {
      wx.showActionSheet({
        itemList: ['开灯', '关灯', '刷新数据', '显示状态'],
        success: (res) => {
          const commands = ['开灯', '关灯', '刷新', '状态'];
          const command = commands[res.tapIndex];
          debugHelper.simulateCommand('voice', command, this);
        },
      });
    },

    // 模拟手势命令
    simulateGestureCommands() {
      wx.showActionSheet({
        itemList: [
          '竖拇指(开灯)',
          '倒拇指(关灯)',
          '张开手掌(刷新)',
          '胜利手势(状态)',
        ],
        success: (res) => {
          const gestures = ['thumbs_up', 'thumbs_down', 'open_palm', 'peace'];
          const gesture = gestures[res.tapIndex];
          debugHelper.simulateCommand('gesture', gesture, this);
        },
      });
    },

    // 模拟动作命令
    simulateMotionCommands() {
      wx.showActionSheet({
        itemList: ['摇晃(刷新)', '左倾斜(关灯)', '右倾斜(开灯)'],
        success: (res) => {
          const motions = ['shake', 'tilt_left', 'tilt_right'];
          const motion = motions[res.tapIndex];
          debugHelper.simulateCommand('motion', motion, this);
        },
      });
    },

    // 启用调试模式
    toggleDebugMode() {
      if (debugHelper.isDebugMode) {
        debugHelper.disableDebugMode();
        debugHelper.stopPerformanceMonitor();
        wx.showToast({
          title: '调试模式已关闭',
          icon: 'success',
        });
      } else {
        debugHelper.enableDebugMode();
        debugHelper.startPerformanceMonitor();
        wx.showToast({
          title: '调试模式已开启',
          icon: 'success',
        });
      }
    },
  },
});
