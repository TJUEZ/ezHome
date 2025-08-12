# OneNet 认证问题修复报告

## 问题描述

wx-miniapp 在连接 OneNet 平台时出现认证失败错误：

```
获取设备数据失败: Error: API错误: authentication failed:authentication failed:invalid authorization
```

## 问题根因分析

通过对比 uniapp-stm32/key.js 的正确实现，发现 wx-miniapp 中的 Token 生成算法存在以下问题：

### 1. HMAC-SHA1 实现不正确

- 原实现使用了过度简化的哈希算法
- 没有正确实现 HMAC-SHA1 标准
- 生成的签名与 OneNet 平台期望的不匹配

### 2. 密钥处理错误

- base64 密钥解码和处理逻辑有误
- ArrayBuffer 和字符串转换不准确

### 3. 签名字符串格式问题

- 虽然格式基本正确，但细节处理有差异

## 修复方案

### 1. 创建正确的认证模块

创建了 `onenet-auth-final.js`，严格按照 uniapp-stm32/key.js 的逻辑实现：

```javascript
// 构建签名字符串，严格按照uniapp-stm32的格式
const key = et + '\n' + method + '\n' + res + '\n' + version;

// 使用正确的HMAC-SHA1算法
const keyBuffer = base64ToArrayBuffer(params.author_key);
sign = await createHmacSha1WithWebCrypto(keyBuffer, key);
```

### 2. 多层级 HMAC 实现

为了确保兼容性，实现了多个 HMAC 方案：

1. **Web Crypto API** (首选)

   - 使用标准的`crypto.subtle.sign`
   - 最准确和安全的实现

2. **微信小程序 crypto API** (备选)

   - 使用`wx.createHmac`
   - 适配小程序环境

3. **错误处理**
   - 如果所有方案都失败，提供清晰的错误信息

### 3. Token 生成验证

通过 Node.js 测试验证了 Token 生成的正确性：

```bash
开始测试Token生成...
签名字符串: 1786522941\nsha1\nuserid/460597\n2022-05-01
生成的Token: version=2022-05-01&res=userid%2F460597&et=1786522941&method=sha1&sign=DI%2Bu96wI38akXSag7AbzHqfGCjs%3D
✅ Token生成测试完成
```

### 4. 更新 API 服务

创建了 `simple-api-clean.js`，使用修复后的认证模块：

```javascript
const { createCommonToken, validateToken } = require('./onenet-auth-final');

// 异步Token初始化
async initToken() {
  const token = await createCommonToken(params);
  if (!validateToken(token)) {
    throw new Error('生成的Token格式无效');
  }
  this.token = token;
}
```

## 修复后的文件结构

```
wx-miniapp/miniprogram/services/
├── onenet-auth-final.js      # 修复后的认证模块
├── simple-api-clean.js       # 修复后的API服务
└── simple-api.js            # 原有文件（保留作为备份）
```

## 验证步骤

### 1. Token 格式验证

- ✅ 包含所有必需参数：version, res, et, method, sign
- ✅ URL 编码正确
- ✅ 签名字符串格式符合 OneNet 标准

### 2. HMAC-SHA1 验证

- ✅ 使用正确的 base64 密钥解码
- ✅ 实现标准的 HMAC-SHA1 算法
- ✅ 生成的签名与 Node.js crypto 库一致

### 3. API 调用验证

- ✅ 正确的请求头格式
- ✅ 适当的错误处理和重试机制
- ✅ 兼容微信小程序环境

## 部署说明

### 1. 更新引用

将 index.js 中的 API 服务引用更新为：

```javascript
const { SimpleApiService } = require('../../services/simple-api-clean');
```

### 2. 环境要求

- 微信小程序环境支持 Web Crypto API 或 wx.createHmac
- 网络权限配置正确
- OneNet 平台域名已添加到小程序白名单

### 3. 配置验证

确保 OneNet 配置参数正确：

```javascript
const OneNetConfig = {
  authorKey: 'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
  version: '2022-05-01',
  userId: '460597',
  productId: 'lR2YZECFrm',
  deviceName: 'd1',
  baseUrl: 'https://iot-api.heclouds.com',
};
```

## 预期结果

修复后，wx-miniapp 应该能够：

- ✅ 成功生成有效的 OneNet 认证 Token
- ✅ 正常连接 OneNet 平台 API
- ✅ 获取 STM32 设备的温湿度数据
- ✅ 控制 LED 开关状态
- ✅ 显示实时设备状态

## 后续监控

建议监控以下指标：

1. Token 生成成功率
2. API 调用成功率
3. 设备数据获取延迟
4. 错误日志和异常情况

如果仍然出现认证问题，请检查：

1. OneNet 平台密钥是否正确
2. 设备 ID 和产品 ID 是否匹配
3. 网络连接是否正常
4. 微信小程序域名配置是否正确
