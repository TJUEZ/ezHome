// test-api-fix.js
// 测试修复后的API调用

console.log('🌐 测试修复后的API调用...\n');

// 模拟微信小程序环境
global.wx = {
  request: (options) => {
    console.log('📡 发起网络请求:');
    console.log('  - URL:', options.url);
    console.log('  - Method:', options.method);
    console.log(
      '  - Authorization:',
      options.header.authorization ? 'Present' : 'Missing'
    );

    // 模拟真实的OneNet API响应
    setTimeout(() => {
      if (options.url.includes('query-device-property')) {
        console.log('📊 模拟设备数据响应');
        options.success({
          statusCode: 200,
          data: {
            code: 0,
            msg: 'success',
            data: [
              { value: '45.2' }, // 湿度
              { value: 'true' }, // LED状态
              { value: '23.5' }, // 温度
            ],
          },
        });
      } else if (options.url.includes('set-device-property')) {
        console.log('💡 模拟LED控制响应');
        options.success({
          statusCode: 200,
          data: {
            code: 0,
            msg: 'success',
          },
        });
      }
    }, 500);
  },

  getStorageSync: () => ({}),
  setStorageSync: () => {},
  removeStorageSync: () => {},
};

async function testApiCalls() {
  try {
    // 测试SimpleApiService
    const { SimpleApiService } = require('./miniprogram/services/simple-api');
    console.log('✅ SimpleApiService 导入成功');

    const apiService = new SimpleApiService();
    console.log('✅ SimpleApiService 实例化成功');
    console.log('🔑 Token已生成:', apiService.token ? 'Yes' : 'No');
    console.log();

    // 测试获取设备数据
    console.log('1️⃣ 测试获取设备数据...');
    const deviceData = await apiService.fetchDeviceData();
    console.log('✅ 设备数据获取成功:');
    console.log('  - 温度:', deviceData.temperature, '°C');
    console.log('  - 湿度:', deviceData.humidity, '%');
    console.log('  - LED状态:', deviceData.led ? '开启' : '关闭');
    console.log();

    // 测试LED控制
    console.log('2️⃣ 测试LED控制...');
    await apiService.controlLED(true);
    console.log('✅ LED开启成功');

    await apiService.controlLED(false);
    console.log('✅ LED关闭成功');
    console.log();

    // 测试连接状态
    console.log('3️⃣ 测试连接状态...');
    const isConnected = await apiService.testConnection();
    console.log('✅ 连接测试:', isConnected ? '成功' : '失败');

    const status = apiService.getConnectionStatus();
    console.log('✅ 连接状态:', status);
    console.log();

    console.log('🎉 所有API测试通过！');
  } catch (error) {
    console.error('❌ API测试失败:', error.message);
  }
}

// 运行测试
testApiCalls();
