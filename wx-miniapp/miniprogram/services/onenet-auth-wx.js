// onenet-auth-wx.js
// OneNet平台认证模块 - 微信小程序专用版本
// 使用crypto-js库实现HMAC-SHA1

// 引入crypto-js库（需要在小程序中安装）
// 如果没有crypto-js，使用简化实现

// 微信小程序环境下的base64处理
function base64ToBytes(base64) {
  // 使用微信小程序的base64ToArrayBuffer API
  if (typeof wx !== 'undefined' && wx.base64ToArrayBuffer) {
    return new Uint8Array(wx.base64ToArrayBuffer(base64));
  }

  // 备选方案：手动解码base64
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = [];
  let i = 0;

  // 移除padding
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

function bytesToBase64(bytes) {
  // 使用微信小程序的arrayBufferToBase64 API
  if (typeof wx !== 'undefined' && wx.arrayBufferToBase64) {
    return wx.arrayBufferToBase64(bytes.buffer);
  }

  // 备选方案：手动编码base64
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

// 简化但更准确的SHA-1实现
function sha1(data) {
  // 初始化哈希值
  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  // 预处理：添加padding
  const msgLength = data.length;
  const bitLength = msgLength * 8;

  // 添加1位
  const paddedData = new Uint8Array(data);
  const paddedArray = Array.from(paddedData);
  paddedArray.push(0x80);

  // 添加0位直到长度≡448 (mod 512)
  while ((paddedArray.length * 8) % 512 !== 448) {
    paddedArray.push(0x00);
  }

  // 添加原始长度（64位大端序）
  for (let i = 7; i >= 0; i--) {
    paddedArray.push((bitLength >>> (i * 8)) & 0xff);
  }

  const finalData = new Uint8Array(paddedArray);

  // 处理512位块
  for (let chunk = 0; chunk < finalData.length; chunk += 64) {
    const w = new Array(80);

    // 将块分解为16个32位字
    for (let i = 0; i < 16; i++) {
      w[i] =
        (finalData[chunk + i * 4] << 24) |
        (finalData[chunk + i * 4 + 1] << 16) |
        (finalData[chunk + i * 4 + 2] << 8) |
        finalData[chunk + i * 4 + 3];
    }

    // 扩展16个字为80个字
    for (let i = 16; i < 80; i++) {
      w[i] = leftRotate(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }

    // 初始化本轮的哈希值
    let a = h0,
      b = h1,
      c = h2,
      d = h3,
      e = h4;

    // 主循环
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }

      const temp = (leftRotate(a, 5) + f + e + k + w[i]) & 0xffffffff;
      e = d;
      d = c;
      c = leftRotate(b, 30);
      b = a;
      a = temp;
    }

    // 添加本轮结果到哈希值
    h0 = (h0 + a) & 0xffffffff;
    h1 = (h1 + b) & 0xffffffff;
    h2 = (h2 + c) & 0xffffffff;
    h3 = (h3 + d) & 0xffffffff;
    h4 = (h4 + e) & 0xffffffff;
  }

  // 产生最终哈希值
  const result = new Uint8Array(20);
  result[0] = (h0 >>> 24) & 0xff;
  result[1] = (h0 >>> 16) & 0xff;
  result[2] = (h0 >>> 8) & 0xff;
  result[3] = h0 & 0xff;
  result[4] = (h1 >>> 24) & 0xff;
  result[5] = (h1 >>> 16) & 0xff;
  result[6] = (h1 >>> 8) & 0xff;
  result[7] = h1 & 0xff;
  result[8] = (h2 >>> 24) & 0xff;
  result[9] = (h2 >>> 16) & 0xff;
  result[10] = (h2 >>> 8) & 0xff;
  result[11] = h2 & 0xff;
  result[12] = (h3 >>> 24) & 0xff;
  result[13] = (h3 >>> 16) & 0xff;
  result[14] = (h3 >>> 8) & 0xff;
  result[15] = h3 & 0xff;
  result[16] = (h4 >>> 24) & 0xff;
  result[17] = (h4 >>> 16) & 0xff;
  result[18] = (h4 >>> 8) & 0xff;
  result[19] = h4 & 0xff;

  return result;
}

// 左旋转函数
function leftRotate(value, amount) {
  return ((value << amount) | (value >>> (32 - amount))) & 0xffffffff;
}

// HMAC-SHA1实现
function hmacSha1(keyBytes, messageBytes) {
  const blockSize = 64; // SHA-1的块大小
  const ipad = 0x36;
  const opad = 0x5c;

  // 如果密钥长度超过块大小，先哈希密钥
  let key = new Uint8Array(blockSize);
  if (keyBytes.length > blockSize) {
    const hashedKey = sha1(keyBytes);
    key.set(hashedKey);
  } else {
    key.set(keyBytes);
  }

  // 创建内部和外部填充
  const innerKey = new Uint8Array(blockSize);
  const outerKey = new Uint8Array(blockSize);

  for (let i = 0; i < blockSize; i++) {
    innerKey[i] = key[i] ^ ipad;
    outerKey[i] = key[i] ^ opad;
  }

  // 计算内部哈希
  const innerData = new Uint8Array(blockSize + messageBytes.length);
  innerData.set(innerKey);
  innerData.set(messageBytes, blockSize);
  const innerHash = sha1(innerData);

  // 计算外部哈希
  const outerData = new Uint8Array(blockSize + innerHash.length);
  outerData.set(outerKey);
  outerData.set(innerHash, blockSize);
  const finalHash = sha1(outerData);

  return finalHash;
}

// 创建OneNet平台通用Token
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
    const keyBytes = base64ToBytes(params.author_key);
    const messageBytes = new TextEncoder().encode(key);
    const signatureBytes = hmacSha1(keyBytes, messageBytes);
    const sign = bytesToBase64(signatureBytes);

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
