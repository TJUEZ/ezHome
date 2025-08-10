// index.js
// 智能IoT控制应用主页面
const { Logger } = require('../../utils/logger');
const { ApiService } = require('../../services/api');
const { executeMotionCommand } = require('../../utils/command-executor');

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
  },

  // API服务实例
  apiService: null,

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
        this.apiService = new ApiService({
          authorKey: config.author_key,
          version: config.version,
          userId: config.user_id,
          productId: config.product_id,
          deviceName: config.device_name,
        });

        // 初始化服务
        await this.apiService.init();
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
    initSmartControls() {
      // 模拟自动启动各种识别功能
      setTimeout(() => {
        if (this.data.voiceEnabled) {
          this.setData({
            voiceActive: true,
            voiceStatus: '语音识别运行中',
          });
          Logger.logVoice('语音识别已启动');
        }
      }, 1000);

      setTimeout(() => {
        if (this.data.gestureEnabled) {
          this.setData({
            gestureActive: true,
            gestureStatus: '手势识别运行中',
          });
          Logger.logGesture('手势识别已启动');
        }
      }, 1500);

      setTimeout(() => {
        if (this.data.motionEnabled) {
          this.setData({
            motionActive: true,
            motionStatus: '动作识别运行中',
          });
          this.startMotionMonitoring();
          Logger.logMotion('动作识别已启动');
        }
      }, 2000);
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
    toggleVoice() {
      if (!this.data.voiceEnabled) return;

      const newState = !this.data.voiceActive;
      this.setData({
        voiceActive: newState,
        voiceStatus: newState ? '正在监听语音命令...' : '语音识别已停止',
      });

      Logger.logVoice(`语音识别${newState ? '启动' : '停止'}`);

      if (newState) {
        this.startVoiceRecognition();
      } else {
        this.stopVoiceRecognition();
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

      Logger.logGesture(`手势识别${newState ? '启动' : '停止'}`);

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

      Logger.logMotion(`动作识别${newState ? '启动' : '停止'}`);

      if (newState) {
        this.startMotionMonitoring();
      } else {
        this.stopMotionMonitoring();
      }
    },

    // 启动语音识别
    startVoiceRecognition() {
      // TODO: 实现语音识别
      console.log('启动语音识别');
    },

    // 停止语音识别
    stopVoiceRecognition() {
      // TODO: 停止语音识别
      console.log('停止语音识别');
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
    executeMotionCommand(motion) {
      executeMotionCommand(motion, this);
    },

    // 清理资源
    cleanup() {
      wx.stopAccelerometer();
    },
  },
});
