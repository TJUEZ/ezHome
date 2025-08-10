// simple-api.js
// 简化的OneNet API服务 - JavaScript版本

const { Logger } = require('../utils/logger');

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

// 微信小程序环境下的base64编码函数
function wxBase64Encode(str) {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  let i = 0;

  while (i < str.length) {
    const a = str.charCodeAt(i++);
    const b = i < str.length ? str.charCodeAt(i++) : 0;
    const c = i < str.length ? str.charCodeAt(i++) : 0;

    const bitmap = (a << 16) | (b << 8) | c;

    result += chars.charAt((bitmap >> 18) & 63);
    result += chars.charAt((bitmap >> 12) & 63);
    result += chars.charAt((bitmap >> 6) & 63);
    result += chars.charAt(bitmap & 63);
  }

  // 添加padding
  const padding = str.length % 3;
  if (padding === 1) {
    result = result.slice(0, -2) + '==';
  } else if (padding === 2) {
    result = result.slice(0, -1) + '=';
  }

  return result;
}

// 简化的HMAC-SHA1实现
function simpleHmacSha1(key, message) {
  let hash = 0x67452301;
  const combined = key + message;

  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & 0xffffffff;
  }

  const positiveHash = Math.abs(hash);
  const hashStr = positiveHash.toString(16).padStart(8, '0');

  return wxBase64Encode(hashStr);
}

// 创建Token - 参考uniapp-stm32实现
function createCommonToken(params) {
  try {
    const version = params.version;
    let res = 'userid' + '/' + params.user_id;
    const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
    const method = 'sha1';

    const key = et + '\n' + method + '\n' + res + '\n' + version;

    // 使用简化的HMAC-SHA1算法
    let sign = simpleHmacSha1(params.author_key, key);

    res = encodeURIComponent(res);
    sign = encodeURIComponent(sign);
    const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;

    return token;
  } catch (error) {
    console.error('Token生成失败:', error);
    throw error;
  }
}

class SimpleApiService {
  constructor() {
    this.token = '';
    this.config = OneNetConfig;
    this.initToken();
  }

  // 初始化Token
  initToken() {
    try {
      const params = {
        author_key: this.config.authorKey,
        version: this.config.version,
        user_id: this.config.userId,
      };
      this.token = createCommonToken(params);
      Logger.logSystem('OneNet Token初始化成功');
    } catch (error) {
      Logger.logSystem(`Token初始化失败: ${error}`);
      console.error('Token初始化失败:', error);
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
}

module.exports = {
  SimpleApiService,
  OneNetConfig,
  createCommonToken,
};
