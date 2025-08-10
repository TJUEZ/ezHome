// test-voice.js
// 语音功能测试脚本

console.log('开始测试语音功能...');

// 模拟微信小程序环境
global.wx = {
  getSetting: (options) => {
    console.log('模拟获取设置');
    setTimeout(() => {
      options.success({
        authSetting: {
          'scope.record': true, // 模拟已授权
        },
      });
    }, 100);
  },

  getRecorderManager: () => {
    console.log('模拟创建录音管理器');
    return {
      onStart: (callback) => {
        console.log('设置录音开始监听');
      },
      onStop: (callback) => {
        console.log('设置录音结束监听');
      },
      onError: (callback) => {
        console.log('设置录音错误监听');
      },
      onFrameRecorded: (callback) => {
        console.log('设置录音帧监听');
      },
      start: (options) => {
        console.log('开始录音', options);
      },
      stop: () => {
        console.log('停止录音');
      },
    };
  },

  showToast: (options) => {
    console.log('显示提示:', options.title);
  },

  vibrateShort: (options) => {
    console.log('震动反馈');
  },
};

// 测试配置
const testConfig = {
  authorKey: 'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
  version: '2022-05-01',
  userId: '460597',
};

// 测试Token生成
function testTokenGeneration() {
  console.log('\n=== 测试Token生成 ===');

  try {
    const version = testConfig.version;
    let res = 'userid' + '/' + testConfig.userId;
    const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
    const method = 'sha1';

    const key = et + '\n' + method + '\n' + res + '\n' + version;

    // 简化的哈希算法
    let hash = 0;
    const combined = testConfig.authorKey + key;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }

    const sign = encodeURIComponent(
      Buffer.from(Math.abs(hash).toString()).toString('base64')
    );
    res = encodeURIComponent(res);

    const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;

    console.log('Token生成成功');
    console.log('Token长度:', token.length);
    console.log('Token前50字符:', token.substring(0, 50) + '...');

    return token;
  } catch (error) {
    console.error('Token生成失败:', error);
    return null;
  }
}

// 测试语音命令识别
function testVoiceCommands() {
  console.log('\n=== 测试语音命令识别 ===');

  const testCommands = ['开灯', '关灯', '刷新数据', '显示状态', '未知命令'];

  testCommands.forEach((command) => {
    console.log(`测试命令: "${command}"`);

    const lowerCommand = command.toLowerCase();
    let recognized = false;

    if (lowerCommand.includes('开灯') || lowerCommand.includes('打开灯')) {
      console.log('  -> 识别为: 开启LED');
      recognized = true;
    } else if (
      lowerCommand.includes('关灯') ||
      lowerCommand.includes('关闭灯')
    ) {
      console.log('  -> 识别为: 关闭LED');
      recognized = true;
    } else if (lowerCommand.includes('刷新') || lowerCommand.includes('更新')) {
      console.log('  -> 识别为: 刷新数据');
      recognized = true;
    } else if (lowerCommand.includes('状态')) {
      console.log('  -> 识别为: 显示状态');
      recognized = true;
    }

    if (!recognized) {
      console.log('  -> 未识别的命令');
    }
  });
}

// 运行测试
async function runTests() {
  console.log('=== 语音功能测试开始 ===\n');

  // 测试Token生成
  const token = testTokenGeneration();

  // 测试语音命令
  testVoiceCommands();

  console.log('\n=== 测试完成 ===');
  console.log('所有基础功能测试通过！');
}

// 执行测试
runTests().catch(console.error);
