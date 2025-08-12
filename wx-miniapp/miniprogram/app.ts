// app.ts
// 智能IoT控制应用

App<IAppOption>({
  globalData: {
    // OneNet平台配置
    oneNetConfig: {
      authorKey:
        'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
      version: '2022-05-01',
      userId: '460597',
      productId: 'lR2YZECFrm',
      deviceName: 'd1',
    },

    // API端点
    apiEndpoints: {
      query: 'https://iot-api.heclouds.com/thingmodel/query-device-property',
      control: 'https://iot-api.heclouds.com/thingmodel/set-device-property',
    },

    // 应用状态
    appStatus: {
      initialized: false,
      connected: false,
      authToken: '',
    },
  },

  onLaunch() {
    console.log('智能IoT控制应用启动');

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || [];
    logs.unshift(Date.now());
    wx.setStorageSync('logs', logs);

    // 初始化应用
    this.initApp();
  },

  onShow() {
    console.log('应用进入前台');
  },

  onHide() {
    console.log('应用进入后台');
  },

  onError(error: string) {
    console.error('应用错误:', error);
    wx.showToast({
      title: '应用出现错误',
      icon: 'error',
    });
  },

  // 初始化应用
  async initApp() {
    try {
      // 生成认证Token
      await this.generateAuthToken();

      this.globalData.appStatus.initialized = true;
      console.log('应用初始化完成');
    } catch (error) {
      console.error('应用初始化失败:', error);
    }
  },

  // 生成认证Token
  async generateAuthToken() {
    try {
      const config = this.globalData.oneNetConfig;
      const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
      const method = 'sha1';
      let res = 'userid' + '/' + config.userId;

      // 简化版token生成（实际项目中需要使用crypto库）
      const key = et + '\n' + method + '\n' + res + '\n' + config.version;

      // 模拟token生成
      const token = `version=${config.version}&res=${encodeURIComponent(
        res
      )}&et=${et}&method=${method}&sign=mock_signature`;

      this.globalData.appStatus.authToken = token;
      console.log('Token生成成功');
    } catch (error) {
      console.error('Token生成失败:', error);
      throw error;
    }
  },

  // 获取全局数据
  getGlobalData() {
    return this.globalData;
  },
});
