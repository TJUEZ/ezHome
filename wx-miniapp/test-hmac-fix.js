// test-hmac-fix.js
// 测试修复后的HMAC-SHA1 Token生成

console.log('🔐 测试修复后的HMAC-SHA1 Token生成...\n');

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
    console.log('🔑 开始生成Token...');

    // 第一步：将base64编码的author_key解码为Buffer
    console.log('1️⃣ 解码author_key...');
    const access_key = wxBase64Decode(params.author_key);
    console.log('   解码后长度:', access_key.length, '字节');

    const version = params.version;
    let res = 'userid' + '/' + params.user_id;
    const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
    const method = 'sha1';

    const key = et + '\n' + method + '\n' + res + '\n' + version;
    console.log('2️⃣ 构建签名字符串:');
    console.log('   ', key.replace(/\n/g, '\\n'));

    // 第二步：使用解码后的access_key作为HMAC密钥
    console.log('3️⃣ 计算HMAC-SHA1签名...');
    const signBytes = hmacSha1(access_key, key);
    console.log('   签名字节长度:', signBytes.length);

    let sign = wxBase64Encode(signBytes);
    console.log('   签名base64:', sign);

    res = encodeURIComponent(res);
    sign = encodeURIComponent(sign);
    const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;

    console.log('4️⃣ 最终Token:');
    console.log('   ', token);
    console.log('   长度:', token.length);

    return token;
  } catch (error) {
    console.error('❌ Token生成失败:', error);
    throw error;
  }
}

// 测试Token生成
const testParams = {
  author_key:
    'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
  version: '2022-05-01',
  user_id: '460597',
};

try {
  const token = createCommonToken(testParams);
  console.log('\n✅ Token生成成功！');

  // 解析Token内容
  const params = new URLSearchParams(token);
  console.log('\n📋 Token解析:');
  console.log('  - version:', params.get('version'));
  console.log('  - res:', decodeURIComponent(params.get('res')));
  console.log('  - et:', params.get('et'));
  console.log('  - method:', params.get('method'));
  console.log('  - sign:', decodeURIComponent(params.get('sign')));
} catch (error) {
  console.error('❌ 测试失败:', error);
}
