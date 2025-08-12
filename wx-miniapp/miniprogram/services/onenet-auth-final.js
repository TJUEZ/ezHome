// onenet-auth-final.js
// OneNet平台认证模块 - 最终版本
// 基于测试验证的正确Token生成逻辑

// base64字符串转ArrayBuffer
function base64ToArrayBuffer(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// ArrayBuffer转base64字符串
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// 使用Web Crypto API实现HMAC-SHA1
async function createHmacSha1WithWebCrypto(keyBuffer, message) {
  try {
    // 导入密钥
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    // 编码消息
    const messageBuffer = new TextEncoder().encode(message);

    // 计算HMAC
    const signature = await crypto.subtle.sign(
      'HMAC',
      cryptoKey,
      messageBuffer
    );

    // 转换为base64
    return arrayBufferToBase64(signature);
  } catch (error) {
    console.error('Web Crypto API HMAC失败:', error);
    throw error;
  }
}

// 微信小程序环境下的HMAC-SHA1实现
// 如果Web Crypto API不可用，使用微信小程序的crypto API
function createWxHmac(base64Key, message) {
  try {
    // 尝试使用微信小程序的crypto API
    if (wx && wx.createHmac) {
      const keyBuffer = wx.base64ToArrayBuffer
        ? wx.base64ToArrayBuffer(base64Key)
        : base64ToArrayBuffer(base64Key);

      const hmac = wx.createHmac('sha1', keyBuffer);
      hmac.update(message, 'utf8');
      return hmac.digest('base64');
    }
  } catch (error) {
    console.warn('微信crypto API失败:', error);
  }

  // 如果微信API不可用，抛出错误
  throw new Error(
    'HMAC-SHA1实现不可用，需要Web Crypto API或微信小程序crypto API支持'
  );
}

// 创建OneNet平台通用Token
// 严格按照uniapp-stm32/key.js和测试验证的逻辑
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

    // 生成HMAC-SHA1签名
    let sign;

    try {
      // 首先尝试使用Web Crypto API
      if (typeof crypto !== 'undefined' && crypto.subtle) {
        const keyBuffer = base64ToArrayBuffer(params.author_key);
        sign = await createHmacSha1WithWebCrypto(keyBuffer, key);
      } else {
        // 如果Web Crypto API不可用，尝试微信小程序API
        sign = createWxHmac(params.author_key, key);
      }
    } catch (error) {
      console.error('HMAC生成失败:', error);
      throw new Error('无法生成HMAC签名，请检查运行环境是否支持crypto API');
    }

    // URL编码
    res = encodeURIComponent(res);
    sign = encodeURIComponent(sign);

    // 构建最终token
    const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;

    console.log('Token生成成功:', {
      version,
      res: decodeURIComponent(res),
      et,
      method,
      sign: decodeURIComponent(sign).substring(0, 10) + '...',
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
  base64ToArrayBuffer,
  arrayBufferToBase64,
};
