# 快应用开发指南

这是一个基于 uni-app 的快应用项目，可以在 Kiro 中进行开发。

## 快速启动

### 方法一：使用批处理文件（推荐）

```bash
# 双击运行或在终端执行
start-quickapp.bat
```

### 方法二：使用 npm 命令

```bash
# 安装依赖
npm install

# 启动快应用开发
npm run dev:quickapp

# 启动 H5 开发（用于预览）
npm run dev:h5
```

### 方法三：使用 Node.js 脚本

```bash
npm start
```

## 开发流程

1. **在 Kiro 中编辑代码**

   - 主要页面在 `pages/` 目录下
   - 配置文件：`pages.json`、`manifest.json`
   - 入口文件：`main.js`、`App.vue`

2. **实时预览**

   - H5 预览：`npm run dev:h5` 然后访问 http://localhost:3000
   - 快应用调试：使用快应用调试器扫码

3. **构建发布**
   ```bash
   npm run build:quickapp
   ```

## 项目结构

```
├── pages/          # 页面文件
├── static/         # 静态资源
├── App.vue         # 应用入口组件
├── main.js         # 应用入口文件
├── pages.json      # 页面配置
├── manifest.json   # 应用配置
└── uni.scss        # 全局样式
```

## 调试方式

1. **H5 调试**：在浏览器中直接调试
2. **快应用调试**：使用快应用调试器
3. **真机调试**：通过快应用调试器扫码

## 注意事项

- 快应用有特定的 API 限制，部分功能需要适配
- 建议先在 H5 环境下开发和调试
- 发布前需要在快应用环境下充分测试
