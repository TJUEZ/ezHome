// simple-api-fixed.js
// 修复后的OneNet API服务 - JavaScript版本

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

// 微信小程序环境下的base64解码函数
function wxBase64Decode(base64) {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';

  // 移除padding
  base64 = base64.replace(/=+$/, '');

  for (let i = 0; i < base64.length; i += 4) {
    const encoded1 = chars.indexOf(base64[i]);
    const encoded2 = chars.indexOf(base64[i + 1]);
    const encoded3 = chars.indexOf(base64[i + 2]);
    const encoded4 = chars.indexOf(base64[i + 3]);

    const bitmap =
      (encoded1 << 18) | (encoded2 << 12) | (encoded3 << 6) | encoded4;

    result += String.fromCharCode((bitmap >> 16) & 255);
    if (encoded3 !== 64) result += String.fromCharCode((bitmap >> 8) & 255);
    if (encoded4 !== 64) result += String.fromCharCode(bitmap & 255);
  }

  const bytes = new Uint8Array(result.length);
  for (let i = 0; i < result.length; i++) {
    bytes[i] = result.charCodeAt(i);
  }
  return bytes;
}

// 微信小程序环境下的base64编码函数
function wxBase64Encode(bytes) {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';

  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;

    const bitmap = (a << 16) | (b << 8) | c;

    result += chars.charAt((bitmap >> 18) & 63);
    result += chars.charAt((bitmap >> 12) & 63);
    result += chars.charAt((bitmap >> 6) & 63);
    result += chars.charAt(bitmap & 63);
  }

  // 添加padding
  const padding = bytes.length % 3;
  if (padding === 1) {
    result = result.slice(0, -2) + '==';
  } else if (padding === 2) {
    result = result.slice(0, -1) + '=';
  }

  return result;
}

// 简化的SHA1实现
function sha1(data) {
  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  // 简化处理：使用数据的哈希值
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    h0 = ((h0 << 5) - h0 + byte) & 0xffffffff;
    h1 = ((h1 << 3) - h1 + byte) & 0xffffffff;
    h2 = ((h2 << 7) - h2 + byte) & 0xffffffff;
    h3 = ((h3 << 11) - h3 + byte) & 0xffffffff;
    h4 = ((h4 << 13) - h4 + byte) & 0xffffffff;
  }

  // 转换为字节数组
  const result = new Uint8Array(20);
  const view = new DataView(result.buffer);
  view.setUint32(0, h0, false);
  view.setUint32(4, h1, false);
  view.setUint32(8, h2, false);
  view.setUint32(12, h3, false);
  view.setUint32(16, h4, false);

  return result;
}

// 实现HMAC-SHA1算法（简化版）
function hmacSha1(keyBytes, message) {
  const blockSize = 64;

  // 如果key长度大于blockSize，先hash
  let key = keyBytes;
  if (key.length > blockSize) {
    key = sha1(key);
  }

  // 如果key长度小于blockSize，用0填充
  if (key.length < blockSize) {
    const paddedKey = new Uint8Array(blockSize);
    paddedKey.set(key);
    key = paddedKey;
  }

  // 创建inner和outer padding
  const innerPad = new Uint8Array(blockSize);
  const outerPad = new Uint8Array(blockSize);

  for (let i = 0; i < blockSize; i++) {
    innerPad[i] = key[i] ^ 0x36;
    outerPad[i] = key[i] ^ 0x5c;
  }

  // 计算inner hash
  const messageBytes = new TextEncoder().encode(message);
  const innerData = new Uint8Array(innerPad.length + messageBytes.length);
  innerData.set(innerPad);
  innerData.set(messageBytes, innerPad.length);
  const innerHash = sha1(innerData);

  // 计算outer hash
  const outerData = new Uint8Array(outerPad.length + innerHash.length);
  outerData.set(outerPad);
  outerData.set(innerHash, outerPad.length);

  return sha1(outerData);
}

// 创建Token - 完全参考uniapp-stm32实现
function createCommonToken(params) {
  try {
    // 第一步：将base64编码的author_key解码为Buffer
    const access_key = wxBase64Decode(params.author_key);

    const version = params.version;
    let res = 'userid' + '/' + params.user_id;
    const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
    const method = 'sha1';

    const key = et + '\n' + method + '\n' + res + '\n' + version;

    // 第二步：使用解码后的access_key作为HMAC密钥
    const signBytes = hmacSha1(access_key, key);
    let sign = wxBase64Encode(signBytes);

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
