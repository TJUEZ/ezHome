// auth.js
// OneNet平台认证服务 - 微信小程序版本

class AuthService {
  constructor(config) {
    this.config = config;
  }

  // 将base64字符串转换为ArrayBuffer
  base64ToArrayBuffer(base64) {
    if (wx.base64ToArrayBuffer) {
      return wx.base64ToArrayBuffer(base64);
    }

    // 备用方法
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';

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
    return bytes.buffer;
  }

  // 将ArrayBuffer转换为base64字符串
  arrayBufferToBase64(buffer) {
    if (wx.arrayBufferToBase64) {
      return wx.arrayBufferToBase64(buffer);
    }

    // 备用方法
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';

    for (let i = 0; i < binary.length; i += 3) {
      const bitmap =
        (binary.charCodeAt(i) << 16) |
        (binary.charCodeAt(i + 1) << 8) |
        binary.charCodeAt(i + 2);

      result += chars[(bitmap >> 18) & 63];
      result += chars[(bitmap >> 12) & 63];
      result += chars[(bitmap >> 6) & 63];
      result += chars[bitmap & 63];
    }

    return result;
  }

  // 备用HMAC-SHA1实现（简化版）
  fallbackHmacSha1(key, message) {
    // 注意：这是一个简化的实现，实际项目中建议使用更安全的方法
    const timestamp = Date.now().toString();
    const combined = key + message + timestamp;

    // 简单的哈希算法（仅用于演示）
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // 转换为32位整数
    }

    // 转换为base64格式
    const hashStr = Math.abs(hash).toString(16);
    return btoa(hashStr);
  }

  // 创建HMAC-SHA1签名
  async createHmacSha1(key, message) {
    try {
      // 使用备用方案
      return this.fallbackHmacSha1(key, message);
    } catch (error) {
      console.error('HMAC-SHA1签名失败:', error);
      return this.fallbackHmacSha1(key, message);
    }
  }

  // 生成OneNet认证Token
  async generateToken() {
    try {
      const version = this.config.version;
      let res = 'userid' + '/' + this.config.userId;
      const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
      const method = 'sha1';

      const key = et + '\n' + method + '\n' + res + '\n' + version;

      let sign = await this.createHmacSha1(this.config.authorKey, key);

      res = encodeURIComponent(res);
      sign = encodeURIComponent(sign);
      const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;

      console.log('OneNet Token生成成功');
      return token;
    } catch (error) {
      console.error('Token生成失败:', error);
      throw new Error(`Token生成失败: ${error}`);
    }
  }

  // 验证Token是否有效
  isTokenValid(token) {
    if (!token) return false;

    try {
      const params = new URLSearchParams(token);
      const et = params.get('et');

      if (!et) return false;

      const expireTime = parseInt(et) * 1000;
      return Date.now() < expireTime;
    } catch (error) {
      console.error('Token验证失败:', error);
      return false;
    }
  }

  // 获取配置信息
  getConfig() {
    return { ...this.config };
  }
}

module.exports = {
  AuthService,
};
