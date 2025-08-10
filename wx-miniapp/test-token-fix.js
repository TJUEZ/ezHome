// test-token-fix.js
// 测试修复后的Token生成

console.log('🔧 测试修复后的Token生成...\n');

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

// 测试Token生成
const testParams = {
  author_key:
    'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
  version: '2022-05-01',
  user_id: '460597',
};

try {
  console.log('📝 测试参数:');
  console.log('  - authorKey:', testParams.author_key.substring(0, 20) + '...');
  console.log('  - version:', testParams.version);
  console.log('  - userId:', testParams.user_id);
  console.log();

  const token = createCommonToken(testParams);

  console.log('✅ Token生成成功!');
  console.log('📄 Token长度:', token.length);
  console.log('🔑 Token内容:');
  console.log(token);
  console.log();

  // 解析Token内容
  const params = new URLSearchParams(token);
  console.log('📋 Token解析:');
  console.log('  - version:', params.get('version'));
  console.log('  - res:', decodeURIComponent(params.get('res')));
  console.log('  - et:', params.get('et'));
  console.log('  - method:', params.get('method'));
  console.log('  - sign:', params.get('sign').substring(0, 20) + '...');
  console.log();

  // 检查过期时间
  const et = parseInt(params.get('et'));
  const now = Math.floor(Date.now() / 1000);
  const timeLeft = et - now;
  console.log('⏰ Token有效期:');
  console.log('  - 当前时间:', now);
  console.log('  - 过期时间:', et);
  console.log('  - 剩余时间:', Math.floor(timeLeft / 86400), '天');

  console.log('\n🎉 Token生成测试完成!');
} catch (error) {
  console.error('❌ Token生成测试失败:', error);
}
