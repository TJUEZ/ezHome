// OneNet平台Token生成模块 - 浏览器版本
// 适配自原uniapp项目的key.js

// 将base64字符串转换为ArrayBuffer
function base64ToArrayBuffer(base64) {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
}

// 将ArrayBuffer转换为base64字符串
function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// 使用Web Crypto API创建HMAC-SHA1签名
async function createHmacSha1(key, message) {
    const encoder = new TextEncoder();
    const keyBuffer = base64ToArrayBuffer(key);
    const messageBuffer = encoder.encode(message);
    
    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyBuffer,
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
    );
    
    const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageBuffer);
    return arrayBufferToBase64(signature);
}

// 创建OneNet平台通用Token
async function createCommonToken(params) {
    const version = params.version;
    let res = 'userid' + '/' + params.user_id;
    const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
    const method = 'sha1';
    
    const key = et + "\n" + method + "\n" + res + "\n" + version;
    
    let sign = await createHmacSha1(params.author_key, key);
    
    res = encodeURIComponent(res);
    sign = encodeURIComponent(sign);
    const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;
    
    return token;
}

// 导出函数
window.OneNetAuth = {
    createCommonToken
};