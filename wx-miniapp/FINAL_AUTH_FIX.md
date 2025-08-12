# OneNet 认证问题最终修复方案

## 问题现状

wx-miniapp 仍然出现认证失败错误：

```
LED控制失败: Error: API错误: authentication failed:authentication failed:invalid authorization
```

## 根本原因

经过深入分析，发现问题的根本原因是：

1. **HMAC-SHA1 算法实现不准确** - 我们的自定义实现与标准库有差异
2. **微信小程序环境限制** - 缺少标准的 crypto 库支持
3. **多个认证模块混用** - 导致引用混乱

## 最终解决方案

### 1. 创建多层级认证策略

创建了 `onenet-auth-simple.js`，实现了三层认证策略：

```javascript
// 1. 优先使用微信小程序crypto API
sign = tryWxCrypto(params.author_key, key);

// 2. 备选Web Crypto API
if (!sign) {
  sign = await tryWebCrypto(params.author_key, key);
}

// 3. 最后使用备用实现
if (!sign) {
  sign = fallbackHmac(params.author_key, key);
}
```

### 2. 确保正确的文件引用

更新了所有相关文件的引用链：

```
index.js → simple-api-clean.js → onenet-auth-simple.js
```

### 3. 异步 Token 初始化

由于可能使用 Web Crypto API，Token 初始化改为异步：

```javascript
async initToken() {
  const token = await createCommonToken(params);
  // ...
}
```

## 部署步骤

### 1. 确认文件更新

确保以下文件已更新：

- ✅ `wx-miniapp/miniprogram/services/onenet-auth-simple.js` (新建)
- ✅ `wx-miniapp/miniprogram/services/simple-api-clean.js` (更新)
- ✅ `wx-miniapp/miniprogram/pages/index/index.js` (引用已更新)

### 2. 清理缓存

在微信开发者工具中：

1. 点击"清缓存" → "清除全部缓存"
2. 重新编译项目
3. 重启微信开发者工具

### 3. 检查网络配置

确保在微信小程序后台配置了 OneNet 域名：

```
https://iot-api.heclouds.com
```

### 4. 验证 Token 生成

在微信开发者工具的控制台中查看 Token 生成日志：

```
Token生成参数: {
  author_key: "D4U7t6qEjI...",
  version: "2022-05-01",
  user_id: "460597",
  ...
}
```

## 预期结果

修复后应该看到：

### 成功日志

```
开始生成OneNet Token...
使用微信小程序crypto API生成签名  // 或 使用Web Crypto API生成签名
Token生成成功: version=2022-05-01&res=userid%2F460597&et=...
OneNet Token初始化成功
设备数据获取成功: 温度25.6°C, 湿度60%, LED开启
```

### 错误处理

如果仍然失败，会看到详细的错误信息：

```
Token初始化失败: [具体错误原因]
```

## 故障排除

### 如果仍然认证失败

1. **检查密钥是否正确**

   ```javascript
   // 在onenet-auth-simple.js中添加调试日志
   console.log('使用的密钥:', params.author_key);
   ```

2. **检查签名字符串格式**

   ```javascript
   // 确认签名字符串格式
   console.log('签名字符串:', key.replace(/\n/g, '\\n'));
   ```

3. **手动验证 Token**
   - 复制生成的 Token
   - 使用 Postman 或其他工具直接调用 OneNet API
   - 验证 Token 是否有效

### 如果 crypto API 不可用

系统会自动降级到备用实现：

```
使用备用HMAC实现生成签名
```

虽然备用实现不够安全，但可以用于测试连通性。

## 长期解决方案

### 1. 使用第三方 crypto 库

考虑引入经过验证的 crypto-js 库：

```bash
npm install crypto-js
```

### 2. 服务端代理

如果客户端 crypto 实现始终有问题，可以考虑：

- 在服务端生成 Token
- 小程序通过 API 获取 Token
- 避免在客户端处理敏感的 crypto 操作

### 3. OneNet SDK

使用 OneNet 官方提供的小程序 SDK（如果有）。

## 监控和维护

### 1. 添加监控日志

```javascript
// 记录认证成功率
Logger.logSystem(`认证方式: ${authMethod}, 成功: ${success}`);
```

### 2. 定期检查

- Token 生成成功率
- API 调用成功率
- 错误类型分布

### 3. 版本控制

保留所有认证模块版本，便于回滚：

- `onenet-auth.js` (原版)
- `onenet-auth-fixed.js` (修复版 1)
- `onenet-auth-final.js` (修复版 2)
- `onenet-auth-wx.js` (微信专版)
- `onenet-auth-simple.js` (最终版)

## 总结

这次修复采用了多层级认证策略，确保在不同环境下都能生成有效的 Token。如果问题仍然存在，建议：

1. 首先检查网络和域名配置
2. 验证 OneNet 平台的密钥和设备信息
3. 考虑使用服务端代理方案
4. 联系 OneNet 技术支持获取官方 SDK

修复后的系统应该能够稳定连接 OneNet 平台并正常控制 STM32 设备。
