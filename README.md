# 智能家居系统

一个完整的智能家居控制系统，包含STM32模拟器、云平台和手环应用。

## 快速启动

### 一键启动所有服务
```powershell
.\scripts\start-all-services.ps1
```

**注意：** 手环应用默认使用 Redmi Watch (redmi_watch) 设备启动

### 分别启动

**STM32模拟器**
```bash
cd stm32TOappliance_simulator
npm install
npm run dev
```
访问: http://localhost:5173

**云平台**
```bash
cd cloud-platform
pip install -r requirements.txt
python app.py
```
访问: http://localhost:5001

**手环应用**
根据目标设备选择对应命令：
```bash
cd wearable-app
npm install
# Redmi Watch
npm run preview:vela
# Xiaomi Band
npm run preview:band
# Xiaomi Band Pro
npm run preview:band-pro
# Xiaomi Sound Mini
npm run preview:sound
```

## 注意事项

- 确保已安装 Node.js (推荐 v20+) 和 Python (推荐 v3.8+)
- STM32模拟器现在有独立的配置文件，可以正常预览
- 手环应用需要选择设备来启动模拟器
- 所有服务启动后可通过对应端口访问

## 环境要求

- Node.js 16+ 和 npm
- Python 3.8+
- Vela JS SDK

## 快速安装

```bash
git clone https://github.com/yourusername/smart-home-realtime-sync.git
cd smart-home-realtime-sync
npm run install:all
cd cloud-platform && pip install -r requirements.txt && cd ..
```

## 启动应用程序

### 🚀 一键启动所有服务

使用我们提供的启动脚本，可以同时启动所有三个模块：

```bash
npm run start:all
```

**脚本功能：**
- ✅ 自动检查Node.js和Python环境
- ✅ 自动安装缺失的依赖包
- ✅ 同时启动STM32模拟器、云平台和可穿戴应用
- ✅ 实时显示启动状态和访问地址
- ✅ 支持一键停止所有服务

**使用说明：**
1. 运行命令后会自动打开PowerShell窗口
2. 脚本会依次启动三个服务
3. 启动完成后显示访问地址
4. 按任意键可停止所有服务

**访问地址：**
- STM32模拟器：http://localhost:5173/ (或其他可用端口)
- 云平台：http://localhost:5001/
- 可穿戴应用：Vela JS模拟器环境

或者直接运行PowerShell脚本：

```powershell
.\scripts\start-all-services.ps1
```

### 📱 单独启动各个模块

#### 1. STM32模拟器
```bash
npm run start:stm32
```
- **访问地址**：http://localhost:5173/ （如果端口被占用会自动使用其他端口）
- **状态验证**：✅ 已验证可正常启动
- **功能**：提供STM32硬件模拟界面，支持MQTT通信

#### 2. 云平台
```bash
npm run start:cloud
```
- **访问地址**：http://localhost:5001/
- **状态验证**：✅ 已验证可正常启动
- **功能**：MQTT通信中介，设备连接状态监控
- **注意**：首次启动时MQTT连接可能失败，这是正常现象

#### 3. 可穿戴应用
```bash
cd wearable-app
npm run preview:vela
```
- **运行环境**：Vela JS模拟器
- **状态验证**：✅ 已验证可正常启动
- **功能**：手环应用模拟，支持设备选择（redmi_watch/xiaomi_band等）
- **操作**：启动后使用方向键选择设备，按Enter确认
- **注意**：必须在wearable-app目录下运行preview:vela命令

### 📋 详细启动说明

#### STM32模拟器

**方法一：从模块目录启动**
```bash
cd stm32TOappliance_simulator
npm install  # 首次运行需要安装依赖
npm run dev
```

**方法二：从根目录启动**
```bash
npm run start:stm32
```

✅ **启动成功后访问**: http://localhost:5173/

**功能特点**：
- React + Vite + TypeScript 技术栈
- 智能家居设备模拟界面
- 支持MQTT通信
- 实时设备状态监控

#### 2. 云平台

**方法一：从模块目录启动**
```bash
cd cloud-platform
pip install -r requirements.txt  # 首次运行需要安装依赖
python app.py
```

**方法二：使用start.py启动**
```bash
cd cloud-platform
python start.py
```

**方法三：从根目录启动**
```bash
npm run start:cloud
```

✅ **启动成功后访问**: http://localhost:5001/

**重构后的云平台特点**：
- 专注于MQTT通信中介功能
- 简化的文件结构，提高维护性
- 稳定的Flask Web服务
- 实时显示设备连接状态和通信日志
- WebSocket实时通信支持

#### 3. 可穿戴应用

**正确启动方式（必须在wearable-app目录下）：**
```bash
cd wearable-app
npm install  # 首次运行需要安装依赖
npm run preview:vela
```

**注意**：手环应用只能通过在wearable-app目录下运行"npm run preview:vela"来启动，其他方式无效。

✅ **启动成功后**: 应用将在Vela JS环境中运行

**功能特点**：
- Vela JS框架开发
- 支持小米手环等可穿戴设备
- 与云平台HTTP API通信
- 实时数据同步

## 🔧 开发工具

### 项目清理

清理不必要的文件并优化项目结构：

```bash
npm run clean
```

### 生产环境构建

```bash
npm run build
```

### 代码检查

```bash
npm run check  # TypeScript类型检查
npm run lint   # ESLint代码规范检查
```

## 🏗️ 通信架构

系统使用MQTT进行设备通信，WebSocket进行实时更新：

```
STM32模拟器 ←→ 云平台 ←→ 可穿戴应用
    ↓           ↓         ↓
   MQTT      WebSocket   HTTP API
```

- **STM32模拟器 → 云平台**: MQTT协议
- **云平台 → 可穿戴应用**: HTTP API
- **可穿戴应用 → 云平台**: HTTP API
- **云平台 → STM32模拟器**: MQTT协议
- **实时更新**: WebSocket

## 🛠️ 故障排除

### STM32模拟器启动问题

如果STM32模拟器无法启动，请按以下步骤检查：

1. **确保依赖已安装**：
   ```bash
   cd stm32TOappliance_simulator
   npm install
   ```

2. **检查Node.js版本**：
   - 需要Node.js 16+版本
   - 运行 `node --version` 检查版本

3. **清理缓存**（如果遇到缓存问题）：
   ```bash
   cd stm32TOappliance_simulator
   rm -rf node_modules package-lock.json
   npm install
   ```

4. **启动开发服务器**：
   ```bash
   npm run dev
   ```

### 云平台启动问题

如果云平台无法启动，请按以下步骤检查：

1. **确保Python环境可用**：
   ```bash
   python --version
   ```
   需要Python 3.8+版本

2. **安装Python依赖**：
   ```bash
   cd cloud-platform
   pip install -r requirements.txt
   ```

3. **检查依赖版本冲突**：
   如果遇到版本冲突，可以尝试：
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt --force-reinstall
   ```

4. **启动Flask应用**：
   ```bash
   python app.py
   ```

5. **常见错误解决**：
   - **端口5001被占用**：修改 `config/development.json` 中的端口配置
   - **配置文件找不到**：确保在cloud-platform目录下运行
   - **模块导入错误**：检查Python路径和依赖安装

### 可穿戴应用启动问题

1. **确保Vela JS SDK已安装**：
   ```bash
   cd wearable-app
   npm install
   ```

2. **检查设备配置**：
   - 默认使用红米手表设备配置
   - 可以通过 `npm run preview:band` 切换到小米手环

3. **启动预览服务**：
   ```bash
   npm run preview:vela
   ```

### 其他常见问题

- **端口冲突**：如果5173端口被占用，Vite会自动选择其他可用端口
- **TypeScript错误**：运行 `npm run check` 检查类型错误
- **ESLint错误**：运行 `npm run lint` 检查代码规范
- **权限问题**：在Windows上可能需要以管理员身份运行PowerShell脚本

## 📋 服务状态检查

启动所有服务后，可以通过以下地址检查服务状态：

| 服务 | 地址 | 状态检查 |
|------|------|----------|
| STM32模拟器 | http://localhost:5173/ | 查看React应用界面 |
| 云平台 | http://localhost:5001/ | 查看设备管理界面 |
| 可穿戴应用 | Vela JS环境 | 检查控制台输出 |

## 📄 许可证

[MIT License](LICENSE)

---

**开发团队**: 智能家居实时同步系统  
**版本**: 1.0.0  
**最后更新**: 2025年1月
