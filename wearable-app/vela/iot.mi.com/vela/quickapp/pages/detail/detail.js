
        export default function(global, globalThis, window, $app_exports$, $app_evaluate$){
          var org_app_require = $app_require$;
        
          (function(global, globalThis, window, $app_exports$, $app_evaluate$){
            var setTimeout = global.setTimeout;
            var setInterval = global.setInterval;
            var clearTimeout = global.clearTimeout;
            var clearInterval = global.clearInterval;
            var $app_require$ = global.$app_require$ || org_app_require

            // 转换动态 style 的函数
            var $translateStyle$ = function (value) {
              if (typeof value === 'string') {
                return Object.fromEntries(value.split(';').filter(item => Boolean(item && item.trim())).map(
                  item => {
                    const matchs = item.match(/([^:]+):(.*)/)
                    if (matchs && matchs.length> 2) {
                      return [matchs[1].trim().replace(/-([a-z])/g, (_, match) => match.toUpperCase()), matchs[2].trim()]
                    }
                    return []
                  }))}
              return value
            }
        
            var createPageHandler = function() {
              return (() => { // webpackBootstrap
var __webpack_modules__ = ({
"./src/common/device-controller.js": 
/*!*****************************************!*\
  !*** ./src/common/device-controller.js ***!
  \*****************************************/
(function (__unused_webpack_module, exports, __webpack_require__) {
"use strict";


Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
var _mqttClient = _interopRequireDefault(__webpack_require__(/*! ./mqtt-client.js */ "./src/common/mqtt-client.js"));
function _interopRequireDefault(e) {
  return e && e.__esModule ? e : {
    default: e
  };
}
function ownKeys(e, r) {
  var t = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var o = Object.getOwnPropertySymbols(e);
    r && (o = o.filter(function (r) {
      return Object.getOwnPropertyDescriptor(e, r).enumerable;
    })), t.push.apply(t, o);
  }
  return t;
}
function _objectSpread(e) {
  for (var r = 1; r < arguments.length; r++) {
    var t = null != arguments[r] ? arguments[r] : {};
    r % 2 ? ownKeys(Object(t), !0).forEach(function (r) {
      _defineProperty(e, r, t[r]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) {
      Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
    });
  }
  return e;
}
function _defineProperty(e, r, t) {
  return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
    value: t,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[r] = t, e;
}
function _toPropertyKey(t) {
  var i = _toPrimitive(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
} /**
  * 设备控制核心模块
  * 提供基础的设备操作功能，支持MQTT通信
  */
class DeviceController {
  constructor() {
    // 设备状态管理
    this.devices = {
      light: {
        id: "light_001",
        name: "客厅灯",
        type: "light",
        status: "off",
        brightness: 50,
        roomId: "living_room"
      },
      airConditioner: {
        id: "ac_001",
        name: "客厅空调",
        type: "airConditioner",
        status: "off",
        temperature: 26,
        mode: "cool",
        roomId: "living_room"
      },
      curtain: {
        id: "curtain_001",
        name: "客厅窗帘",
        type: "curtain",
        status: "closed",
        position: 0,
        roomId: "living_room"
      }
    };

    // MQTT客户端
    this.mqttClient = new _mqttClient.default();
    this.mqttEnabled = false;

    // 模拟设备连接状态
    this.connectionStatus = "connected";

    // 初始化MQTT连接
    this.initializeMQTT();
  }

  /**
   * 初始化MQTT连接
   */
  async initializeMQTT() {
    try {
      console.log("Initializing MQTT connection...");

      // 设置MQTT回调
      this.mqttClient.setCallback("onConnect", () => {
        console.log("MQTT connected successfully");
        this.mqttEnabled = true;

        // 检查连接模式
        if (this.mqttClient.connectionMode === "local") {
          this.connectionStatus = "local_mode";
          console.log("Running in local mode");

          // 在本地模式下，同步本地设备状态
          this.syncWithLocalDevices();
        } else {
          this.connectionStatus = "mqtt_connected";
        }

        // 订阅所有设备状态更新
        this.mqttClient.subscribeAllDeviceStatus((topic, payload) => {
          this.handleDeviceStatusUpdate(topic, payload);
        });
      });
      this.mqttClient.setCallback("onDisconnect", () => {
        console.log("MQTT disconnected");
        this.mqttEnabled = false;
        this.connectionStatus = "mqtt_disconnected";
      });
      this.mqttClient.setCallback("onError", error => {
        console.error("MQTT error:", error);
        this.mqttEnabled = false;
        this.connectionStatus = "mqtt_error";
      });

      // 尝试连接
      const connected = await this.mqttClient.connect();
      if (connected) {
        console.log("MQTT connection established");
      } else {
        console.warn("MQTT connection failed, using local mode");
        this.connectionStatus = "local_only";
      }
    } catch (error) {
      console.error("Failed to initialize MQTT:", error);
      this.connectionStatus = "local_only";
    }
  }

  /**
   * 处理设备状态更新
   */
  handleDeviceStatusUpdate(topic, payload) {
    try {
      console.log("Received device status update:", topic, payload);

      // 解析主题获取设备信息
      const topicInfo = this.mqttClient.parseDeviceTopic(topic);
      if (!topicInfo || topicInfo.type !== "status") {
        return;
      }

      // 解析状态数据
      let statusData;
      try {
        statusData = JSON.parse(payload);
      } catch (e) {
        // 如果不是JSON，尝试解析简单格式
        statusData = this.parseSimpleStatus(payload);
      }

      // 更新本地设备状态
      this.updateLocalDeviceStatus(topicInfo.device_id, statusData);
    } catch (error) {
      console.error("Error handling device status update:", error);
    }
  }

  /**
   * 解析简单状态格式
   */
  parseSimpleStatus(payload) {
    if (payload === "ON" || payload === "OFF") {
      return {
        status: payload.toLowerCase()
      };
    } else if (payload.includes(":")) {
      const [status, value] = payload.split(":");
      return {
        status: status === "ON" ? "on" : "off",
        value: isNaN(value) ? value : parseFloat(value)
      };
    }
    return {
      raw: payload
    };
  }

  /**
   * 更新本地设备状态
   */
  updateLocalDeviceStatus(deviceId, statusData) {
    // 查找对应的本地设备
    let localDevice = null;
    let deviceKey = null;
    for (const [key, device] of Object.entries(this.devices)) {
      if (device.id === deviceId) {
        localDevice = device;
        deviceKey = key;
        break;
      }
    }
    if (!localDevice) {
      console.warn("Unknown device ID:", deviceId);
      return;
    }

    // 更新设备状态
    if (statusData.status) {
      localDevice.status = statusData.status;
    }
    if (statusData.value !== undefined) {
      // 根据设备类型更新相应属性
      switch (localDevice.type) {
        case "light":
          if (statusData.brightness !== undefined) {
            localDevice.brightness = statusData.brightness;
          } else if (statusData.value !== undefined) {
            localDevice.brightness = statusData.value;
          }
          break;
        case "airConditioner":
          if (statusData.temperature !== undefined) {
            localDevice.temperature = statusData.temperature;
          } else if (statusData.value !== undefined) {
            localDevice.temperature = statusData.value;
          }
          if (statusData.mode !== undefined) {
            localDevice.mode = statusData.mode;
          }
          break;
        case "curtain":
          if (statusData.position !== undefined) {
            localDevice.position = statusData.position;
          } else if (statusData.value !== undefined) {
            localDevice.position = statusData.value;
          }
          break;
      }
    }
    console.log(`Updated local device ${deviceKey}:`, localDevice);
  }

  /**
   * 灯光控制
   */
  controlLight(action, params = {}) {
    const device = this.devices.light;
    switch (action) {
      case "on":
        device.status = "on";
        console.log(`${device.name} 已开启`);
        this.sendMQTTCommand(device, "on");
        break;
      case "off":
        device.status = "off";
        console.log(`${device.name} 已关闭`);
        this.sendMQTTCommand(device, "off");
        break;
      case "setBrightness":
        if (params.brightness >= 0 && params.brightness <= 100) {
          device.brightness = params.brightness;
          console.log(`${device.name} 亮度设置为 ${params.brightness}%`);
          this.sendMQTTCommand(device, "setBrightness", params.brightness);
        }
        break;
    }
    return this.getDeviceStatus("light");
  }

  /**
   * 空调控制
   */
  controlAirConditioner(action, params = {}) {
    const device = this.devices.airConditioner;
    switch (action) {
      case "on":
        device.status = "on";
        console.log(`${device.name} 已开启`);
        this.sendMQTTCommand(device, "on");
        break;
      case "off":
        device.status = "off";
        console.log(`${device.name} 已关闭`);
        this.sendMQTTCommand(device, "off");
        break;
      case "setTemperature":
        if (params.temperature >= 16 && params.temperature <= 30) {
          device.temperature = params.temperature;
          console.log(`${device.name} 温度设置为 ${params.temperature}°C`);
          this.sendMQTTCommand(device, "setTemperature", params.temperature);
        }
        break;
      case "setMode":
        if (["cool", "heat", "auto", "fan"].includes(params.mode)) {
          device.mode = params.mode;
          console.log(`${device.name} 模式设置为 ${params.mode}`);
          this.sendMQTTCommand(device, "setMode", params.mode);
        }
        break;
    }
    return this.getDeviceStatus("airConditioner");
  }

  /**
   * 窗帘控制
   */
  controlCurtain(action, params = {}) {
    const device = this.devices.curtain;
    switch (action) {
      case "open":
        device.status = "open";
        device.position = 100;
        console.log(`${device.name} 已打开`);
        this.sendMQTTCommand(device, "open");
        break;
      case "close":
        device.status = "closed";
        device.position = 0;
        console.log(`${device.name} 已关闭`);
        this.sendMQTTCommand(device, "close");
        break;
      case "setPosition":
        if (params.position >= 0 && params.position <= 100) {
          device.position = params.position;
          device.status = params.position > 50 ? "open" : "closed";
          console.log(`${device.name} 位置设置为 ${params.position}%`);
          this.sendMQTTCommand(device, "setPosition", params.position);
        }
        break;
    }
    return this.getDeviceStatus("curtain");
  }

  /**
   * 通过MQTT发送设备控制命令
   */
  async sendMQTTCommand(device, action, value = null) {
    try {
      if (!this.mqttEnabled) {
        console.log("MQTT not enabled, command executed locally only");
        return false;
      }
      const roomId = device.roomId || "living_room";
      const deviceId = device.id;
      console.log(`Sending MQTT command: ${roomId}/${deviceId} -> ${action}${value ? ":" + value : ""}`);
      const success = await this.mqttClient.publishDeviceCommand(roomId, deviceId, action, value);
      if (success) {
        console.log("MQTT command sent successfully");
      } else {
        console.warn("Failed to send MQTT command");
      }
      return success;
    } catch (error) {
      console.error("Error sending MQTT command:", error);
      return false;
    }
  }

  /**
   * 获取设备状态
   */
  getDeviceStatus(deviceType) {
    return this.devices[deviceType] ? _objectSpread({}, this.devices[deviceType]) : null;
  }

  /**
   * 获取所有设备状态
   */
  getAllDevicesStatus() {
    return {
      connection: this.connectionStatus,
      devices: _objectSpread({}, this.devices)
    };
  }

  /**
   * 获取所有设备状态（简化版本，用于首页）
   */
  getAllDeviceStates() {
    return _objectSpread({}, this.devices);
  }

  /**
   * 切换灯光开关
   */
  toggleLight() {
    const device = this.devices.light;
    const newStatus = device.status === 'on' ? 'off' : 'on';
    return this.controlLight(newStatus);
  }

  /**
   * 切换空调开关
   */
  toggleAirConditioner() {
    const device = this.devices.airConditioner;
    const newStatus = device.status === 'on' ? 'off' : 'on';
    return this.controlAirConditioner(newStatus);
  }

  /**
   * 切换窗帘开关
   */
  toggleCurtain() {
    const device = this.devices.curtain;
    const newStatus = device.status === 'open' ? 'close' : 'open';
    return this.controlCurtain(newStatus);
  }

  /**
   * 执行语音命令
   */
  executeVoiceCommand(command) {
    console.log('Executing voice command:', command);
    const lowerCommand = command.toLowerCase();

    // 灯光控制命令
    if (lowerCommand.includes('灯') || lowerCommand.includes('light')) {
      if (lowerCommand.includes('开') || lowerCommand.includes('打开') || lowerCommand.includes('on')) {
        return this.controlLight('on');
      } else if (lowerCommand.includes('关') || lowerCommand.includes('关闭') || lowerCommand.includes('off')) {
        return this.controlLight('off');
      }
    }

    // 空调控制命令
    if (lowerCommand.includes('空调') || lowerCommand.includes('air')) {
      if (lowerCommand.includes('开') || lowerCommand.includes('打开') || lowerCommand.includes('on')) {
        return this.controlAirConditioner('on');
      } else if (lowerCommand.includes('关') || lowerCommand.includes('关闭') || lowerCommand.includes('off')) {
        return this.controlAirConditioner('off');
      }
    }

    // 窗帘控制命令
    if (lowerCommand.includes('窗帘') || lowerCommand.includes('curtain')) {
      if (lowerCommand.includes('开') || lowerCommand.includes('打开') || lowerCommand.includes('open')) {
        return this.controlCurtain('open');
      } else if (lowerCommand.includes('关') || lowerCommand.includes('关闭') || lowerCommand.includes('close')) {
        return this.controlCurtain('close');
      }
    }
    console.log('Unknown voice command:', command);
    return null;
  }

  /**
   * 执行手势命令
   */
  executeGestureCommand(gesture) {
    console.log('Executing gesture command:', gesture);
    switch (gesture) {
      case 'swipe_up':
        // 向上滑动 - 开灯
        return this.controlLight('on');
      case 'swipe_down':
        // 向下滑动 - 关灯
        return this.controlLight('off');
      case 'swipe_left':
        // 向左滑动 - 开空调
        return this.controlAirConditioner('on');
      case 'swipe_right':
        // 向右滑动 - 关空调
        return this.controlAirConditioner('off');
      case 'tap':
        // 点击 - 切换窗帘
        return this.toggleCurtain();
      case 'double_tap':
        // 双击 - 切换灯光
        return this.toggleLight();
      default:
        console.log('Unknown gesture:', gesture);
        return null;
    }
  }

  /**
   * 通用设备控制接口
   */
  controlDevice(deviceType, action, params = {}) {
    switch (deviceType) {
      case "light":
        return this.controlLight(action, params);
      case "airConditioner":
        return this.controlAirConditioner(action, params);
      case "curtain":
        return this.controlCurtain(action, params);
      default:
        console.error("未知设备类型:", deviceType);
        return null;
    }
  }

  /**
   * 与本地设备状态同步
   */
  syncWithLocalDevices() {
    try {
      console.log("Syncing with local devices...");

      // 获取MQTT客户端的本地设备状态
      const localDevices = this.mqttClient.getLocalDevices();
      if (!localDevices || Object.keys(localDevices).length === 0) {
        console.log("No local devices found in MQTT client");
        return;
      }

      // 同步设备状态
      for (const [deviceId, localDevice] of Object.entries(localDevices)) {
        // 根据设备ID映射到本地设备
        let targetDevice = null;
        let deviceKey = null;

        // 简单的设备ID映射
        if (deviceId.includes("light")) {
          targetDevice = this.devices.light;
          deviceKey = "light";
        } else if (deviceId.includes("ac")) {
          targetDevice = this.devices.airConditioner;
          deviceKey = "airConditioner";
        } else if (deviceId.includes("curtain")) {
          targetDevice = this.devices.curtain;
          deviceKey = "curtain";
        }
        if (targetDevice && localDevice) {
          // 同步基本状态
          if (localDevice.status !== undefined) {
            targetDevice.status = localDevice.status;
          }

          // 同步特定属性
          if (localDevice.brightness !== undefined) {
            targetDevice.brightness = localDevice.brightness;
          }
          if (localDevice.temperature !== undefined) {
            targetDevice.temperature = localDevice.temperature;
          }
          if (localDevice.mode !== undefined) {
            targetDevice.mode = localDevice.mode;
          }
          if (localDevice.position !== undefined) {
            targetDevice.position = localDevice.position;
          }
          console.log(`Synced ${deviceKey} with local device:`, targetDevice);
        }
      }
      console.log("Local device sync completed");
    } catch (error) {
      console.error("Error syncing with local devices:", error);
    }
  }
}

// 创建单例实例
const deviceController = new DeviceController();
var _default = exports["default"] = deviceController;

}),
"./src/common/gesture-controller.js": 
/*!******************************************!*\
  !*** ./src/common/gesture-controller.js ***!
  \******************************************/
(function (__unused_webpack_module, exports) {
"use strict";


Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
/**
 * 手势控制模块
 * 为手环应用提供手势识别和控制功能
 */

class GestureController {
  constructor() {
    this.isEnabled = false;
    this.isSupported = false;
    this.gestureInterval = null;
    this.callbacks = {
      onEnable: null,
      onDisable: null,
      onGesture: null,
      onError: null,
      onStatusChange: null
    };

    // 检查手势识别支持
    this.checkSupport();
  }

  /**
   * 初始化手势控制器
   */
  init(options = {}) {
    if (options.onGesture) {
      this.callbacks.onGesture = options.onGesture;
    }
    if (options.onStatusChange) {
      this.callbacks.onStatusChange = options.onStatusChange;
    }
    if (options.onError) {
      this.callbacks.onError = options.onError;
    }
    console.log('Gesture controller initialized');
  }

  /**
   * 开始手势识别
   */
  startRecognition() {
    return this.enableGestureRecognition();
  }

  /**
   * 停止手势识别
   */
  stopRecognition() {
    return this.disableGestureRecognition();
  }

  /**
   * 检查手势识别支持
   */
  checkSupport() {
    try {
      // 在小米Vela环境中，检查system.gestures模块
      // 由于当前环境不支持，我们使用模拟模式
      console.log("Gesture recognition not supported in current environment, using simulation mode");
      this.isSupported = false;
    } catch (error) {
      console.log("Gesture recognition not available:", error.message);
      this.isSupported = false;
    }
  }

  /**
   * 启用手势识别
   */
  enableGestureRecognition() {
    try {
      if (!this.isSupported) {
        console.log("Gesture recognition not supported, using simulation");
        this.simulateGestureRecognition();
        return true;
      }
      this.isEnabled = true;
      console.log("Enabled gesture recognition");
      if (this.callbacks.onEnable) {
        this.callbacks.onEnable();
      }

      // 通知状态变化
      if (this.callbacks.onStatusChange) {
        this.callbacks.onStatusChange({
          isEnabled: this.isEnabled,
          isSupported: this.isSupported
        });
      }
      return true;
    } catch (error) {
      console.error("Failed to enable gesture recognition:", error);
      if (this.callbacks.onError) {
        this.callbacks.onError(error);
      }
      return false;
    }
  }

  /**
   * 禁用手势识别
   */
  disableGestureRecognition() {
    try {
      this.isEnabled = false;

      // 清除模拟间隔
      if (this.gestureInterval) {
        clearInterval(this.gestureInterval);
        this.gestureInterval = null;
      }
      console.log("Disabled gesture recognition");
      if (this.callbacks.onDisable) {
        this.callbacks.onDisable();
      }

      // 通知状态变化
      if (this.callbacks.onStatusChange) {
        this.callbacks.onStatusChange({
          isEnabled: this.isEnabled,
          isSupported: this.isSupported
        });
      }
      return true;
    } catch (error) {
      console.error("Failed to disable gesture recognition:", error);
      return false;
    }
  }

  /**
   * 模拟手势识别
   */
  simulateGestureRecognition() {
    this.isEnabled = true;
    if (this.callbacks.onEnable) {
      this.callbacks.onEnable();
    }

    // 通知状态变化
    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange({
        isEnabled: this.isEnabled,
        isSupported: this.isSupported
      });
    }

    // 禁用自动手势模拟，避免意外触发
    // 只在真正需要时才启用手势识别
    console.log('Gesture recognition enabled but simulation disabled to prevent accidental triggers');

    // 如果需要测试手势功能，可以手动调用 triggerTestGesture() 方法
  }

  /**
   * 手动触发测试手势（用于调试）
   */
  triggerTestGesture(gestureType = 'swipe_up') {
    if (this.isEnabled && this.callbacks.onGesture) {
      console.log('Manual test gesture triggered:', gestureType);
      this.callbacks.onGesture(gestureType);
    }
  }

  /**
   * 设置回调函数
   */
  setCallback(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }

  /**
   * 获取手势识别状态
   */
  getStatus() {
    return {
      isEnabled: this.isEnabled,
      isSupported: this.isSupported
    };
  }
}

// 创建单例实例
const gestureController = new GestureController();
var _default = exports["default"] = gestureController;

}),
"./src/common/mqtt-client.js": 
/*!***********************************!*\
  !*** ./src/common/mqtt-client.js ***!
  \***********************************/
(function (__unused_webpack_module, exports) {
"use strict";


Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
/**
 * MQTT客户端模块
 * 为手环应用提供MQTT通信功能，与cloud-platform和STM32模拟器通信
 */

class MQTTClient {
  constructor() {
    // MQTT连接配置
    this.config = {
      broker: "broker.emqx.io",
      port: 8083,
      // WebSocket端口
      clientId: `wearable_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      username: "",
      password: "",
      keepalive: 60,
      clean: true
    };

    // 连接状态
    this.isConnected = false;
    this.client = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 3000;

    // 消息统计
    this.messageCount = 0;
    this.errorCount = 0;

    // 回调函数
    this.callbacks = {
      onConnect: null,
      onDisconnect: null,
      onMessage: null,
      onError: null,
      onDeviceStatus: null
    };

    // 主题前缀
    this.topicPrefix = "smart_home";

    // 设备状态缓存
    this.deviceStatusCache = {};
  }

  /**
   * 初始化MQTT客户端
   */
  async initialize() {
    try {
      console.log("Initializing MQTT client...");

      // 在小米Vela环境中，我们需要使用WebSocket连接
      // 这里模拟MQTT over WebSocket的实现
      this.client = this.createWebSocketMQTTClient();
      return true;
    } catch (error) {
      console.error("Failed to initialize MQTT client:", error);
      return false;
    }
  }

  /**
   * 创建WebSocket MQTT客户端（模拟实现）
   */
  createWebSocketMQTTClient() {
    // 在实际环境中，这里应该使用真正的MQTT over WebSocket库
    // 由于小米Vela环境限制，我们使用HTTP API作为替代方案
    return {
      connect: this.connectViaHTTP.bind(this),
      publish: this.publishViaHTTP.bind(this),
      subscribe: this.subscribeViaHTTP.bind(this),
      disconnect: this.disconnectViaHTTP.bind(this)
    };
  }

  /**
   * 通过HTTP API连接（替代MQTT WebSocket）
   */
  async connectViaHTTP() {
    try {
      console.log("Connecting to cloud platform via HTTP...");

      // 首先检查网络模块是否可用
      if (!this.isNetworkModuleAvailable()) {
        console.log("Network module not available, switching to local mode");
        this.isConnected = true;
        this.connectionMode = "local";
        this.reconnectAttempts = 0;
        if (this.callbacks.onConnect) {
          this.callbacks.onConnect();
        }

        // 在本地模式下，使用模拟的设备状态
        this.initializeLocalMode();
        return true;
      }

      // 尝试连接到cloud-platform
      const response = await this.httpRequest("GET", "http://localhost:5001/api/status");
      if (response && response.system === "online") {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.connectionMode = "cloud";
        console.log("Connected to cloud platform successfully");
        if (this.callbacks.onConnect) {
          this.callbacks.onConnect();
        }

        // 开始轮询设备状态
        this.startStatusPolling();
        return true;
      } else {
        throw new Error("Cloud platform not available");
      }
    } catch (error) {
      console.error("Failed to connect via HTTP:", error);

      // 如果是网络模块不可用或连接失败，直接进入本地模式
      if (error.message.includes("Network module not available") || error.message.includes("Fetch API not available") || error.message.includes("system.fetch not found") || error.message.includes("Couldn't connect to server") || error.message.includes("HTTP request failed")) {
        console.log("Network issues detected, switching to local mode");
        this.isConnected = true;
        this.connectionMode = "local";
        this.reconnectAttempts = 0;
        if (this.callbacks.onConnect) {
          this.callbacks.onConnect();
        }

        // 在本地模式下，使用模拟的设备状态
        this.initializeLocalMode();
        return true;
      }
      this.isConnected = false;
      this.connectionMode = "disconnected";
      if (this.callbacks.onError) {
        this.callbacks.onError(error);
      }

      // 尝试重连
      this.scheduleReconnect();
      return false;
    }
  }

  /**
   * 通过HTTP API发布消息（替代MQTT发布）
   */
  async publishViaHTTP(topic, payload) {
    try {
      if (!this.isConnected) {
        console.warn("Not connected");
        return false;
      }

      // 如果是本地模式，直接模拟设备控制
      if (this.connectionMode === "local") {
        return this.publishLocalCommand(topic, payload);
      }

      // 解析主题获取设备控制信息
      const topicInfo = this.parseDeviceTopic(topic);
      if (!topicInfo || topicInfo.type !== "command") {
        console.warn("Invalid topic for device control:", topic);
        return false;
      }

      // 构建设备控制请求
      const controlData = this.parseControlPayload(payload);
      const requestData = {
        deviceId: topicInfo.device_id,
        action: controlData.action,
        value: controlData.value
      };
      console.log("Sending device control command:", requestData);

      // 发送到cloud-platform API
      const response = await this.httpRequest("POST", "http://localhost:5001/api/control", requestData);
      if (response && response.success) {
        this.messageCount++;
        console.log("Device control command sent successfully");
        return true;
      } else {
        this.errorCount++;
        console.error("Failed to send device control command:", response);
        return false;
      }
    } catch (error) {
      console.error("Error publishing via HTTP:", error);
      this.errorCount++;
      return false;
    }
  }

  /**
   * 通过HTTP API订阅（替代MQTT订阅）
   */
  async subscribeViaHTTP(topic, callback) {
    try {
      console.log("Subscribing to topic via HTTP polling:", topic);

      // 在HTTP模式下，我们通过轮询来模拟订阅
      if (topic.includes("/status")) {
        // 设备状态订阅
        this.callbacks.onDeviceStatus = callback;
        return true;
      }
      return true;
    } catch (error) {
      console.error("Error subscribing via HTTP:", error);
      return false;
    }
  }

  /**
   * 断开HTTP连接
   */
  async disconnectViaHTTP() {
    try {
      this.isConnected = false;
      this.connectionMode = "disconnected";

      // 停止所有轮询和模拟
      this.stopStatusPolling();
      this.stopLocalStatusSimulation();
      if (this.callbacks.onDisconnect) {
        this.callbacks.onDisconnect();
      }
      console.log("Disconnected from platform");
      return true;
    } catch (error) {
      console.error("Error disconnecting:", error);
      return false;
    }
  }

  /**
   * 连接到MQTT代理
   */
  async connect() {
    try {
      if (!this.client) {
        await this.initialize();
      }
      return await this.client.connect();
    } catch (error) {
      console.error("Failed to connect to MQTT broker:", error);
      return false;
    }
  }

  /**
   * 断开MQTT连接
   */
  async disconnect() {
    try {
      if (this.client) {
        await this.client.disconnect();
      }
      return true;
    } catch (error) {
      console.error("Failed to disconnect from MQTT broker:", error);
      return false;
    }
  }

  /**
   * 发布设备控制命令
   */
  async publishDeviceCommand(roomId, deviceId, action, value = null) {
    try {
      const topic = `${this.topicPrefix}/${roomId}/${deviceId}/command`;
      let payload;

      // 构建命令载荷
      switch (action.toLowerCase()) {
        case "on":
          payload = "ON";
          break;
        case "off":
          payload = "OFF";
          break;
        case "toggle":
          payload = "TOGGLE";
          break;
        case "setbrightness":
          payload = `SET_BRIGHTNESS:${value}`;
          break;
        case "settemperature":
          payload = `SET_TEMP:${value}`;
          break;
        case "setmode":
          payload = `SET_MODE:${value}`;
          break;
        case "setposition":
          payload = `SET_POSITION:${value}`;
          break;
        default:
          payload = value ? `${action.toUpperCase()}:${value}` : action.toUpperCase();
      }
      console.log(`Publishing device command: ${topic} -> ${payload}`);
      return await this.client.publish(topic, payload);
    } catch (error) {
      console.error("Failed to publish device command:", error);
      return false;
    }
  }

  /**
   * 订阅设备状态更新
   */
  async subscribeDeviceStatus(roomId, deviceId, callback) {
    try {
      const topic = `${this.topicPrefix}/${roomId}/${deviceId}/status`;
      return await this.client.subscribe(topic, callback);
    } catch (error) {
      console.error("Failed to subscribe to device status:", error);
      return false;
    }
  }

  /**
   * 订阅所有设备状态
   */
  async subscribeAllDeviceStatus(callback) {
    try {
      const topic = `${this.topicPrefix}/+/+/status`;
      return await this.client.subscribe(topic, callback);
    } catch (error) {
      console.error("Failed to subscribe to all device status:", error);
      return false;
    }
  }

  /**
   * 设置回调函数
   */
  setCallback(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      clientId: this.config.clientId,
      broker: `${this.config.broker}:${this.config.port}`,
      messageCount: this.messageCount,
      errorCount: this.errorCount
    };
  }

  /**
   * 解析设备主题
   */
  parseDeviceTopic(topic) {
    const parts = topic.split("/");
    if (parts.length >= 4 && parts[0] === this.topicPrefix) {
      return {
        room_id: parts[1],
        device_id: parts[2],
        type: parts[3]
      };
    }
    return null;
  }

  /**
   * 解析控制载荷
   */
  parseControlPayload(payload) {
    if (payload.includes(":")) {
      const [action, value] = payload.split(":");
      return {
        action: action.toLowerCase(),
        value: isNaN(value) ? value : parseFloat(value)
      };
    } else {
      return {
        action: payload.toLowerCase(),
        value: null
      };
    }
  }

  /**
   * HTTP请求工具 - 小米Vela JS兼容版本
   */
  async httpRequest(method, url, data = null) {
    try {
      // 在Vela环境中直接使用本地模式，避免网络模块依赖
      console.log("Using local mode for device simulation");
      throw new Error("Network module not available, using local mode");

      // 直接抛出错误，强制使用本地模式
      // 这样可以避免网络模块依赖问题
    } catch (error) {
      console.error("HTTP request setup failed:", error);
      throw error;
    }
  }

  /**
   * 开始状态轮询
   */
  startStatusPolling() {
    if (this.statusPollingInterval) {
      clearInterval(this.statusPollingInterval);
    }
    this.statusPollingInterval = setInterval(async () => {
      try {
        const response = await this.httpRequest("GET", "http://localhost:5001/api/devices");
        if (response && this.callbacks.onDeviceStatus) {
          // 检查设备状态变化
          for (const [deviceId, deviceData] of Object.entries(response)) {
            const cachedStatus = this.deviceStatusCache[deviceId];
            if (!cachedStatus || JSON.stringify(cachedStatus) !== JSON.stringify(deviceData)) {
              this.deviceStatusCache[deviceId] = deviceData;

              // 触发状态更新回调
              const topic = `${this.topicPrefix}/${deviceData.roomId || "default"}/${deviceId}/status`;
              const payload = JSON.stringify(deviceData);
              this.callbacks.onDeviceStatus(topic, payload);
            }
          }
        }
      } catch (error) {
        console.error("Status polling error:", error);
        // 如果轮询失败，可能是连接断开了
        if (this.isConnected) {
          this.isConnected = false;
          if (this.callbacks.onDisconnect) {
            this.callbacks.onDisconnect();
          }
          this.scheduleReconnect();
        }
      }
    }, 2000); // 每2秒轮询一次
  }

  /**
   * 停止状态轮询
   */
  stopStatusPolling() {
    if (this.statusPollingInterval) {
      clearInterval(this.statusPollingInterval);
      this.statusPollingInterval = null;
    }
  }

  /**
   * 安排重连
   */
  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("Max reconnect attempts reached, switching to local mode permanently");
      // 达到最大重连次数后，切换到本地模式
      this.isConnected = true;
      this.connectionMode = "local";
      this.reconnectAttempts = 0;
      if (this.callbacks.onConnect) {
        this.callbacks.onConnect();
      }
      this.initializeLocalMode();
      return;
    }
    this.reconnectAttempts++;
    setTimeout(async () => {
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
      await this.connect();
    }, this.reconnectInterval * this.reconnectAttempts);
  }

  /**
   * 初始化本地模式
   */
  initializeLocalMode() {
    console.log("Initializing local mode with simulated devices");

    // 模拟设备状态
    this.localDevices = {
      living_room_light: {
        id: "living_room_light",
        name: "客厅灯",
        type: "light",
        roomId: "living_room",
        status: "off",
        brightness: 50,
        lastUpdate: Date.now()
      },
      bedroom_ac: {
        id: "bedroom_ac",
        name: "卧室空调",
        type: "air_conditioner",
        roomId: "bedroom",
        status: "off",
        temperature: 25,
        mode: "cool",
        lastUpdate: Date.now()
      },
      kitchen_fan: {
        id: "kitchen_fan",
        name: "厨房风扇",
        type: "fan",
        roomId: "kitchen",
        status: "off",
        speed: 1,
        lastUpdate: Date.now()
      }
    };

    // 启动本地状态模拟
    this.startLocalStatusSimulation();
  }

  /**
   * 本地命令发布
   */
  publishLocalCommand(topic, payload) {
    try {
      console.log(`Local command: ${topic} -> ${payload}`);
      const topicInfo = this.parseDeviceTopic(topic);
      if (!topicInfo || topicInfo.type !== "command") {
        console.warn("Invalid local command topic:", topic);
        return false;
      }
      const deviceId = topicInfo.device_id;
      const device = this.localDevices[deviceId];
      if (!device) {
        console.warn("Device not found in local mode:", deviceId);
        return false;
      }

      // 解析控制命令
      const controlData = this.parseControlPayload(payload);

      // 更新本地设备状态
      switch (controlData.action) {
        case "on":
          device.status = "on";
          break;
        case "off":
          device.status = "off";
          break;
        case "toggle":
          device.status = device.status === "on" ? "off" : "on";
          break;
        case "set_brightness":
          if (device.type === "light") {
            device.brightness = controlData.value;
          }
          break;
        case "set_temp":
          if (device.type === "air_conditioner") {
            device.temperature = controlData.value;
          }
          break;
        case "set_mode":
          if (device.type === "air_conditioner") {
            device.mode = controlData.value;
          }
          break;
        case "set_speed":
          if (device.type === "fan") {
            device.speed = controlData.value;
          }
          break;
      }
      device.lastUpdate = Date.now();
      this.messageCount++;
      console.log(`Local device updated:`, device);

      // 触发状态更新回调
      if (this.callbacks.onDeviceStatus) {
        const statusTopic = `${this.topicPrefix}/${device.roomId}/${deviceId}/status`;
        const statusPayload = JSON.stringify(device);
        setTimeout(() => {
          this.callbacks.onDeviceStatus(statusTopic, statusPayload);
        }, 100); // 模拟网络延迟
      }
      return true;
    } catch (error) {
      console.error("Error in local command:", error);
      this.errorCount++;
      return false;
    }
  }

  /**
   * 启动本地状态模拟
   */
  startLocalStatusSimulation() {
    if (this.localStatusInterval) {
      clearInterval(this.localStatusInterval);
    }

    // 每5秒随机更新一个设备状态，模拟真实环境
    this.localStatusInterval = setInterval(() => {
      if (this.connectionMode !== "local" || !this.callbacks.onDeviceStatus) {
        return;
      }
      const deviceIds = Object.keys(this.localDevices);
      const randomDeviceId = deviceIds[Math.floor(Math.random() * deviceIds.length)];
      const device = this.localDevices[randomDeviceId];

      // 随机小幅度改变某些属性（模拟传感器数据变化）
      if (device.type === "air_conditioner" && device.status === "on") {
        // 空调运行时温度可能有小幅波动
        const tempChange = (Math.random() - 0.5) * 2; // -1 到 +1 度
        device.temperature = Math.max(16, Math.min(30, device.temperature + tempChange));
        device.lastUpdate = Date.now();
        const statusTopic = `${this.topicPrefix}/${device.roomId}/${randomDeviceId}/status`;
        const statusPayload = JSON.stringify(device);
        this.callbacks.onDeviceStatus(statusTopic, statusPayload);
      }
    }, 5000);
  }

  /**
   * 停止本地状态模拟
   */
  stopLocalStatusSimulation() {
    if (this.localStatusInterval) {
      clearInterval(this.localStatusInterval);
      this.localStatusInterval = null;
    }
  }

  /**
   * 获取本地设备列表
   */
  getLocalDevices() {
    return this.localDevices || {};
  }

  /**
   * 检查网络模块是否可用
   */
  isNetworkModuleAvailable() {
    // 在Vela环境中直接返回false，强制使用本地模式
    console.log("Network module disabled for Vela compatibility");
    return false;
  }
}
var _default = exports["default"] = MQTTClient;

}),
"./src/common/voice-controller.js": 
/*!****************************************!*\
  !*** ./src/common/voice-controller.js ***!
  \****************************************/
(function (__unused_webpack_module, exports) {
"use strict";


Object.defineProperty(exports, "__esModule", ({
  value: true
}));
exports["default"] = void 0;
/**
 * 语音控制模块
 * 为手环应用提供语音识别和控制功能
 */

class VoiceController {
  constructor() {
    this.isListening = false;
    this.isSupported = false;
    this.callbacks = {
      onStart: null,
      onStop: null,
      onResult: null,
      onError: null,
      onCommand: null,
      onStatusChange: null
    };

    // 检查语音识别支持
    this.checkSupport();
  }

  /**
   * 初始化语音控制器
   */
  init(options = {}) {
    if (options.onCommand) {
      this.callbacks.onCommand = options.onCommand;
    }
    if (options.onStatusChange) {
      this.callbacks.onStatusChange = options.onStatusChange;
    }
    if (options.onResult) {
      this.callbacks.onResult = options.onResult;
    }
    if (options.onError) {
      this.callbacks.onError = options.onError;
    }
    console.log('Voice controller initialized');
  }

  /**
   * 检查语音识别支持
   */
  checkSupport() {
    try {
      // 在小米Vela环境中，检查system.speech模块
      // 由于当前环境不支持，我们使用模拟模式
      console.log("Voice recognition not supported in current environment, using simulation mode");
      this.isSupported = false;
    } catch (error) {
      console.log("Voice recognition not available:", error.message);
      this.isSupported = false;
    }
  }

  /**
   * 开始语音监听
   */
  startListening() {
    try {
      if (!this.isSupported) {
        console.log("Voice recognition not supported, using simulation");
        this.simulateVoiceRecognition();
        return true;
      }
      this.isListening = true;
      console.log("Started voice listening");
      if (this.callbacks.onStart) {
        this.callbacks.onStart();
      }

      // 通知状态变化
      if (this.callbacks.onStatusChange) {
        this.callbacks.onStatusChange({
          isListening: this.isListening,
          isSupported: this.isSupported
        });
      }
      return true;
    } catch (error) {
      console.error("Failed to start voice listening:", error);
      if (this.callbacks.onError) {
        this.callbacks.onError(error);
      }
      return false;
    }
  }

  /**
   * 停止语音监听
   */
  stopListening() {
    try {
      this.isListening = false;
      console.log("Stopped voice listening");
      if (this.callbacks.onStop) {
        this.callbacks.onStop();
      }

      // 通知状态变化
      if (this.callbacks.onStatusChange) {
        this.callbacks.onStatusChange({
          isListening: this.isListening,
          isSupported: this.isSupported
        });
      }
      return true;
    } catch (error) {
      console.error("Failed to stop voice listening:", error);
      return false;
    }
  }

  /**
   * 模拟语音识别
   */
  simulateVoiceRecognition() {
    this.isListening = true;
    if (this.callbacks.onStart) {
      this.callbacks.onStart();
    }

    // 通知状态变化
    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange({
        isListening: this.isListening,
        isSupported: this.isSupported
      });
    }

    // 模拟语音识别结果
    setTimeout(() => {
      const simulatedCommands = ["开灯", "关灯", "打开空调", "关闭空调", "打开窗帘", "关闭窗帘"];
      const randomCommand = simulatedCommands[Math.floor(Math.random() * simulatedCommands.length)];
      if (this.callbacks.onResult) {
        this.callbacks.onResult({
          text: randomCommand,
          confidence: 0.9,
          simulated: true
        });
      }

      // 触发命令回调
      if (this.callbacks.onCommand) {
        this.callbacks.onCommand(randomCommand);
      }
      this.stopListening();
    }, 3000 + Math.random() * 5000); // 3-8秒随机间隔
  }

  /**
   * 设置回调函数
   */
  setCallback(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }

  /**
   * 获取语音识别状态
   */
  getStatus() {
    return {
      isListening: this.isListening,
      isSupported: this.isSupported
    };
  }
}

// 创建单例实例
const voiceController = new VoiceController();
var _default = exports["default"] = voiceController;

}),

});
/************************************************************************/
// The module cache
var __webpack_module_cache__ = {};

// The require function
function __webpack_require__(moduleId) {

// Check if module is in cache
var cachedModule = __webpack_module_cache__[moduleId];
if (cachedModule !== undefined) {
return cachedModule.exports;
}
// Create a new module (and put it into the cache)
var module = (__webpack_module_cache__[moduleId] = {
exports: {}
});
// Execute the module function
__webpack_modules__[moduleId](module, module.exports, __webpack_require__);

// Return the exports of the module
return module.exports;

}

/************************************************************************/
// webpack/runtime/rspack_version
(() => {
__webpack_require__.rv = () => ("1.4.6")
})();
// webpack/runtime/rspack_unique_id
(() => {
__webpack_require__.ruid = "bundler=rspack@1.4.6";

})();
/************************************************************************/
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {

/*!************************************************!*\
  !*** ./src/pages/detail/detail.ux?uxType=page ***!
  \************************************************/
var $app_style$ = [[[[0,"detail-page"]],{"flexDirection":"column","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","backgroundColor":"#f5f5f5"}],[[[0,"header"]],{"flexDirection":"column","alignItems":"center","marginBottom":"20px"}],[[[0,"title"]],{"fontSize":"28px","fontWeight":"bold","color":"#333","marginBottom":"5px"}],[[[0,"subtitle"]],{"fontSize":"16px","color":"#666"}],[[[0,"section-title"]],{"fontSize":"22px","fontWeight":"bold","color":"#333","marginBottom":"15px"}],[[[0,"status-section"]],{"flexDirection":"column","marginBottom":"25px"}],[[[0,"status-card"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","backgroundColor":"#ffffff","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","marginBottom":"10px","borderRadius":"8px"}],[[[0,"status-label"]],{"fontSize":"16px","color":"#666"}],[[[0,"status-value"]],{"fontSize":"16px","fontWeight":"bold","color":"#333"}],[[[0,"status-value"],[0,"connected"]],{"color":"#34c759"}],[[[0,"status-value"],[0,"active"]],{"color":"#007aff"}],[[[0,"status-value"],[0,"inactive"]],{"color":"#ff3b30"}],[[[0,"devices-section"]],{"flexDirection":"column","marginBottom":"25px"}],[[[0,"device-card"]],{"flexDirection":"column","backgroundColor":"#ffffff","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","marginBottom":"15px","borderRadius":"10px"}],[[[0,"device-header"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","marginBottom":"10px","paddingBottom":"10px","borderBottomWidth":"1px","borderBottomStyle":"solid","borderBottomColor":"#f0f0f0"}],[[[0,"device-title"]],{"fontSize":"18px","fontWeight":"bold","color":"#333"}],[[[0,"device-id"]],{"fontSize":"14px","color":"#999"}],[[[0,"device-info"]],{"flexDirection":"column"}],[[[0,"info-row"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingTop":"5px","paddingRight":"0","paddingBottom":"5px","paddingLeft":"0"}],[[[0,"info-label"]],{"fontSize":"16px","color":"#666"}],[[[0,"info-value"]],{"fontSize":"16px","fontWeight":"bold","color":"#333"}],[[[0,"info-value"],[0,"on"]],{"color":"#34c759"}],[[[0,"info-value"],[0,"off"]],{"color":"#ff3b30"}],[[[0,"history-section"]],{"flexDirection":"column","marginBottom":"25px"}],[[[0,"history-list"]],{"flexDirection":"column","backgroundColor":"#ffffff","borderRadius":"10px","overflow":"hidden"}],[[[0,"history-item"]],{"flexDirection":"row","paddingTop":"12px","paddingRight":"15px","paddingBottom":"12px","paddingLeft":"15px","borderBottomWidth":"1px","borderBottomStyle":"solid","borderBottomColor":"#f0f0f0"}],[[[0,"history-time"]],{"width":"60px","marginRight":"15px"}],[[[0,"time-text"]],{"fontSize":"14px","color":"#999"}],[[[0,"history-content"]],{"flex":1,"flexDirection":"row","justifyContent":"space-between","alignItems":"center"}],[[[0,"command-text"]],{"fontSize":"16px","color":"#333"}],[[[0,"result-text"]],{"fontSize":"14px","fontWeight":"bold","paddingTop":"4px","paddingRight":"10px","paddingBottom":"4px","paddingLeft":"10px","borderRadius":"12px"}],[[[0,"result-text"],[0,"success"]],{"color":"#34c759","backgroundColor":"#e8f5e8"}],[[[0,"result-text"],[0,"error"]],{"color":"#ff3b30","backgroundColor":"#ffeaea"}],[[[0,"stats-section"]],{"flexDirection":"column","marginBottom":"25px"}],[[[0,"stats-grid"]],{"flexDirection":"row","flexWrap":"wrap","justifyContent":"space-between"}],[[[0,"stat-item"]],{"width":"48%","flexDirection":"column","alignItems":"center","backgroundColor":"#ffffff","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","marginBottom":"10px","borderRadius":"10px","boxShadow":"0 2px 8px rgba(0,0,0,0.1)"}],[[[0,"stat-value"]],{"fontSize":"28px","fontWeight":"bold","color":"#007aff","marginBottom":"5px"}],[[[0,"stat-label"]],{"fontSize":"14px","color":"#666"}],[[[0,"footer"]],{"flexDirection":"column","alignItems":"center","marginTop":"20px"}],[[[0,"back-btn"]],{"width":"240px","height":"50px","borderRadius":"12px","backgroundColor":"#666","fontSize":"20px","color":"#ffffff","borderStyle":"none"}]]
var $app_script$ = function __scriptModule__(module, exports, $app_require$) {	"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _system = _interopRequireDefault($app_require$("@app-module/system.router"));
var _deviceController = _interopRequireDefault(__webpack_require__(/*! ../../common/device-controller.js */ "./src/common/device-controller.js"));
var _voiceController = _interopRequireDefault(__webpack_require__(/*! ../../common/voice-controller.js */ "./src/common/voice-controller.js"));
var _gestureController = _interopRequireDefault(__webpack_require__(/*! ../../common/gesture-controller.js */ "./src/common/gesture-controller.js"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
var _default = exports.default = {
  private: {
    deviceController: null,
    voiceController: null,
    gestureController: null,
    systemStatus: {
      connection: '已连接',
      currentMode: '直接控制'
    },
    devices: {
      light: {
        name: '',
        id: '',
        status: 'off',
        brightness: 50
      },
      airConditioner: {
        name: '',
        id: '',
        status: 'off',
        temperature: 26,
        mode: 'cool'
      },
      curtain: {
        name: '',
        id: '',
        status: 'closed',
        position: 0
      }
    },
    voiceStatus: {
      isListening: false
    },
    gestureStatus: {
      isEnabled: false
    },
    commandHistory: [{
      time: '14:32',
      command: '语音: 开灯',
      success: true
    }, {
      time: '14:28',
      command: '手势: 单击 → 开空调',
      success: true
    }, {
      time: '14:25',
      command: '直接: 关闭窗帘',
      success: true
    }, {
      time: '14:20',
      command: '语音: 调高温度',
      success: false
    }, {
      time: '14:15',
      command: '手势: 响指 → 开灯',
      success: true
    }],
    stats: {
      totalCommands: 125,
      voiceCommands: 48,
      gestureCommands: 32,
      successRate: 94
    }
  },
  onInit() {
    // 初始化控制器
    this.deviceController = new _deviceController.default();
    this.voiceController = new _voiceController.default();
    this.gestureController = new _gestureController.default();

    // 更新设备状态
    this.updateDeviceStatus();
    this.updateSystemStatus();
    console.log('详情页面初始化完成');
  },
  // 更新设备状态
  updateDeviceStatus() {
    const status = this.deviceController.getAllDevicesStatus();
    this.devices = status.devices;
  },
  // 更新系统状态
  updateSystemStatus() {
    this.voiceStatus = this.voiceController.getStatus();
    this.gestureStatus = this.gestureController.getStatus();
  },
  // 获取空调模式文本
  getModeText(mode) {
    const modeMap = {
      'cool': '制冷',
      'heat': '制热',
      'auto': '自动',
      'fan': '送风'
    };
    return modeMap[mode] || mode;
  },
  // 返回主页
  goBack() {
    _system.default.back();
  }
};


  const moduleOwn = exports.default || module.exports
  const accessors = ['public', 'protected', 'private']

  if (moduleOwn.data && accessors.some(function (acc) { return moduleOwn[acc] })) {
    throw new Error('页面VM对象中的属性data不可与"' + accessors.join(',') + '"同时存在，请使用private替换data名称')
  }
  else if (!moduleOwn.data) {
    moduleOwn.data = {}
    moduleOwn._descriptor = {}
    accessors.forEach(function (acc) {
      const accType = typeof moduleOwn[acc]
      if (accType === 'object') {
        moduleOwn.data = Object.assign(moduleOwn.data, moduleOwn[acc])
        for (const name in moduleOwn[acc]) {
          moduleOwn._descriptor[name] = { access: acc }
        }
      }
      else if (accType === 'function') {
        console.warn('页面VM对象中的属性' + acc + '的值不能是函数，请使用对象')
      }
    })
  }

}
var $app_template$ = function (vm) {
      const _vm_ = vm || this
      return aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["detail-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["title"],
"value":"系统详情"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["subtitle"],
"value":"智能家居控制系统状态监控"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"系统状态"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":"连接状态:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-value","connected"],
"value":function() { return _vm_.systemStatus.connection }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":"控制模式:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-value"],
"value":function() { return _vm_.systemStatus.currentMode }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":"语音识别:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("status-value " + (_vm_.voiceStatus.isListening?"active":"inactive"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return _vm_.voiceStatus.isListening?"\u6B63\u5728\u76D1\u542C":"\u672A\u542F\u7528" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":"手势识别:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("status-value " + (_vm_.gestureStatus.isEnabled?"active":"inactive"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return _vm_.gestureStatus.isEnabled?"\u5DF2\u542F\u7528":"\u672A\u542F\u7528" }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["devices-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"设备详情"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-card"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-title"],
"value":function() { return _vm_.devices.light.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-id"],
"value":function() { return "ID: " + (_vm_.devices.light.id) }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-info"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"状态:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("info-value " + (_vm_.devices.light.status==="on"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return _vm_.devices.light.status==="on"?"\u5F00\u542F":"\u5173\u95ED" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"亮度:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-value"],
"value":function() { return (_vm_.devices.light.brightness) + "%" }}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-card"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-title"],
"value":function() { return _vm_.devices.airConditioner.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-id"],
"value":function() { return "ID: " + (_vm_.devices.airConditioner.id) }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-info"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"状态:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("info-value " + (_vm_.devices.airConditioner.status==="on"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return _vm_.devices.airConditioner.status==="on"?"\u5F00\u542F":"\u5173\u95ED" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"温度:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-value"],
"value":function() { return (_vm_.devices.airConditioner.temperature) + "°C" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"模式:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-value"],
"value":function() { return _vm_.getModeText(_vm_.devices.airConditioner.mode) }}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-card"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-title"],
"value":function() { return _vm_.devices.curtain.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-id"],
"value":function() { return "ID: " + (_vm_.devices.curtain.id) }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-info"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"状态:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("info-value " + (_vm_.devices.curtain.status==="open"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return _vm_.devices.curtain.status==="open"?"\u6253\u5F00":"\u5173\u95ED" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["info-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-label"],
"value":"位置:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["info-value"],
"value":function() { return (_vm_.devices.curtain.position) + "%" }}}, [])])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"操作历史"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.commandHistory },
"key":"$idx",
"value":"item"}}, function($idx, item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-time"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":function() { return item.time }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["command-text"],
"value":function() { return item.command }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("result-text " + (item.success?"success":"error"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return item.success?"\u6210\u529F":"\u5931\u8D25" }}}, [])])])]
        })])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["stats-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"使用统计"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["stats-grid"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["stat-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-value"],
"value":function() { return _vm_.stats.totalCommands }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-label"],
"value":"总命令数"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["stat-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-value"],
"value":function() { return _vm_.stats.voiceCommands }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-label"],
"value":"语音命令"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["stat-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-value"],
"value":function() { return _vm_.stats.gestureCommands }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-label"],
"value":"手势命令"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["stat-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-value"],
"value":function() { return (_vm_.stats.successRate) + "%" }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["stat-label"],
"value":"成功率"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["footer"]}}, [aiot.__ce__("input", {"__vm__":_vm_,
"__opts__":{"classList":["back-btn"],
"type":"button",
"value":"返回主页",
"events":{"click":function(evt) { return _vm_.goBack(evt) }}}}, [])])])

    }
$app_exports$['entry'] = function ($app_exports$) {
$app_script$({}, $app_exports$, $app_require$);
$app_exports$.default.template = $app_template$;
$app_exports$.default.style = $app_style$;
}
})();

})()
;
            }
        
            return createPageHandler();
          })(global, globalThis, window, $app_exports$, $app_evaluate$)
        }
//# sourceMappingURL=detail.js.map