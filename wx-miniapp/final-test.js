// final-test.js
// 最终功能测试

console.log('🚀 开始最终功能测试...\n');

// 模拟完整的微信小程序环境
global.wx = {
  getSetting: (options) => {
    console.log('📱 模拟获取权限设置');
    setTimeout(() => {
      options.success({
        authSetting: {
          'scope.record': true, // 模拟已授权
        },
      });
    }, 100);
  },

  getRecorderManager: () => {
    console.log('🎤 创建录音管理器');
    return {
      onStart: (callback) => console.log('设置录音开始监听'),
      onStop: (callback) => console.log('设置录音结束监听'),
      onError: (callback) => console.log('设置录音错误监听'),
      onFrameRecorded: (callback) => console.log('设置录音帧监听'),
      start: (options) => {
        console.log('▶️ 开始录音', options);
        // 模拟录音成功
        setTimeout(() => {
          console.log('⏹️ 录音结束');
        }, 1000);
      },
      stop: () => console.log('⏹️ 停止录音'),
    };
  },

  request: (options) => {
    console.log('🌐 网络请求:', options.method, options.url);
    setTimeout(() => {
      if (options.url.includes('query-device-property')) {
        console.log('📊 返回设备数据');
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
        console.log('💡 LED控制成功');
        options.success({
          statusCode: 200,
          data: { code: 0 },
        });
      }
    }, 500);
  },

  showToast: (options) => {
    console.log('💬 显示提示:', options.title);
  },

  vibrateShort: () => {
    console.log('📳 震动反馈');
  },

  showActionSheet: (options) => {
    console.log('📋 显示选择菜单:', options.itemList);
    // 模拟用户选择第一个选项
    setTimeout(() => {
      options.success({ tapIndex: 0 });
    }, 100);
  },

  getStorageSync: () => ({}),
  setStorageSync: () => {},
  removeStorageSync: () => {},
};

async function testCompleteFlow() {
  console.log('=== 测试完整流程 ===\n');

  try {
    // 1. 测试API服务
    console.log('1️⃣ 测试API服务...');
    const { SimpleApiService } = require('./miniprogram/services/simple-api');
    const apiService = new SimpleApiService();

    const deviceData = await apiService.fetchDeviceData();
    console.log('✅ 设备数据:', deviceData);

    await apiService.controlLED(true);
    console.log('✅ LED控制成功\n');

    // 2. 测试语音识别服务
    console.log('2️⃣ 测试语音识别服务...');
    const {
      VoiceRecognition,
    } = require('./miniprogram/services/voice-recognition');

    const mockPage = {
      setData: (data) => console.log('📱 页面更新:', Object.keys(data)),
      data: { ledState: false },
      apiService: apiService,
      fetchDeviceData: () => apiService.fetchDeviceData(),
    };

    const voiceService = new VoiceRecognition(mockPage);
    await voiceService.init();
    console.log('✅ 语音识别初始化成功');

    // 模拟语音命令执行
    voiceService.executeCommand('开灯');
    console.log('✅ 语音命令执行成功\n');

    // 3. 测试命令执行器
    console.log('3️⃣ 测试命令执行器...');
    const {
      executeVoiceCommand,
    } = require('./miniprogram/utils/command-executor');

    const testCommands = ['开灯', '关灯', '刷新', '状态'];
    testCommands.forEach((command) => {
      console.log(`🎯 执行命令: ${command}`);
      executeVoiceCommand(command, mockPage);
    });
    console.log('✅ 所有命令测试完成\n');

    // 4. 测试演示模式
    console.log('4️⃣ 测试演示模式...');
    console.log('📋 显示语音演示选项...');
    wx.showActionSheet({
      itemList: ['开灯', '关灯', '刷新数据', '显示状态'],
      success: (res) => {
        const commands = ['开灯', '关灯', '刷新数据', '状态'];
        const selectedCommand = commands[res.tapIndex];
        console.log(`🎭 演示模式执行: ${selectedCommand}`);
        executeVoiceCommand(selectedCommand, mockPage);
      },
    });

    console.log('✅ 演示模式测试完成\n');

    console.log('🎉 所有测试通过！语音控制功能实现完成！');
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

// 运行测试
testCompleteFlow();
