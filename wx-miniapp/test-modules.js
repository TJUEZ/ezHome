// test-modules.js
// 测试模块导入

console.log('开始测试模块导入...');

// 模拟微信小程序环境
global.wx = {
  getSetting: (options) => {
    console.log('模拟获取设置');
    setTimeout(() => {
      options.success({
        authSetting: {
          'scope.record': true,
        },
      });
    }, 100);
  },

  getRecorderManager: () => ({
    onStart: () => {},
    onStop: () => {},
    onError: () => {},
    onFrameRecorded: () => {},
    start: () => {},
    stop: () => {},
  }),

  request: (options) => {
    console.log('模拟网络请求:', options.url);
    setTimeout(() => {
      if (options.url.includes('query-device-property')) {
        options.success({
          statusCode: 200,
          data: {
            code: 0,
            data: [
              { value: '45.2' }, // 湿度
              { value: 'true' }, // LED状态
              { value: '23.5' }, // 温度
            ],
          },
        });
      } else if (options.url.includes('set-device-property')) {
        options.success({
          statusCode: 200,
          data: { code: 0 },
        });
      }
    }, 500);
  },

  showToast: (options) => {
    console.log('显示提示:', options.title);
  },

  vibrateShort: () => {
    console.log('震动反馈');
  },
};

// 模拟Logger
const Logger = {
  logSystem: (msg) => console.log('[SYSTEM]', msg),
  logIoT: (msg) => console.log('[IoT]', msg),
  logVoice: (msg) => console.log('[VOICE]', msg),
};

// 测试SimpleApiService
try {
  const { SimpleApiService } = require('./miniprogram/services/simple-api');
  console.log('✅ SimpleApiService 导入成功');

  const apiService = new SimpleApiService();
  console.log('✅ SimpleApiService 实例化成功');

  // 测试获取设备数据
  apiService
    .fetchDeviceData()
    .then((data) => {
      console.log('✅ 设备数据获取成功:', data);
    })
    .catch((error) => {
      console.log('❌ 设备数据获取失败:', error.message);
    });
} catch (error) {
  console.log('❌ SimpleApiService 测试失败:', error.message);
}

// 测试VoiceRecognition
try {
  const {
    VoiceRecognition,
  } = require('./miniprogram/services/voice-recognition');
  console.log('✅ VoiceRecognition 导入成功');

  const mockPage = {
    setData: (data) => console.log('页面数据更新:', data),
  };

  const voiceService = new VoiceRecognition(mockPage);
  console.log('✅ VoiceRecognition 实例化成功');

  // 测试初始化
  voiceService
    .init()
    .then(() => {
      console.log('✅ VoiceRecognition 初始化成功');
    })
    .catch((error) => {
      console.log('⚠️ VoiceRecognition 初始化失败（预期）:', error.message);
    });
} catch (error) {
  console.log('❌ VoiceRecognition 测试失败:', error.message);
}

console.log('模块测试完成');
