# 手环应用界面设计 - 双重控制模式

## 界面布局设计

### 主控制界面 (`src/home/index.ux`)

```javascript
<template>
  <div class="smart-home-page">
    <!-- 顶部状态栏 -->
    <div class="header">
      <text class="title">智能家居</text>
      <div class="control-mode-switch">
        <div class="mode-indicator {{ currentMode === 'voice' ? 'active' : '' }}"
             onclick="switchToVoiceMode">🎤</div>
        <div class="mode-indicator {{ currentMode === 'manual' ? 'active' : '' }}"
             onclick="switchToManualMode">👆</div>
      </div>
    </div>

    <!-- 语音控制模式 -->
    <div class="voice-control-section" if="{{ currentMode === 'voice' }}">
      <div class="voice-button {{ isListening ? 'listening' : '' }}"
           onclick="toggleVoiceInput">
        <text class="voice-icon">🎤</text>
        <text class="voice-text">{{ voiceButtonText }}</text>
      </div>

      <!-- 预设指令快捷按钮 -->
      <div class="preset-commands">
        <div class="command-btn" onclick="sendPresetCommand('打开所有灯')">
          <text>💡 开灯</text>
        </div>
        <div class="command-btn" onclick="sendPresetCommand('关闭所有灯')">
          <text>🌙 关灯</text>
        </div>
        <div class="command-btn" onclick="sendPresetCommand('打开空调')">
          <text>❄️ 开空调</text>
        </div>
        <div class="command-btn" onclick="sendPresetCommand('关闭空调')">
          <text>🔥 关空调</text>
        </div>
      </div>
    </div>

    <!-- 手动控制模式 -->
    <div class="manual-control-section" if="{{ currentMode === 'manual' }}">
      <!-- 设备控制卡片 -->
      <div class="device-cards">
        <!-- 灯光控制卡片 -->
        <div class="device-card light-card">
          <div class="device-header">
            <text class="device-icon">💡</text>
            <text class="device-name">客厅灯</text>
            <div class="device-switch {{ devices.light.status === 'on' ? 'on' : 'off' }}"
                 onclick="toggleDevice('light')">
              <div class="switch-handle"></div>
            </div>
          </div>

          <!-- 亮度控制滑块 -->
          <div class="brightness-control" if="{{ devices.light.status === 'on' }}">
            <text class="control-label">亮度: {{ devices.light.brightness }}%</text>
            <div class="slider-container">
              <div class="slider-track">
                <div class="slider-fill" style="width: {{ devices.light.brightness }}%"></div>
                <div class="slider-thumb"
                     style="left: {{ devices.light.brightness }}%"
                     ontouchstart="startBrightnessSlide"
                     ontouchmove="updateBrightness"
                     ontouchend="endBrightnessSlide"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 空调控制卡片 -->
        <div class="device-card ac-card">
          <div class="device-header">
            <text class="device-icon">❄️</text>
            <text class="device-name">客厅空调</text>
            <div class="device-switch {{ devices.ac.status === 'on' ? 'on' : 'off' }}"
                 onclick="toggleDevice('ac')">
              <div class="switch-handle"></div>
            </div>
          </div>

          <!-- 温度控制 -->
          <div class="temperature-control" if="{{ devices.ac.status === 'on' }}">
            <div class="temp-display">
              <text class="temp-value">{{ devices.ac.temperature }}°C</text>
              <text class="temp-mode">{{ getModeText(devices.ac.mode) }}</text>
            </div>
            <div class="temp-buttons">
              <div class="temp-btn" onclick="adjustTemperature('ac', -1)">-</div>
              <div class="temp-btn" onclick="adjustTemperature('ac', 1)">+</div>
            </div>
            <div class="mode-buttons">
              <div class="mode-btn {{ devices.ac.mode === 'cool' ? 'active' : '' }}"
                   onclick="setACMode('cool')">制冷</div>
              <div class="mode-btn {{ devices.ac.mode === 'heat' ? 'active' : '' }}"
                   onclick="setACMode('heat')">制热</div>
              <div class="mode-btn {{ devices.ac.mode === 'auto' ? 'active' : '' }}"
                   onclick="setACMode('auto')">自动</div>
            </div>
          </div>
        </div>

        <!-- 窗帘控制卡片 -->
        <div class="device-card curtain-card">
          <div class="device-header">
            <text class="device-icon">🪟</text>
            <text class="device-name">客厅窗帘</text>
            <div class="device-switch {{ devices.curtain.status === 'open' ? 'on' : 'off' }}"
                 onclick="toggleDevice('curtain')">
              <div class="switch-handle"></div>
            </div>
          </div>

          <!-- 位置控制 -->
          <div class="position-control">
            <text class="control-label">位置: {{ devices.curtain.position }}%</text>
            <div class="position-buttons">
              <div class="pos-btn" onclick="setCurtainPosition(0)">关闭</div>
              <div class="pos-btn" onclick="setCurtainPosition(50)">半开</div>
              <div class="pos-btn" onclick="setCurtainPosition(100)">全开</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部状态栏 -->
    <div class="status-bar">
      <div class="connection-status {{ connectionStatus }}">
        <text class="status-text">{{ getConnectionText() }}</text>
      </div>
      <div class="last-action" if="{{ lastAction }}">
        <text class="action-text">{{ lastAction }}</text>
      </div>
    </div>
  </div>
</template>
```

## 控制逻辑实现

### 双重控制模式管理器 (`src/common/dual-control-manager.js`)

```javascript
/**
 * 双重控制模式管理器
 * 统一管理语音控制和手动控制两种模式
 */
class DualControlManager {
  constructor() {
    this.currentMode = "manual"; // 'voice' | 'manual'
    this.devices = new Map();
    this.mqttClient = null;
    this.voiceController = null;
    this.actionHistory = [];
    this.callbacks = new Map();
  }

  async initialize() {
    // 初始化MQTT客户端
    await this.initializeMQTT();
    // 初始化语音控制器
    await this.initializeVoiceController();
    // 加载设备状态
    await this.loadDeviceStates();
  }

  // 模式切换
  switchMode(mode) {
    this.currentMode = mode;
    this.notifyModeChange(mode);

    if (mode === "voice") {
      this.startVoiceListening();
    } else {
      this.stopVoiceListening();
    }
  }

  // 手动设备控制
  async controlDevice(deviceType, action, parameters = {}) {
    try {
      const command = {
        deviceType,
        action,
        parameters,
        source: "manual",
        timestamp: Date.now(),
      };

      // 发送MQTT控制消息
      const success = await this.sendMQTTCommand(command);

      if (success) {
        this.addActionHistory(`手动${action}${deviceType}`, "manual");
        this.notifyControlSuccess(command);
      } else {
        this.notifyControlError(`${deviceType}控制失败`);
      }

      return success;
    } catch (error) {
      console.error("Device control error:", error);
      this.notifyControlError(error.message);
      return false;
    }
  }

  // 语音控制处理
  async handleVoiceCommand(command) {
    try {
      // 通过HTTP API发送到MCP服务器
      const response = await this.sendToMCPServer(command);

      if (response.success) {
        this.addActionHistory(`语音: ${command}`, "voice");
        this.notifyControlSuccess(response);
      } else {
        this.notifyControlError(`语音指令执行失败: ${response.error}`);
      }

      return response.success;
    } catch (error) {
      console.error("Voice command error:", error);
      this.notifyControlError(error.message);
      return false;
    }
  }

  // 发送MQTT命令
  async sendMQTTCommand(command) {
    const { deviceType, action, parameters } = command;

    // 构建MQTT主题和消息
    const topic = `smart_home/living_room/${deviceType}/control`;
    const message = JSON.stringify({
      action,
      parameters,
      timestamp: Date.now(),
      source: "wearable_manual",
    });

    return await this.mqttClient.publish(topic, message);
  }

  // 发送到MCP服务器
  async sendToMCPServer(command) {
    const response = await this.httpRequest("POST", "/api/mcp/process", {
      command,
      source: "wearable_voice",
      timestamp: Date.now(),
    });

    return response;
  }

  // 设备状态更新处理
  updateDeviceState(deviceId, state) {
    const oldState = this.devices.get(deviceId);
    this.devices.set(deviceId, { ...oldState, ...state });

    // 通知界面更新
    this.notifyDeviceStateChange(deviceId, state);
  }

  // 操作历史管理
  addActionHistory(action, source) {
    this.actionHistory.unshift({
      action,
      source,
      timestamp: Date.now(),
    });

    // 限制历史记录数量
    if (this.actionHistory.length > 50) {
      this.actionHistory = this.actionHistory.slice(0, 25);
    }
  }

  // 事件通知
  notifyModeChange(mode) {
    const callbacks = this.callbacks.get("modeChange") || [];
    callbacks.forEach((callback) => callback(mode));
  }

  notifyControlSuccess(result) {
    const callbacks = this.callbacks.get("controlSuccess") || [];
    callbacks.forEach((callback) => callback(result));
  }

  notifyControlError(error) {
    const callbacks = this.callbacks.get("controlError") || [];
    callbacks.forEach((callback) => callback(error));
  }

  notifyDeviceStateChange(deviceId, state) {
    const callbacks = this.callbacks.get("deviceStateChange") || [];
    callbacks.forEach((callback) => callback(deviceId, state));
  }

  // 事件监听器管理
  on(event, callback) {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event).push(callback);
  }

  off(event, callback) {
    const callbacks = this.callbacks.get(event) || [];
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }
}

export default DualControlManager;
```

## 界面样式设计

### Vela JS 样式 (`src/common/smart-home.css`)

```css
/* 双重控制模式样式 */
.smart-home-page {
  flex-direction: column;
  background-color: #000000;
  width: 100%;
  height: 100%;
  padding: 8px;
}

.header {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
}

.control-mode-switch {
  flex-direction: row;
  background-color: #1a1a1a;
  border-radius: 16px;
  padding: 2px;
}

.mode-indicator {
  width: 32px;
  height: 32px;
  border-radius: 14px;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  opacity: 0.5;
}

.mode-indicator.active {
  background-color: #007aff;
  opacity: 1;
}

/* 语音控制样式 */
.voice-control-section {
  flex-direction: column;
  align-items: center;
  padding: 16px 0;
}

.voice-button {
  width: 120px;
  height: 120px;
  border-radius: 60px;
  background-color: #1a1a1a;
  border: 2px solid #333333;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.voice-button.listening {
  background-color: #007aff;
  border-color: #007aff;
  animation: pulse 1.5s infinite;
}

.preset-commands {
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
}

.command-btn {
  width: 70px;
  height: 40px;
  background-color: #1a1a1a;
  border-radius: 8px;
  align-items: center;
  justify-content: center;
  border: 1px solid #333333;
}

/* 手动控制样式 */
.manual-control-section {
  flex: 1;
  overflow: hidden;
}

.device-cards {
  flex-direction: column;
  gap: 12px;
}

.device-card {
  background-color: #1a1a1a;
  border-radius: 12px;
  padding: 12px;
  border: 1px solid #333333;
}

.device-header {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.device-icon {
  font-size: 20px;
  margin-right: 8px;
}

.device-name {
  font-size: 14px;
  color: #ffffff;
  font-weight: 500;
  flex: 1;
}

.device-switch {
  width: 44px;
  height: 24px;
  background-color: #333333;
  border-radius: 12px;
  position: relative;
}

.device-switch.on {
  background-color: #007aff;
}

.switch-handle {
  width: 20px;
  height: 20px;
  background-color: #ffffff;
  border-radius: 10px;
  position: absolute;
  top: 2px;
  left: 2px;
  transition: left 0.2s ease;
}

.device-switch.on .switch-handle {
  left: 22px;
}

/* 控制组件样式 */
.brightness-control,
.temperature-control,
.position-control {
  margin-top: 8px;
}

.control-label {
  font-size: 12px;
  color: #888888;
  margin-bottom: 6px;
}

.slider-container {
  width: 100%;
  height: 20px;
  position: relative;
}

.slider-track {
  width: 100%;
  height: 4px;
  background-color: #333333;
  border-radius: 2px;
  position: absolute;
  top: 8px;
}

.slider-fill {
  height: 100%;
  background-color: #007aff;
  border-radius: 2px;
}

.slider-thumb {
  width: 16px;
  height: 16px;
  background-color: #ffffff;
  border-radius: 8px;
  position: absolute;
  top: 2px;
  margin-left: -8px;
}

.temp-display {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.temp-value {
  font-size: 16px;
  color: #ffffff;
  font-weight: 600;
}

.temp-mode {
  font-size: 12px;
  color: #888888;
}

.temp-buttons,
.position-buttons,
.mode-buttons {
  flex-direction: row;
  gap: 8px;
  margin-top: 6px;
}

.temp-btn,
.pos-btn,
.mode-btn {
  flex: 1;
  height: 32px;
  background-color: #333333;
  border-radius: 6px;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 12px;
}

.mode-btn.active {
  background-color: #007aff;
}

/* 状态栏样式 */
.status-bar {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  padding-top: 8px;
  border-top: 1px solid #333333;
}

.connection-status {
  flex-direction: row;
  align-items: center;
}

.status-text {
  font-size: 10px;
  color: #888888;
}

.last-action {
  flex: 1;
  align-items: flex-end;
}

.action-text {
  font-size: 10px;
  color: #007aff;
}

/* 动画效果 */
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
```

## 总结

现在手环应用支持完整的双重控制模式：

### 🎤 自然语言控制

- 语音输入按钮
- 预设指令快捷按钮
- 通过 MCP 服务器处理自然语言

### 👆 直接点击控制

- 设备开关按钮
- 亮度/温度滑块和按钮
- 模式选择按钮
- 直接 MQTT 消息发送

### 🔄 统一管理

- 双重模式无缝切换
- 统一的操作历史记录
- 一致的状态反馈机制
- 实时设备状态同步

这样用户既可以说"打开客厅灯"，也可以直接点击灯光开关，两种方式都能达到相同的控制效果！
