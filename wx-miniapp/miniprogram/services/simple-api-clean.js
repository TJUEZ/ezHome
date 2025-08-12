// simple-api-clean.js
// 简化的OneNet API服务 - 修复版本

const { Logger } = require('../utils/logger');
const { createCommonToken, validateToken } = require('./onenet-auth-simple');

// OneNet配置
const OneNetConfig = {
  authorKey: 'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
  version: '2022-05-01',
  userId: '460597',
  productId: 'lR2YZECFrm',
  deviceName: 'd1',
  baseUrl: 'https://iot-api.heclouds.com',
  dataMapping: {
    humidity: 0,
    led: 1,
    temperature: 2,
  },
};

class SimpleApiService {
  constructor() {
    this.token = '';
    this.config = OneNetConfig;
    this.initToken();
  }

  // 初始化Token
  async initToken() {
    try {
      const params = {
        author_key: this.config.authorKey,
        version: this.config.version,
        user_id: this.config.userId,
      };

      console.log('开始生成OneNet Token...');
      const token = await createCommonToken(params);

      if (!validateToken(token)) {
        throw new Error('生成的Token格式无效');
      }

      this.token = token;
      console.log('OneNet Token生成成功:', token.substring(0, 50) + '...');
      Logger.logSystem('OneNet Token初始化成功');
    } catch (error) {
      Logger.logSystem(`Token初始化失败: ${error.message}`);
      console.error('Token初始化失败:', error);
      throw error;
    }
  }

  // 获取设备数据
  fetchDeviceData() {
    return new Promise((resolve, reject) => {
      Logger.logIoT('开始获取设备数据');

      wx.request({
        url: `${this.config.baseUrl}/thingmodel/query-device-property`,
        method: 'GET',
        data: {
          product_id: this.config.productId,
          device_name: this.config.deviceName,
        },
        header: {
          authorization: this.token,
        },
        success: (res) => {
          try {
            console.log('API响应:', res.data);

            if (res.statusCode !== 200) {
              throw new Error(
                `HTTP ${res.statusCode}: ${res.errMsg || '请求失败'}`
              );
            }

            if (res.data.code !== 0) {
              throw new Error(`API错误: ${res.data.msg || '未知错误'}`);
            }

            // 解析数据
            const rawData = res.data.data;
            if (!Array.isArray(rawData) || rawData.length < 3) {
              throw new Error('数据格式错误');
            }

            const deviceData = {
              temperature:
                rawData[this.config.dataMapping.temperature]?.value || '--',
              humidity:
                rawData[this.config.dataMapping.humidity]?.value || '--',
              led:
                rawData[this.config.dataMapping.led]?.value === 'true' ||
                rawData[this.config.dataMapping.led]?.value === true,
              timestamp: Date.now(),
            };

            Logger.logIoT(
              `设备数据获取成功: 温度${deviceData.temperature}°C, 湿度${
                deviceData.humidity
              }%, LED${deviceData.led ? '开启' : '关闭'}`
            );

            resolve(deviceData);
          } catch (error) {
            Logger.logIoT(`数据解析失败: ${error}`);
            reject(error);
          }
        },
        fail: (error) => {
          Logger.logIoT(`设备数据获取失败: ${error.errMsg}`);
          reject(new Error(`网络请求失败: ${error.errMsg}`));
        },
      });
    });
  }

  // 控制LED
  controlLED(state) {
    return new Promise((resolve, reject) => {
      Logger.logIoT(`开始控制LED: ${state ? '开启' : '关闭'}`);

      wx.request({
        url: `${this.config.baseUrl}/thingmodel/set-device-property`,
        method: 'POST',
        data: {
          product_id: this.config.productId,
          device_name: this.config.deviceName,
          params: {
            led: state,
          },
        },
        header: {
          authorization: this.token,
          'Content-Type': 'application/json',
        },
        success: (res) => {
          try {
            console.log('LED控制响应:', res.data);

            if (res.statusCode !== 200) {
              throw new Error(
                `HTTP ${res.statusCode}: ${res.errMsg || '请求失败'}`
              );
            }

            if (res.data.code !== 0) {
              throw new Error(`API错误: ${res.data.msg || '未知错误'}`);
            }

            Logger.logIoT(`LED控制成功: ${state ? '已开启' : '已关闭'}`);
            resolve();
          } catch (error) {
            Logger.logIoT(`LED控制失败: ${error}`);
            reject(error);
          }
        },
        fail: (error) => {
          Logger.logIoT(`LED控制请求失败: ${error.errMsg}`);
          reject(new Error(`网络请求失败: ${error.errMsg}`));
        },
      });
    });
  }

  // 测试连接
  async testConnection() {
    try {
      await this.fetchDeviceData();
      return true;
    } catch (error) {
      console.error('连接测试失败:', error);
      return false;
    }
  }

  // 获取连接状态
  getConnectionStatus() {
    return this.token ? 'connected' : 'disconnected';
  }

  // 刷新Token
  refreshToken() {
    this.initToken();
  }

  // 错误分类
  classifyError(error) {
    if (!navigator.onLine) {
      return { type: 'network', message: '网络连接已断开，请检查网络设置' };
    }

    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      return { type: 'network', message: '无法连接到服务器，请检查网络连接' };
    }

    if (error.message.includes('timeout')) {
      return { type: 'timeout', message: '请求超时，请稍后重试' };
    }

    if (error.message.includes('500')) {
      return { type: 'server', message: '服务器内部错误，请稍后重试' };
    }

    if (error.message.includes('404')) {
      return { type: 'api', message: 'API接口不存在，请联系技术支持' };
    }

    if (error.message.includes('authentication failed')) {
      return { type: 'auth', message: '认证失败，请检查密钥配置' };
    }

    return { type: 'unknown', message: error.message || '未知错误，请重试' };
  }
}

module.exports = {
  SimpleApiService,
  OneNetConfig,
  createCommonToken,
};
