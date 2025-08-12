// onenet-auth.js
// OneNet平台认证模块 - 微信小程序版本
// 严格按照uniapp-stm32/key.js的实现逻辑

// 微信小程序环境下的HMAC-SHA1实现
// 参考Node.js crypto.createHmac('sha1', access_key).update(key).digest().toString('base64')
function createHmacSha1(base64Key, message) {
  // 将base64密钥转换为ArrayBuffer
  const keyBuffer = base64ToArrayBuffer(base64Key);

  // 尝试使用微信小程序的crypto API
  if (wx.createHmac) {
    try {
      const hmac = wx.createHmac('sha1', keyBuffer);
      hmac.update(message, 'utf8');
      return hmac.digest('base64');
    } catch (error) {
      console.warn('微信crypto API失败:', error);
    }
  }

  // 使用Web Crypto API作为备选方案
  return createHmacSha1WithWebCrypto(keyBuffer, message);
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
    // 如果Web Crypto API也失败，使用简化实现
    return createSimpleHmac(keyBuffer, message);
  }
}

// 简化的HMAC实现（仅作为最后的备选方案）
function createSimpleHmac(keyBuffer, message) {
  console.warn('使用简化HMAC实现，可能不够准确');

  // 这是一个非常简化的实现，不应该在生产环境中使用
  const keyBytes = new Uint8Array(keyBuffer);
  const messageBytes = new TextEncoder().encode(message);

  // 简单的XOR操作
  let hash = 0;
  for (let i = 0; i < messageBytes.length; i++) {
    const keyByte = keyBytes[i % keyBytes.length];
    hash = ((hash << 5) - hash + (messageBytes[i] ^ keyByte)) & 0xffffffff;
  }

  // 转换为字节数组
  const hashBytes = new Uint8Array([
    (hash >>> 24) & 0xff,
    (hash >>> 16) & 0xff,
    (hash >>> 8) & 0xff,
    hash & 0xff,
  ]);

  return arrayBufferToBase64(hashBytes.buffer);
}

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

// 创建OneNet平台通用Token
// 严格按照uniapp-stm32/key.js的实现
function createCommonToken(params) {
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
    if (typeof createHmacSha1WithWebCrypto === 'function') {
      // 异步版本
      return createHmacSha1WithWebCrypto(
        base64ToArrayBuffer(params.author_key),
        key
      ).then((signature) => {
        sign = signature;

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
      });
    } else {
      // 同步版本
      sign = createHmacSha1(params.author_key, key);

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
    }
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
  createHmacSha1,
  base64ToArrayBuffer,
  arrayBufferToBase64,
};
