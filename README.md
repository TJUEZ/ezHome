# MiHA 智能家居跨端控制系统

基于多模态交互的智能家居跨端控制系统，支持手势、语音、动作等多种交互方式，实现智能设备的无缝控制和健康监测功能。

## 🌟 项目特色

- **多模态交互**: 支持手势识别、语音控制、动作检测
- **跨端控制**: 通过蓝牙/Wi-Fi/MQTT协议控制模拟硬件设备
- **健康提醒**: 基于传感器数据的智能健康监测
- **现代化UI**: 采用React + Tauri构建的美观界面
- **实时响应**: 低延迟的设备控制和状态反馈

## 🚀 功能特性

### 1. 多模态输入控制
- **手势识别**: 打响指、点头、摇头、挥手等手势控制
- **语音控制**: 中文语音指令识别和设备控制
- **摄像头集成**: 实时视频流处理和手势检测

### 2. 智能设备管理
- **设备状态监控**: 实时显示所有设备的开关状态和数值
- **一键控制**: 支持灯光、音响、传感器等设备控制
- **状态同步**: 前后端实时状态同步

### 3. 健康监测提醒
- **久坐提醒**: 自动检测久坐时间并提醒用户活动
- **洗手提醒**: 基于时间的健康习惯提醒
- **数据统计**: 步数、心率等健康数据记录

### 4. 硬件模拟通信
- **STM32模拟**: 模拟与STM32微控制器的通信
- **ESP32支持**: 支持WiFi协议的ESP32设备控制
- **蓝牙连接**: 模拟蓝牙设备通信协议

## 🛠️ 技术架构

### 前端技术栈
- **React 18**: 现代化的用户界面框架
- **TypeScript**: 类型安全的JavaScript超集
- **Vite**: 快速的前端构建工具
- **CSS3**: 现代化的样式设计和动画效果

### 后端技术栈
- **Rust**: 高性能、内存安全的系统编程语言
- **Tauri**: 轻量级的桌面应用框架
- **Serde**: JSON序列化和反序列化
- **Tokio**: 异步运行时支持

### 核心功能模块
```
├── 设备控制模块 (Device Control)
├── 手势识别模块 (Gesture Recognition)
├── 语音处理模块 (Voice Processing)
├── 健康监测模块 (Health Monitoring)
├── 硬件通信模块 (Hardware Communication)
└── 状态管理模块 (State Management)
```

## 📊 性能指标

- **手势识别准确率**: ≥90%
- **语音指令响应时间**: ≤500ms
- **设备控制延迟**: ≤100ms
- **界面渲染帧率**: 60fps

## 🎮 使用指南

### 语音控制命令
- "打开灯" / "开灯" - 开启客厅灯
- "关闭灯" / "关灯" - 关闭客厅灯
- "播放音乐" / "音乐" - 控制音响系统

### 手势控制
- **打响指** 👆 - 切换主灯开关
- **点头** ✅ - 确认当前操作
- **摇头** ❌ - 取消当前操作
- **挥手** 👋 - 激活系统

### 健康提醒
- **久坐提醒**: 超过设定时间自动提醒
- **洗手提醒**: 定时健康习惯提醒
- **数据统计**: 查看健康数据趋势

## 项目结构

```
miha/
├── miha_control_system/      # Tauri Rust 后端
│   ├── src/
│   │   └── main.rs           # 主要 Rust 应用逻辑
│   ├── icons/                # 应用图标
│   ├── Cargo.toml
│   ├── build.rs
│   └── tauri.conf.json
├── ui/                       # React 前端
│   ├── public/
│   │   ├── vite.svg
│   │   └── tauri.svg
│   ├── src/
│   │   ├── assets/
│   │   │   └── react.svg
│   │   ├── App.css
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── README.md                 # 本文件
└── 参考架构图.png
```

## 先决条件

- **Node.js 和 npm/yarn:** 用于管理前端依赖和运行脚本。 [安装 Node.js](https://nodejs.org/)
- **Rust:** 用于 Tauri 后端。 [安装 Rust](https://www.rust-lang.org/tools/install)
- **WebView2:** (仅限 Windows) Tauri 依赖 WebView2。通常预装在现代 Windows 系统中，如果未安装，请从 [Microsoft 安装](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)。
- **构建工具:**
    - **Windows:** Microsoft C++ 构建工具。通过 Visual Studio Installer 安装 (选择 “使用 C++ 的桌面开发”)。
    - **macOS:** Xcode 命令行工具。运行 `xcode-select --install`。
    - **Linux:** `gcc`, `librsvg2-dev`, `libgtk-3-dev`, `libwebkit2gtk-4.0-dev`, `libappindicator3-dev`, `patchelf`。(包名可能因发行版而异)。

## 📦 代码部署

### GitLab 仓库部署

本项目已配置 `.gitignore` 文件以避免推送大文件（如依赖包），确保符合 GitLab 50MB 文件大小限制。

**推送到 GitLab 仓库：**
```bash
# 初始化 Git 仓库（如果尚未初始化）
git init

# 添加远程仓库
git remote add origin https://gitlab.eduxiji.net/T202510056996244/project2721707-303809.git

# 添加所有文件（.gitignore 会自动排除大文件）
git add .

# 提交更改
git commit -m "Initial commit: MiHA智能家居控制系统"

# 推送到远程仓库
git push -u origin main
```

**注意事项：**
- 项目已配置 `.gitignore` 排除以下大文件：
  - `node_modules/` - 前端依赖包
  - `target/` - Rust 编译输出
  - `dist/` 和 `build/` - 构建输出
  - 其他临时文件和缓存

## 🚀 开发环境搭建

### 从 GitLab 克隆项目

1.  **克隆仓库：**
    ```bash
    git clone https://gitlab.eduxiji.net/T202510056996244/project2721707-303809.git
    cd project2721707-303809
    ```

2.  **安装前端依赖：**
    ```bash
    cd ui
    npm install # 或 yarn install
    cd ..
    ```

3.  **在开发模式下运行应用程序：**
    ```bash
    cd miha_control_system
    cargo tauri dev
    ```
    这将启动用于 UI 的 Vite 开发服务器和 Tauri 应用程序。

### 本地开发

如果您已有项目文件：

1.  **导航到 UI 目录并安装依赖：**
    ```bash
    cd ui
    npm install # 或 yarn install
    cd ..
    ```
2.  **在开发模式下运行应用程序：**
    ```bash
    cd miha_control_system
    cargo tauri dev
    ```

## 构建生产版本

1.  **构建应用程序：**
    ```bash
    cd miha_control_system
    cargo tauri build
    ```
    可执行文件将位于 `miha_control_system/src-tauri/target/release/` (或 `miha_control_system/src-tauri/target/release/bundle/` 对于安装程序/捆绑包)。

## 生成 Android APK

为 Android 构建需要额外的设置：

1.  **安装 Android Studio:** [下载 Android Studio](https://developer.android.com/studio)
2.  **安装 Android SDK 和 NDK:** 使用 Android Studio 中的 SDK 管理器安装所需的 SDK Platform 和 NDK (Side by side)。
3.  **配置环境变量:** 设置 `ANDROID_HOME` 和 `NDK_HOME` 环境变量。
4.  **为 Android 安装 Rust targets:**
    ```bash
    rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
    ```
5.  **更新 `tauri.conf.json`:**
    您可能需要调整 `tauri.conf.json` 中的 `tauri.bundle.android` 部分 (此部分默认不存在，如果使用自定义设置专门针对 Android，则需要添加)。
6.  **为 Android 构建：**
    ```bash
    cd miha_control_system
    cargo tauri android build
    ```
    APK 文件将位于 `miha_control_system/src-tauri/gen/android/app/build/outputs/apk/release/`。

    *注意：Android 构建可能很复杂。有关详细说明和故障排除，请参阅 [Tauri 官方移动端指南](https://tauri.app/v1/guides/getting-started/setup/mobile-development)。*
