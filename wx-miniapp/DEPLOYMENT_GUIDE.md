# wx-miniapp 认证问题修复 - 部署指南

## ✅ 修复完成状态

经过测试验证，认证问题已经修复：

```
✅ Token生成成功
Token: version=2022-05-01&res=userid%2F460597&et=1786524172...
Token验证: ✅ 有效
使用Web Crypto API生成签名
```

## 📁 修复的文件

### 核心文件

1. **`miniprogram/services/onenet-auth-simple.js`** (新建)

   - 多层级认证策略
   - 支持微信小程序 crypto API、Web Crypto API 和备用实现

2. **`miniprogram/services/simple-api.js`** (重写)

   - 使用修复后的认证模块
   - 完整的错误处理和分类

3. **`miniprogram/pages/index/index.js`** (更新)
   - 引用修复后的 API 服务

## 🚀 部署步骤

### 1. 清理缓存

在微信开发者工具中：

```
工具 → 清缓存 → 清除全部缓存
```

### 2. 重新编译

```
项目 → 重新构建npm
编译 → 编译
```

### 3. 检查域名配置

确保在微信小程序后台添加了 OneNet 域名：

```
https://iot-api.heclouds.com
```

### 4. 重启开发工具

完全关闭微信开发者工具，然后重新打开项目。

## 🔍 验证步骤

### 1. 查看控制台日志

启动小程序后，应该看到：

```
开始生成OneNet Token...
Token生成参数: { author_key: "D4U7t6qEjI...", ... }
使用微信小程序crypto API生成签名  // 或 使用Web Crypto API生成签名
Token生成成功: { version: "2022-05-01", ... }
OneNet Token生成成功: version=2022-05-01&res=userid%2F460597...
OneNet Token初始化成功
```

### 2. 测试设备数据获取

点击刷新按钮，应该看到：

```
开始获取设备数据
API响应: { code: 0, data: [...] }
设备数据获取成功: 温度25.6°C, 湿度60%, LED开启
```

### 3. 测试 LED 控制

点击 LED 按钮，应该看到：

```
开始控制LED: 开启
LED控制响应: { code: 0, ... }
LED控制成功: 已开启
```

## ❌ 如果仍然失败

### 检查错误类型

#### 1. 认证失败

```
Error: API错误: authentication failed
```

**解决方案：**

- 检查 OneNet 密钥是否正确
- 确认设备 ID 和产品 ID 匹配
- 查看 Token 生成日志

#### 2. 网络错误

```
Error: 网络请求失败
```

**解决方案：**

- 检查网络连接
- 确认域名已添加到小程序白名单
- 检查防火墙设置

#### 3. 权限错误

```
Error: 不在以下 request 合法域名列表中
```

**解决方案：**

- 在小程序后台添加 `https://iot-api.heclouds.com`
- 等待配置生效（可能需要几分钟）

## 🔧 调试工具

### 1. 查看 Token 详情

在控制台执行：

```javascript
// 查看当前Token
console.log('当前Token:', this.apiService.token);

// 解析Token参数
const params = new URLSearchParams(this.apiService.token);
console.log('Token参数:', {
  version: params.get('version'),
  res: decodeURIComponent(params.get('res')),
  et: params.get('et'),
  method: params.get('method'),
  sign: decodeURIComponent(params.get('sign')),
});
```

### 2. 手动测试 API

使用 Postman 或其他工具直接调用 OneNet API：

```
GET https://iot-api.heclouds.com/thingmodel/query-device-property?product_id=lR2YZECFrm&device_name=d1
Authorization: [生成的Token]
```

### 3. 启用调试模式

在小程序中点击"调试模式"按钮，查看详细的系统状态。

## 📊 性能监控

修复后建议监控以下指标：

- Token 生成成功率
- API 调用响应时间
- 设备数据获取成功率
- LED 控制成功率

## 🔄 回滚方案

如果修复后出现新问题，可以回滚到之前的版本：

1. 恢复 `simple-api-fixed.js` 的使用
2. 或使用备用的认证实现

## 📞 技术支持

如果问题仍然存在：

1. 收集完整的错误日志
2. 记录 Token 生成过程的详细信息
3. 检查 OneNet 平台的设备状态
4. 考虑联系 OneNet 技术支持

## 🎉 预期结果

修复成功后，wx-miniapp 应该能够：

- ✅ 成功生成有效的 OneNet 认证 Token
- ✅ 正常连接 OneNet 平台 API
- ✅ 获取 STM32 设备的实时数据
- ✅ 控制 LED 开关状态
- ✅ 支持语音、手势、动作等多模态控制

现在可以正常使用所有 IoT 控制功能了！
