// test-report-generator.js
// 测试报告生成器

const { Logger } = require('./logger');

class TestReportGenerator {
  constructor() {
    this.testSessions = [];
    this.currentSession = null;
  }

  // 开始新的测试会话
  startTestSession(sessionName = '系统测试') {
    this.currentSession = {
      name: sessionName,
      startTime: Date.now(),
      endTime: null,
      tests: [],
      summary: null,
    };

    Logger.logSystem(`开始测试会话: ${sessionName}`);
  }

  // 结束当前测试会话
  endTestSession() {
    if (!this.currentSession) {
      return null;
    }

    this.currentSession.endTime = Date.now();
    this.currentSession.summary = this.generateSessionSummary();

    this.testSessions.push(this.currentSession);
    const session = this.currentSession;
    this.currentSession = null;

    Logger.logSystem(`测试会话结束: ${session.name}`);
    return session;
  }

  // 添加测试结果
  addTestResult(testName, passed, details = '', duration = 0) {
    if (!this.currentSession) {
      this.startTestSession();
    }

    const testResult = {
      name: testName,
      passed,
      details,
      duration,
      timestamp: Date.now(),
    };

    this.currentSession.tests.push(testResult);
    Logger.logSystem(`测试结果记录: ${testName} - ${passed ? '通过' : '失败'}`);
  }

  // 生成会话摘要
  generateSessionSummary() {
    if (!this.currentSession) {
      return null;
    }

    const tests = this.currentSession.tests;
    const totalTests = tests.length;
    const passedTests = tests.filter((test) => test.passed).length;
    const failedTests = totalTests - passedTests;
    const totalDuration =
      this.currentSession.endTime - this.currentSession.startTime;

    return {
      totalTests,
      passedTests,
      failedTests,
      successRate:
        totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : 0,
      totalDuration,
      averageTestDuration:
        totalTests > 0 ? Math.round(totalDuration / totalTests) : 0,
    };
  }

  // 生成详细报告
  generateDetailedReport(sessionIndex = -1) {
    const session =
      sessionIndex === -1
        ? this.testSessions[this.testSessions.length - 1]
        : this.testSessions[sessionIndex];

    if (!session) {
      return null;
    }

    const report = {
      sessionInfo: {
        name: session.name,
        startTime: new Date(session.startTime).toLocaleString(),
        endTime: new Date(session.endTime).toLocaleString(),
        duration: this.formatDuration(session.endTime - session.startTime),
      },
      summary: session.summary,
      testDetails: session.tests.map((test) => ({
        name: test.name,
        status: test.passed ? '✅ 通过' : '❌ 失败',
        details: test.details,
        duration: `${test.duration}ms`,
        time: new Date(test.timestamp).toLocaleTimeString(),
      })),
      recommendations: this.generateRecommendations(session),
    };

    return report;
  }

  // 生成建议
  generateRecommendations(session) {
    const recommendations = [];
    const failedTests = session.tests.filter((test) => !test.passed);

    if (failedTests.length === 0) {
      recommendations.push('🎉 所有测试都通过了！系统运行正常。');
    } else {
      recommendations.push(
        `⚠️ 有 ${failedTests.length} 个测试失败，需要关注以下问题：`
      );

      failedTests.forEach((test) => {
        if (test.name.includes('API')) {
          recommendations.push('• 检查网络连接和API服务状态');
        } else if (test.name.includes('识别')) {
          recommendations.push('• 检查识别服务的权限和初始化状态');
        } else if (test.name.includes('LED')) {
          recommendations.push('• 检查设备连接和控制命令');
        }
      });
    }

    // 性能建议
    const avgDuration = session.summary.averageTestDuration;
    if (avgDuration > 5000) {
      recommendations.push('• 测试执行时间较长，建议优化网络或减少测试复杂度');
    }

    return recommendations;
  }

  // 格式化持续时间
  formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);

    if (minutes > 0) {
      return `${minutes}分${seconds % 60}秒`;
    } else {
      return `${seconds}秒`;
    }
  }

  // 生成简化报告文本
  generateSimpleReportText(sessionIndex = -1) {
    const report = this.generateDetailedReport(sessionIndex);
    if (!report) {
      return '没有可用的测试报告';
    }

    const lines = [
      `📊 测试报告 - ${report.sessionInfo.name}`,
      `⏰ 测试时间: ${report.sessionInfo.startTime}`,
      `⏱️ 持续时间: ${report.sessionInfo.duration}`,
      '',
      `📈 测试摘要:`,
      `• 总测试数: ${report.summary.totalTests}`,
      `• 通过数: ${report.summary.passedTests}`,
      `• 失败数: ${report.summary.failedTests}`,
      `• 成功率: ${report.summary.successRate}%`,
      '',
      `📋 测试详情:`,
    ];

    report.testDetails.forEach((test) => {
      lines.push(`${test.status} ${test.name}`);
      if (test.details) {
        lines.push(`  └─ ${test.details}`);
      }
    });

    lines.push('');
    lines.push('💡 建议:');
    report.recommendations.forEach((rec) => {
      lines.push(rec);
    });

    return lines.join('\n');
  }

  // 导出报告数据
  exportReportData(sessionIndex = -1) {
    const report = this.generateDetailedReport(sessionIndex);
    if (!report) {
      return null;
    }

    try {
      const reportData = JSON.stringify(report, null, 2);
      Logger.logSystem('测试报告数据已生成');
      return reportData;
    } catch (error) {
      Logger.logSystem(`报告导出失败: ${error.message}`);
      return null;
    }
  }

  // 获取所有会话摘要
  getAllSessionsSummary() {
    return this.testSessions.map((session, index) => ({
      index,
      name: session.name,
      time: new Date(session.startTime).toLocaleString(),
      summary: session.summary,
    }));
  }

  // 清理旧的测试会话
  cleanupOldSessions(maxSessions = 10) {
    if (this.testSessions.length > maxSessions) {
      const removed = this.testSessions.splice(
        0,
        this.testSessions.length - maxSessions
      );
      Logger.logSystem(`清理了 ${removed.length} 个旧的测试会话`);
    }
  }

  // 重置所有数据
  reset() {
    this.testSessions = [];
    this.currentSession = null;
    Logger.logSystem('测试报告数据已重置');
  }
}

// 创建全局实例
const testReportGenerator = new TestReportGenerator();

module.exports = {
  TestReportGenerator,
  testReportGenerator,
};
