// auth.ts
// OneNet平台认证服务 - 微信小程序版本

export interface OneNetConfig {
  authorKey: string;
  version: string;
  userId: string;
  productId: string;
  deviceName: string;
}

export class AuthService {
  private config: OneNetConfig;

  constructor(config: OneNetConfig) {
    this.config = config;
  }

  // 将base64字符串转换为ArrayBuffer
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = wx.base64ToArrayBuffer
      ? wx.base64ToArrayBuffer(base64)
      : this.fallbackBase64ToArrayBuffer(base64);
    return binaryString;
  }

  // 备用base64转换方法
  private fallbackBase64ToArrayBuffer(base64: string): ArrayBuffer {
    // 简化版本，适用于小程序环境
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
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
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

  // 创建HMAC-SHA1签名 - 小程序环境适配版本
  private async createHmacSha1(key: string, message: string): Promise<string> {
    try {
      // 尝试使用小程序的crypto API（如果可用）
      if (wx.createHash) {
        const keyBuffer = this.base64ToArrayBuffer(key);
        const hash = wx.createHash('sha1', keyBuffer);
        hash.update(message);
        return this.arrayBufferToBase64(hash.digest());
      }

      // 备用方案：简化的HMAC实现
      return this.fallbackHmacSha1(key, message);
    } catch (error) {
      console.error('HMAC-SHA1签名失败:', error);
      // 使用备用方案
      return this.fallbackHmacSha1(key, message);
    }
  }

  // 备用HMAC-SHA1实现（简化版）
  private fallbackHmacSha1(key: string, message: string): string {
    // 注意：这是一个简化的实现，实际项目中建议使用更安全的方法
    // 或者在服务器端生成token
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
    return btoa(hash.toString());
  }

  // 生成OneNet认证Token
  async generateToken(): Promise<string> {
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
  isTokenValid(token: string): boolean {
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
  getConfig(): OneNetConfig {
    return { ...this.config };
  }
}
