// debug-helper.js
// 调试和测试辅助工具

const { Logger } = require('./logger');

class DebugHelper {
  constructor() {
    this.testResults = [];
    this.isDebugMode = false;
  }

  // 启用调试模式
  enableDebugMode() {
    this.isDebugMode = true;
    Logger.logSystem('调试模式已启用');
  }

  // 禁用调试模式
  disableDebugMode() {
    this.isDebugMode = false;
    Logger.logSystem('调试模式已禁用');
  }

  // 测试API连接
  async testApiConnection(apiService) {
    const testName = 'API连接测试';
    Logger.logSystem(`开始${testName}`);

    try {
      if (!apiService) {
        throw new Error('API服务未初始化');
      }

      // 测试设备数据获取
      const deviceData = await apiService.fetchDeviceData();

      if (!deviceData) {
        throw new Error('设备数据获取失败');
      }

      if (
        typeof deviceData.temperature === 'undefined' ||
        typeof deviceData.humidity === 'undefined' ||
        typeof deviceData.led === 'undefined'
      ) {
        throw new Error('设备数据格式不正确');
      }

      this.addTestResult(testName, true, '设备数据获取成功');
      Logger.logSystem(`${testName}通过`);
      return true;
    } catch (error) {
      this.addTestResult(testName, false, error.message);
      Logger.logSystem(`${testName}失败: ${error.message}`);
      return false;
    }
  }

  // 测试LED控制
  async testLedControl(apiService) {
    const testName = 'LED控制测试';
    Logger.logSystem(`开始${testName}`);

    try {
      if (!apiService) {
        throw new Error('API服务未初始化');
      }

      // 测试LED开启
      await apiService.controlLED(true);
      Logger.logSystem('LED开启命令发送成功');

      // 等待一秒
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // 测试LED关闭
      await apiService.controlLED(false);
      Logger.logSystem('LED关闭命令发送成功');

      this.addTestResult(testName, true, 'LED控制功能正常');
      Logger.logSystem(`${testName}通过`);
      return true;
    } catch (error) {
      this.addTestResult(testName, false, error.message);
      Logger.logSystem(`${testName}失败: ${error.message}`);
      return false;
    }
  }

  // 测试智能控制管理器
  async testSmartControlManager(smartControlManager) {
    const testName = '智能控制管理器测试';
    Logger.logSystem(`开始${testName}`);

    try {
      if (!smartControlManager) {
        throw new Error('智能控制管理器未初始化');
      }

      // 检查初始化状态
      const status = smartControlManager.getStatus();
      if (!status.initialized) {
        throw new Error('智能控制管理器未正确初始化');
      }

      // 检查识别功能状态
      const activeCount = Object.values(status.active).filter(Boolean).length;
      if (activeCount === 0) {
        throw new Error('没有识别功能处于活动状态');
      }

      this.addTestResult(testName, true, `${activeCount}个识别功能正常运行`);
      Logger.logSystem(`${testName}通过`);
      return true;
    } catch (error) {
      this.addTestResult(testName, false, error.message);
      Logger.logSystem(`${testName}失败: ${error.message}`);
      return false;
    }
  }

  // 测试语音识别功能
  testVoiceRecognition(voiceRecognition) {
    const testName = '语音识别功能测试';
    Logger.logSystem(`开始${testName}`);

    try {
      if (!voiceRecognition) {
        throw new Error('语音识别服务未初始化');
      }

      const status = voiceRecognition.getStatus();
      if (!status.isActive) {
        throw new Error('语音识别未激活');
      }

      this.addTestResult(testName, true, '语音识别功能正常');
      Logger.logSystem(`${testName}通过`);
      return true;
    } catch (error) {
      this.addTestResult(testName, false, error.message);
      Logger.logSystem(`${testName}失败: ${error.message}`);
      return false;
    }
  }

  // 测试手势识别功能
  testGestureRecognition(gestureRecognition) {
    const testName = '手势识别功能测试';
    Logger.logSystem(`开始${testName}`);

    try {
      if (!gestureRecognition) {
        throw new Error('手势识别服务未初始化');
      }

      const status = gestureRecognition.getStatus();
      if (!status.isActive) {
        throw new Error('手势识别未激活');
      }

      this.addTestResult(testName, true, '手势识别功能正常');
      Logger.logSystem(`${testName}通过`);
      return true;
    } catch (error) {
      this.addTestResult(testName, false, error.message);
      Logger.logSystem(`${testName}失败: ${error.message}`);
      return false;
    }
  }

  // 测试动作识别功能
  testMotionRecognition(motionRecognition) {
    const testName = '动作识别功能测试';
    Logger.logSystem(`开始${testName}`);

    try {
      if (!motionRecognition) {
        throw new Error('动作识别服务未初始化');
      }

      const status = motionRecognition.getStatus();
      if (!status.isActive) {
        throw new Error('动作识别未激活');
      }

      this.addTestResult(testName, true, '动作识别功能正常');
      Logger.logSystem(`${testName}通过`);
      return true;
    } catch (error) {
      this.addTestResult(testName, false, error.message);
      Logger.logSystem(`${testName}失败: ${error.message}`);
      return false;
    }
  }

  // 运行完整测试套件
  async runFullTestSuite(pageContext) {
    Logger.logSystem('开始运行完整测试套件');
    this.testResults = [];

    const tests = [
      () => this.testApiConnection(pageContext.apiService),
      () => this.testLedControl(pageContext.apiService),
      () => this.testSmartControlManager(pageContext.smartControlManager),
    ];

    let passedTests = 0;
    let totalTests = tests.length;

    for (const test of tests) {
      try {
        const result = await test();
        if (result) passedTests++;
      } catch (error) {
        Logger.logSystem(`测试执行错误: ${error.message}`);
      }

      // 测试间隔
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    const testSummary = {
      total: totalTests,
      passed: passedTests,
      failed: totalTests - passedTests,
      success: passedTests === totalTests,
    };

    Logger.logSystem(`测试套件完成: ${passedTests}/${totalTests} 通过`);
    return testSummary;
  }

  // 添加测试结果
  addTestResult(testName, passed, message) {
    this.testResults.push({
      name: testName,
      passed,
      message,
      timestamp: new Date().toLocaleTimeString(),
    });
  }

  // 获取测试结果
  getTestResults() {
    return this.testResults;
  }

  // 生成测试报告
  generateTestReport() {
    const passedTests = this.testResults.filter((test) => test.passed);
    const failedTests = this.testResults.filter((test) => !test.passed);

    const report = {
      summary: {
        total: this.testResults.length,
        passed: passedTests.length,
        failed: failedTests.length,
        successRate:
          this.testResults.length > 0
            ? ((passedTests.length / this.testResults.length) * 100).toFixed(1)
            : 0,
      },
      details: this.testResults,
      timestamp: new Date().toLocaleString(),
    };

    return report;
  }

  // 清除测试结果
  clearTestResults() {
    this.testResults = [];
    Logger.logSystem('测试结果已清除');
  }

  // 模拟命令测试
  simulateCommand(type, command, pageContext) {
    Logger.logSystem(`模拟${type}命令: ${command}`);

    try {
      switch (type) {
        case 'voice':
          const { executeVoiceCommand } = require('./command-executor');
          executeVoiceCommand(command, pageContext);
          break;
        case 'gesture':
          const { executeGestureCommand } = require('./command-executor');
          executeGestureCommand(command, pageContext);
          break;
        case 'motion':
          const { executeMotionCommand } = require('./command-executor');
          executeMotionCommand(command, pageContext);
          break;
        default:
          throw new Error(`未知的命令类型: ${type}`);
      }

      Logger.logSystem(`${type}命令模拟成功`);
      return true;
    } catch (error) {
      Logger.logSystem(`${type}命令模拟失败: ${error.message}`);
      return false;
    }
  }

  // 性能监控
  startPerformanceMonitor() {
    if (this.performanceInterval) {
      clearInterval(this.performanceInterval);
    }

    this.performanceInterval = setInterval(() => {
      const memoryInfo = wx.getSystemInfoSync();
      Logger.logSystem(
        `内存使用情况 - 可用内存: ${memoryInfo.memorySize || 'N/A'}MB`
      );
    }, 30000); // 每30秒检查一次

    Logger.logSystem('性能监控已启动');
  }

  // 停止性能监控
  stopPerformanceMonitor() {
    if (this.performanceInterval) {
      clearInterval(this.performanceInterval);
      this.performanceInterval = null;
      Logger.logSystem('性能监控已停止');
    }
  }
}

// 创建全局实例
const debugHelper = new DebugHelper();

module.exports = {
  DebugHelper,
  debugHelper,
};
