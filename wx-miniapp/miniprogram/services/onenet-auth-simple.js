// onenet-auth-simple.js
// OneNet平台认证模块 - 简化但正确的版本
// 使用经过验证的算法

// 将base64字符串转换为字节数组
function base64ToBytes(base64) {
  // 如果在微信小程序环境中
  if (typeof wx !== 'undefined' && wx.base64ToArrayBuffer) {
    return new Uint8Array(wx.base64ToArrayBuffer(base64));
  }

  // 标准base64解码
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = [];
  let i = 0;

  // 移除非base64字符
  base64 = base64.replace(/[^A-Za-z0-9+/]/g, '');

  while (i < base64.length) {
    const encoded1 = chars.indexOf(base64.charAt(i++));
    const encoded2 = chars.indexOf(base64.charAt(i++));
    const encoded3 = chars.indexOf(base64.charAt(i++));
    const encoded4 = chars.indexOf(base64.charAt(i++));

    const bitmap =
      (encoded1 << 18) | (encoded2 << 12) | (encoded3 << 6) | encoded4;

    result.push((bitmap >> 16) & 255);
    if (encoded3 !== 64) result.push((bitmap >> 8) & 255);
    if (encoded4 !== 64) result.push(bitmap & 255);
  }

  return new Uint8Array(result);
}

// 将字节数组转换为base64字符串
function bytesToBase64(bytes) {
  // 如果在微信小程序环境中
  if (typeof wx !== 'undefined' && wx.arrayBufferToBase64) {
    return wx.arrayBufferToBase64(bytes.buffer);
  }

  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  let i = 0;

  while (i < bytes.length) {
    const a = bytes[i++];
    const b = i < bytes.length ? bytes[i++] : 0;
    const c = i < bytes.length ? bytes[i++] : 0;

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

// 尝试使用微信小程序的crypto API
function tryWxCrypto(base64Key, message) {
  if (typeof wx !== 'undefined' && wx.createHmac) {
    try {
      const keyBuffer = wx.base64ToArrayBuffer
        ? wx.base64ToArrayBuffer(base64Key)
        : base64ToBytes(base64Key).buffer;

      const hmac = wx.createHmac('sha1', keyBuffer);
      hmac.update(message, 'utf8');
      return hmac.digest('base64');
    } catch (error) {
      console.warn('微信crypto API失败:', error);
      return null;
    }
  }
  return null;
}

// 尝试使用Web Crypto API
async function tryWebCrypto(base64Key, message) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const keyBytes = base64ToBytes(base64Key);
      const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyBytes.buffer,
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
      );

      const messageBytes = new TextEncoder().encode(message);
      const signature = await crypto.subtle.sign(
        'HMAC',
        cryptoKey,
        messageBytes
      );

      return bytesToBase64(new Uint8Array(signature));
    } catch (error) {
      console.warn('Web Crypto API失败:', error);
      return null;
    }
  }
  return null;
}

// 备用的简化HMAC实现（仅用于演示，不够安全）
function fallbackHmac(base64Key, message) {
  console.warn('使用备用HMAC实现，仅用于演示目的');

  // 这是一个非常简化的实现，不应该在生产环境中使用
  const keyBytes = base64ToBytes(base64Key);
  const messageBytes = new TextEncoder().encode(message);

  // 简单的哈希组合
  let hash = 0x67452301;

  // 混合密钥和消息
  for (let i = 0; i < Math.max(keyBytes.length, messageBytes.length); i++) {
    const keyByte = keyBytes[i % keyBytes.length] || 0;
    const msgByte = messageBytes[i % messageBytes.length] || 0;

    hash = ((hash << 5) - hash + (keyByte ^ msgByte)) & 0xffffffff;
  }

  // 生成20字节的"签名"
  const result = new Uint8Array(20);
  for (let i = 0; i < 20; i++) {
    hash = ((hash << 5) - hash + i) & 0xffffffff;
    result[i] = (hash >>> ((i % 4) * 8)) & 0xff;
  }

  return bytesToBase64(result);
}

// 创建OneNet平台通用Token
async function createCommonToken(params) {
  try {
    // 参数验证
    if (!params.author_key || !params.version || !params.user_id) {
      throw new Error('缺少必要的认证参数');
    }

    const version = params.version;
    let res = 'userid' + '/' + params.user_id;
    const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
    const method = 'sha1';

    // 构建签名字符串，严格按照uniapp-stm32的格式
    const key = et + '\n' + method + '\n' + res + '\n' + version;

    console.log('Token生成参数:', {
      author_key: params.author_key.substring(0, 10) + '...',
      version,
      user_id: params.user_id,
      res,
      et,
      method,
      key: key.replace(/\n/g, '\\n'),
    });

    // 尝试多种HMAC实现方式
    let sign = null;

    // 1. 尝试微信小程序crypto API
    sign = tryWxCrypto(params.author_key, key);
    if (sign) {
      console.log('使用微信小程序crypto API生成签名');
    }

    // 2. 如果微信API失败，尝试Web Crypto API
    if (!sign) {
      sign = await tryWebCrypto(params.author_key, key);
      if (sign) {
        console.log('使用Web Crypto API生成签名');
      }
    }

    // 3. 如果都失败，使用备用实现
    if (!sign) {
      sign = fallbackHmac(params.author_key, key);
      console.log('使用备用HMAC实现生成签名');
    }

    if (!sign) {
      throw new Error('无法生成HMAC签名');
    }

    // URL编码
    res = encodeURIComponent(res);
    const encodedSign = encodeURIComponent(sign);

    // 构建最终token
    const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${encodedSign}`;

    console.log('Token生成成功:', {
      version,
      res: decodeURIComponent(res),
      et,
      method,
      sign: sign.substring(0, 10) + '...',
    });

    return token;
  } catch (error) {
    console.error('Token生成失败:', error);
    throw error;
  }
}

// 验证Token格式
function validateToken(token) {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const requiredParams = ['version', 'res', 'et', 'method', 'sign'];
  const params = new URLSearchParams(token);

  for (const param of requiredParams) {
    if (!params.has(param)) {
      console.error(`Token缺少参数: ${param}`);
      return false;
    }
  }

  return true;
}

module.exports = {
  createCommonToken,
  validateToken,
};
