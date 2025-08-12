# JSON 文件分析与清理建议

## 📋 项目中的 JSON 文件分析

### ✅ **有用的 JSON 文件（保留）**

#### 1. **项目核心配置文件**

- `package.json` - 项目依赖和脚本配置 ✅
- `tsconfig.json` - TypeScript 编译配置 ✅
- `wx-miniapp/package.json` - 小程序项目依赖 ✅
- `wx-miniapp/tsconfig.json` - 小程序 TypeScript 配置 ✅

#### 2. **微信小程序必需配置**

- `wx-miniapp/miniprogram/app.json` - 小程序全局配置 ✅
- `wx-miniapp/miniprogram/pages/index/index.json` - 首页配置 ✅
- `wx-miniapp/miniprogram/pages/settings/settings.json` - 设置页配置 ✅
- `wx-miniapp/miniprogram/components/gesture-camera/gesture-camera.json` - 组件配置 ✅

#### 3. **开发工具配置**

- `.prettierrc.json` - 代码格式化配置 ✅

### ❌ **无用的 JSON 文件（建议删除）**

#### 1. **未使用的页面配置**

- `wx-miniapp/miniprogram/pages/cases/cases.json` - cases 页面未实际使用 ❌
- `wx-miniapp/miniprogram/pages/contact/contact.json` - contact 页面未实际使用 ❌
- `wx-miniapp/miniprogram/pages/logs/logs.json` - logs 页面可能未使用 ❌

#### 2. **多余的配置文件**

- `wx-miniapp/i18n/base.json` - 国际化配置，项目未使用多语言 ❌
- `wx-miniapp/miniprogram/app.miniapp.json` - 小程序适配配置，可能不需要 ❌
- `wx-miniapp/project.miniapp.json` - 多端适配配置，当前只用微信小程序 ❌

#### 3. **开发环境配置**

- `nodemon.json` - Node.js 开发配置，项目中没有对应的 API 服务器 ❌
- `vercel.json` - Vercel 部署配置，如果不用 Vercel 部署可删除 ❌

#### 4. **根目录的小程序配置**

- `project.config.json` - 根目录的小程序配置，应该在 wx-miniapp 目录中 ❌
- `project.private.config.json` - 私有配置，已在 .gitignore 中忽略 ❌

### ⚠️ **需要确认的文件**

#### 1. **部署相关**

- `vercel.json` - 如果使用 Vercel 部署则保留，否则删除

#### 2. **开发工具**

- `nodemon.json` - 如果有后端 API 开发则保留，否则删除

## 🗑️ 建议删除的文件列表

```bash
# 未使用的页面配置
wx-miniapp/miniprogram/pages/cases/cases.json
wx-miniapp/miniprogram/pages/contact/contact.json
wx-miniapp/miniprogram/pages/logs/logs.json

# 多余的多端配置
wx-miniapp/i18n/base.json
wx-miniapp/miniprogram/app.miniapp.json
wx-miniapp/project.miniapp.json

# 根目录多余配置
project.config.json
project.private.config.json
nodemon.json
vercel.json
```

## 📊 清理后的效果

### 删除前：

- 总计 15+ 个 JSON 文件
- 包含大量未使用的配置

### 删除后：

- 保留 8 个核心 JSON 文件
- 项目结构更清晰
- 减少维护负担

## 🔧 清理步骤

### 1. 确认页面使用情况

检查 `app.json` 中的 pages 配置，确认哪些页面实际被使用。

### 2. 删除未使用的页面

如果 cases、contact、logs 页面未在 `app.json` 中注册或未实际使用，可以删除整个页面目录。

### 3. 清理多端配置

如果项目只针对微信小程序，可以删除多端适配相关的配置文件。

### 4. 清理根目录配置

将小程序相关配置移到 wx-miniapp 目录中，删除根目录的重复配置。

## ⚡ 自动清理脚本

```bash
# 删除未使用的页面配置
rm wx-miniapp/miniprogram/pages/cases/cases.json
rm wx-miniapp/miniprogram/pages/contact/contact.json
rm wx-miniapp/miniprogram/pages/logs/logs.json

# 删除多余的多端配置
rm wx-miniapp/i18n/base.json
rm wx-miniapp/miniprogram/app.miniapp.json
rm wx-miniapp/project.miniapp.json

# 删除根目录多余配置
rm project.config.json
rm project.private.config.json
rm nodemon.json
rm vercel.json
```

## 📝 注意事项

1. **备份重要配置**：删除前确保重要配置已备份
2. **测试功能**：删除后测试小程序功能是否正常
3. **团队沟通**：确保团队成员了解配置变更
4. **文档更新**：更新相关文档说明

---

_建议在删除前先提交当前代码，以便需要时可以恢复。_
