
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

/*!**********************************************!*\
  !*** ./src/pages/index/index.ux?uxType=page ***!
  \**********************************************/
var $app_style$ = [[[[0,"w-full"]],{"width":"100%"}],[[[0,"h-full"]],{"height":"100%"}],[[[0,"bg-gradient"]],{"backgroundColor":"#0a0a0a"}],[[[0,"justify-center"]],{"justifyContent":"center"}],[[[0,"justify-between"]],{"justifyContent":"space-between"}],[[[0,"main-list"]],{"width":"100%","height":"100%"}],[[[0,"modern-header"]],{"flexDirection":"column","paddingTop":"20px","paddingRight":"15px","paddingBottom":"20px","paddingLeft":"15px","backgroundColor":"#1a1a2e","borderRadius":"0 0 20px 20px","marginBottom":"10px"}],[[[0,"header-content"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","width":"100%","marginBottom":"15px"}],[[[0,"time-section"]],{"flexDirection":"column"}],[[[0,"current-time"]],{"fontSize":"32px","fontWeight":700,"color":"#ffffff","marginBottom":"2px"}],[[[0,"date-text"]],{"fontSize":"18px","color":"#64b5f6","fontWeight":400}],[[[0,"status-indicators"]],{"flexDirection":"row","alignItems":"center","gap":"15px"}],[[[0,"battery-indicator"]],{"flexDirection":"row","alignItems":"center","gap":"5px"}],[[[0,"connection-indicator"]],{"flexDirection":"row","alignItems":"center","gap":"5px"}],[[[0,"battery-icon"]],{"fontSize":"16px"}],[[[0,"wifi-icon"]],{"fontSize":"16px"}],[[[0,"battery-text"]],{"fontSize":"14px","color":"#4caf50","fontWeight":500}],[[[0,"app-title"]],{"fontSize":"28px","fontWeight":600,"color":"#ffffff","textAlign":"center","opacity":0.9}],[[[0,"scene-modes"]],{"paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#050505","marginTop":"10px","marginRight":"15px","marginBottom":"10px","marginLeft":"15px","borderRadius":"16px","borderTopColor":"#1a1a1a","borderRightColor":"#1a1a1a","borderBottomColor":"#1a1a1a","borderLeftColor":"#1a1a1a","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"scene-grid"]],{"flexDirection":"row","justifyContent":"space-between","gap":"8px","marginTop":"12px"}],[[[0,"scene-card"]],{"flex":1,"flexDirection":"column","alignItems":"center","paddingTop":"12px","paddingRight":"8px","paddingBottom":"12px","paddingLeft":"8px","backgroundColor":"#0d0d0d","borderRadius":"12px","borderTopColor":"#1a1a1a","borderRightColor":"#1a1a1a","borderBottomColor":"#1a1a1a","borderLeftColor":"#1a1a1a","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"scene-card"],[0,"active"]],{"backgroundColor":"#64b5f6","borderTopColor":"#64b5f6","borderRightColor":"#64b5f6","borderBottomColor":"#64b5f6","borderLeftColor":"#64b5f6"}],[[[0,"scene-icon"]],{"fontSize":"20px","marginBottom":"4px"}],[[[0,"scene-name"]],{"fontSize":"14px","color":"#ffffff","fontWeight":500,"textAlign":"center"}],[[[0,"device-cards"]],{"paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#000000"}],[[[0,"cards-container"]],{"flexDirection":"column","gap":"12px","marginTop":"12px"}],[[[0,"device-card"]],{"flexDirection":"column","paddingTop":"16px","paddingRight":"16px","paddingBottom":"16px","paddingLeft":"16px","backgroundColor":"#080808","borderRadius":"16px","borderTopColor":"#1a1a1a","borderRightColor":"#1a1a1a","borderBottomColor":"#1a1a1a","borderLeftColor":"#1a1a1a","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"device-card"],[0,"active"]],{"backgroundColor":"#141414","borderTopColor":"#64b5f6","borderRightColor":"#64b5f6","borderBottomColor":"#64b5f6","borderLeftColor":"#64b5f6"}],[[[0,"card-header"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","marginBottom":"12px"}],[[[0,"device-icon"]],{"width":"48px","height":"48px","borderRadius":"12px","alignItems":"center","justifyContent":"center","position":"relative"}],[[[0,"light-icon"]],{"backgroundColor":"#ffc107"}],[[[0,"ac-icon"]],{"backgroundColor":"#2196f3"}],[[[0,"curtain-icon"]],{"backgroundColor":"#9c27b0"}],[[[0,"icon-text"]],{"fontSize":"24px"}],[[[0,"device-toggle"]],{"width":"44px","height":"24px","borderRadius":"12px","backgroundColor":"#333333","position":"relative"}],[[[0,"device-toggle"],[0,"on"]],{"backgroundColor":"#4caf50"}],[[[0,"toggle-handle"]],{"width":"20px","height":"20px","borderRadius":"10px","backgroundColor":"#ffffff","position":"absolute","top":"2px","left":"2px"}],[[[0,"device-toggle-on-handle"]],{"left":"30px"}],[[[0,"card-content"]],{"flexDirection":"column","marginBottom":"8px"}],[[[0,"device-name"]],{"fontSize":"18px","fontWeight":600,"color":"#ffffff","marginBottom":"4px"}],[[[0,"device-status"]],{"fontSize":"14px","color":"#888888","fontWeight":400}],[[[0,"card-progress"]],{"height":"4px","backgroundColor":"#1a1a1a","borderRadius":"2px","overflow":"hidden"}],[[[0,"progress-bar"]],{"height":"100%","backgroundColor":"#64b5f6","borderRadius":"2px"}],[[[0,"card-indicator"]],{"alignItems":"center","justifyContent":"center"}],[[[0,"temp-indicator"]],{"width":"40px","height":"40px","borderRadius":"20px","alignItems":"center","justifyContent":"center","backgroundColor":"#1a3a5c","borderTopColor":"#2196f3","borderRightColor":"#2196f3","borderBottomColor":"#2196f3","borderLeftColor":"#2196f3","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"temp-indicator"],[0,"cool"]],{"backgroundColor":"#1a3a5c","borderTopColor":"#2196f3","borderRightColor":"#2196f3","borderBottomColor":"#2196f3","borderLeftColor":"#2196f3"}],[[[0,"temp-indicator"],[0,"heat"]],{"backgroundColor":"#5c3a1a","borderTopColor":"#ff9800","borderRightColor":"#ff9800","borderBottomColor":"#ff9800","borderLeftColor":"#ff9800"}],[[[0,"temp-indicator"],[0,"auto"]],{"backgroundColor":"#1a5c1e","borderTopColor":"#4caf50","borderRightColor":"#4caf50","borderBottomColor":"#4caf50","borderLeftColor":"#4caf50"}],[[[0,"temp-text"]],{"fontSize":"12px","color":"#ffffff","fontWeight":600}],[[[0,"status-indicator"]],{"fontSize":"24px","fontWeight":600,"marginRight":"15px"}],[[[0,"status-on"]],{"color":"#4caf50"}],[[[0,"status-off"]],{"color":"#f44336"}],[[[0,"arrow-icon"]],{"width":"20px","height":"20px","fontSize":"16px","color":"#888888","display":"flex","alignItems":"center","justifyContent":"center"}],[[[0,"divider-item"]],{"height":"1px","paddingTop":"0","paddingRight":"0","paddingBottom":"0","paddingLeft":"0"}],[[[0,"divider-line"]],{"width":"100%","height":"1px","backgroundColor":"#333333"}],[[[0,"control-mode-item"]],{"flexDirection":"column","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","backgroundColor":"#111111"}],[[[0,"section-title"]],{"fontSize":"32px","fontWeight":600,"color":"#ffffff","marginBottom":"15px"}],[[[0,"mode-selector"]],{"flexDirection":"row","justifyContent":"space-around","gap":"10px"}],[[[0,"mode-option"]],{"flex":1,"height":"60px","borderRadius":"30px","backgroundColor":"#333333","alignItems":"center","justifyContent":"center","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"mode-option"],[0,"active"]],{"backgroundColor":"#64b5f6","borderTopColor":"#64b5f6","borderRightColor":"#64b5f6","borderBottomColor":"#64b5f6","borderLeftColor":"#64b5f6"}],[[[0,"mode-text"]],{"fontSize":"28px","fontWeight":500,"color":"#ffffff"}],[[[0,"voice-control-item"]],{"paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","backgroundColor":"#0a0a0a"}],[[[0,"voice-interface"]],{"flexDirection":"column","alignItems":"center"}],[[[0,"voice-status"]],{"flexDirection":"row","alignItems":"center","marginBottom":"20px"}],[[[0,"voice-status"],[0,"listening"]],{}],[[[0,"voice-icon"]],{"fontSize":"32px","marginRight":"10px"}],[[[0,"voice-text"]],{"fontSize":"28px","color":"#ffffff"}],[[[0,"voice-button"]],{"width":"200px","height":"60px","borderRadius":"30px","backgroundColor":"#333333","alignItems":"center","justifyContent":"center","borderTopColor":"#666666","borderRightColor":"#666666","borderBottomColor":"#666666","borderLeftColor":"#666666","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"voice-button"],[0,"active"]],{"backgroundColor":"#f44336","borderTopColor":"#f44336","borderRightColor":"#f44336","borderBottomColor":"#f44336","borderLeftColor":"#f44336"}],[[[0,"voice-btn-text"]],{"fontSize":"28px","fontWeight":500,"color":"#ffffff"}],[[[0,"gesture-control-item"]],{"paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","backgroundColor":"#0a0a0a"}],[[[0,"gesture-interface"]],{"flexDirection":"column","alignItems":"center"}],[[[0,"gesture-status"]],{"flexDirection":"row","alignItems":"center","marginBottom":"20px"}],[[[0,"gesture-status"],[0,"enabled"]],{}],[[[0,"gesture-icon"]],{"fontSize":"32px","marginRight":"10px"}],[[[0,"gesture-text"]],{"fontSize":"28px","color":"#ffffff"}],[[[0,"gesture-button"]],{"width":"200px","height":"60px","borderRadius":"30px","backgroundColor":"#333333","alignItems":"center","justifyContent":"center","borderTopColor":"#666666","borderRightColor":"#666666","borderBottomColor":"#666666","borderLeftColor":"#666666","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"gesture-button"],[0,"active"]],{"backgroundColor":"#ff9800","borderTopColor":"#ff9800","borderRightColor":"#ff9800","borderBottomColor":"#ff9800","borderLeftColor":"#ff9800"}],[[[0,"gesture-btn-text"]],{"fontSize":"28px","fontWeight":500,"color":"#ffffff"}],[[[0,"manual-control-item"]],{"paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","backgroundColor":"#0a0a0a"}],[[[0,"manual-control-panel"]],{"flexDirection":"column"}],[[[0,"control-section"]],{"marginBottom":"25px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#111111","borderRadius":"12px","borderTopColor":"#222222","borderRightColor":"#222222","borderBottomColor":"#222222","borderLeftColor":"#222222","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"control-header"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","marginBottom":"15px"}],[[[0,"control-label"]],{"fontSize":"32px","fontWeight":600,"color":"#ffffff"}],[[[0,"toggle-switch"]],{"width":"60px","height":"32px","borderRadius":"16px","backgroundColor":"#333333","position":"relative","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"toggle-switch"],[0,"on"]],{"backgroundColor":"#4caf50","borderTopColor":"#4caf50","borderRightColor":"#4caf50","borderBottomColor":"#4caf50","borderLeftColor":"#4caf50"}],[[[0,"switch-handle"]],{"width":"24px","height":"24px","borderRadius":"50%","backgroundColor":"#ffffff","position":"absolute","top":"2px","left":"2px"}],[[[0,"toggle-switch-on-handle"]],{"left":"30px"}],[[[0,"slider-container"]],{"flexDirection":"column","marginTop":"10px"}],[[[0,"slider-label"]],{"fontSize":"24px","color":"#64b5f6","marginBottom":"10px","fontWeight":500}],[[[0,"slider-track"]],{"width":"280px","height":"8px","backgroundColor":"#333333","borderRadius":"4px","position":"relative","marginBottom":"15px"}],[[[0,"slider-progress"]],{"height":"100%","backgroundColor":"#64b5f6","borderRadius":"4px"}],[[[0,"slider-thumb"]],{"width":"20px","height":"20px","backgroundColor":"#ffffff","borderRadius":"50%","position":"absolute","top":"-6px","marginLeft":"-10px","boxShadow":"0 2px 6px #4d4d4d","cursor":"pointer","transitionProperty":"left","transitionTimingFunction":"ease","transitionDuration":"0.2s","transitionDelay":"0s"}],[[[0,"slider-buttons"]],{"flexDirection":"row","justifyContent":"center","gap":"20px"}],[[[0,"slider-btn"]],{"width":"40px","height":"40px","borderRadius":"50%","backgroundColor":"#333333","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px","display":"flex","alignItems":"center","justifyContent":"center","fontSize":"24px","fontWeight":600,"color":"#ffffff","cursor":"pointer","transitionProperty":"all","transitionTimingFunction":"ease","transitionDuration":"0.3s","transitionDelay":"0s"}],[[[0,"mode-selector-mini"]],{"flexDirection":"row","justifyContent":"space-around","marginTop":"15px","gap":"8px"}],[[[0,"mode-chip-mini"]],{"flex":1,"height":"36px","backgroundColor":"#333333","borderRadius":"18px","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px","display":"flex","alignItems":"center","justifyContent":"center","fontSize":"20px","color":"#ffffff","cursor":"pointer","transitionProperty":"all","transitionTimingFunction":"ease","transitionDuration":"0.3s","transitionDelay":"0s"}],[[[0,"mode-chip-mini"],[0,"selected"]],{"backgroundColor":"#ff6b35","borderTopColor":"#ff8a50","borderRightColor":"#ff8a50","borderBottomColor":"#ff8a50","borderLeftColor":"#ff8a50","color":"#ffffff"}],[[[0,"function-entries-item"]],{"paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","backgroundColor":"#111111","borderBottomWidth":"1px","borderBottomStyle":"solid","borderBottomColor":"#222222"}],[[[0,"function-entries"]],{"flexDirection":"row","flexWrap":"wrap","justifyContent":"space-between","gap":"15px"}],[[[0,"entry-item"]],{"width":"30%","height":"80px","backgroundColor":"#222222","borderRadius":"12px","flexDirection":"column","alignItems":"center","justifyContent":"center","borderTopColor":"#333333","borderRightColor":"#333333","borderBottomColor":"#333333","borderLeftColor":"#333333","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px","cursor":"pointer"}],[[[0,"entry-icon"]],{"fontSize":"24px","marginBottom":"8px"}],[[[0,"entry-text"]],{"fontSize":"14px","color":"#ffffff","textAlign":"center","fontWeight":500}],[[[0,"detail-item"]],{"flexDirection":"row","alignItems":"center","height":"88px","paddingTop":"0","paddingRight":"20px","paddingBottom":"0","paddingLeft":"20px","backgroundColor":"#000000","borderBottomWidth":"1px","borderBottomStyle":"solid","borderBottomColor":"#222222"}],[[[0,"detail-info"]],{"flexDirection":"row","alignItems":"center","flex":1}],[[[0,"detail-icon"]],{"width":"58px","height":"58px","marginRight":"20px","display":"flex","alignItems":"center","justifyContent":"center","borderRadius":"16px","fontSize":"32px","backgroundColor":"#333333","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"detail-icon-system"]],{"backgroundColor":"#607d8b","borderTopColor":"#607d8b","borderRightColor":"#607d8b","borderBottomColor":"#607d8b","borderLeftColor":"#607d8b"}],[[[0,"detail-name"]],{"fontSize":"36px","fontWeight":500,"color":"#ffffff"}],[[[0,"status-summary-item"]],{"paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","alignItems":"center","justifyContent":"center","backgroundColor":"#111111"}],[[[0,"status-summary"]],{"fontSize":"24px","color":"#888888","textAlign":"center"}],[[[0,"pulse-animation"]],{"opacity":1}],[[[0,"pulse-animation-dim"]],{"opacity":0.6}],[[[0,"detail-page"]],{"flexDirection":"column","flex":1,"backgroundColor":"#000000"}],[[[0,"nav-bar"]],{"flexDirection":"row","alignItems":"center","paddingTop":"8px","paddingRight":"16px","paddingBottom":"8px","paddingLeft":"16px","backgroundColor":"#111111","height":"44px","borderBottomWidth":"1px","borderBottomStyle":"solid","borderBottomColor":"#333333"}],[[[0,"back-button"]],{"width":"32px","height":"32px","display":"flex","alignItems":"center","justifyContent":"center","marginRight":"12px"}],[[[0,"back-arrow"]],{"width":"16px","height":"16px","backgroundColor":"#ffffff","clipPath":"polygon(40% 0%,40% 40%,100% 40%,100% 60%,40% 60%,40% 100%,0% 50%)"}],[[[0,"nav-title"]],{"fontSize":"18px","fontWeight":600,"color":"#ffffff","flex":1}],[[[0,"nav-action"]],{"width":"32px","height":"32px","display":"flex","alignItems":"center","justifyContent":"center"}],[[[0,"settings-icon"]],{"width":"16px","height":"16px","backgroundColor":"#ffffff","borderRadius":"2px"}],[[[0,"device-status-panel"]],{"marginTop":"20px","marginRight":"20px","marginBottom":"20px","marginLeft":"20px","backgroundColor":"#111111","borderRadius":"12px","paddingTop":"24px","paddingRight":"24px","paddingBottom":"24px","paddingLeft":"24px","alignItems":"center","borderTopColor":"#222222","borderRightColor":"#222222","borderBottomColor":"#222222","borderLeftColor":"#222222","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"status-visual"]],{"alignItems":"center"}],[[[0,"device-avatar"]],{"width":"80px","height":"80px","borderRadius":"50%","display":"flex","alignItems":"center","justifyContent":"center","marginBottom":"16px","borderTopColor":"#333333","borderRightColor":"#333333","borderBottomColor":"#333333","borderLeftColor":"#333333","borderStyle":"solid","borderTopWidth":"3px","borderRightWidth":"3px","borderBottomWidth":"3px","borderLeftWidth":"3px"}],[[[0,"device-avatar"],[0,"light"]],{"backgroundColor":"#ffc107","borderTopColor":"#ff8f00","borderRightColor":"#ff8f00","borderBottomColor":"#ff8f00","borderLeftColor":"#ff8f00"}],[[[0,"device-avatar"],[0,"ac"]],{"backgroundColor":"#2196f3","borderTopColor":"#1976d2","borderRightColor":"#1976d2","borderBottomColor":"#1976d2","borderLeftColor":"#1976d2"}],[[[0,"device-avatar"],[0,"curtain"]],{"backgroundColor":"#9c27b0","borderTopColor":"#7b1fa2","borderRightColor":"#7b1fa2","borderBottomColor":"#7b1fa2","borderLeftColor":"#7b1fa2"}],[[[0,"device-avatar"],[0,"on"]],{"boxShadow":"0 0 20px rgba(255,255,255,0.2)"}],[[[0,"device-avatar"],[0,"open"]],{"boxShadow":"0 0 20px rgba(255,255,255,0.2)"}],[[[0,"avatar-content"]],{"width":"40px","height":"40px","backgroundColor":"rgba(255,255,255,0.9)","borderRadius":"50%"}],[[[0,"status-label"]],{"fontSize":"20px","fontWeight":600,"color":"#ffffff","marginBottom":"4px"}],[[[0,"status-detail"]],{"fontSize":"14px","color":"#888888"}],[[[0,"quick-controls"]],{"marginTop":"20px","marginRight":"20px","marginBottom":"20px","marginLeft":"20px","alignItems":"center"}],[[[0,"control-button"]],{"width":"100%","height":"52px","borderRadius":"12px","backgroundColor":"#f44336","display":"flex","flexDirection":"row","alignItems":"center","justifyContent":"center","borderStyle":"none"}],[[[0,"control-button"],[0,"active"]],{"backgroundColor":"#4caf50"}],[[[0,"control-icon"]],{"width":"20px","height":"20px","marginRight":"8px"}],[[[0,"power-icon"]],{"backgroundColor":"#ffffff","borderRadius":"50%"}],[[[0,"control-text"]],{"fontSize":"16px","fontWeight":600,"color":"#ffffff"}],[[[0,"swipe-hint"]],{"position":"absolute","bottom":"20px","left":"50%","marginLeft":"-40px","backgroundColor":"rgba(255,255,255,0.1)","borderRadius":"16px","paddingTop":"8px","paddingRight":"16px","paddingBottom":"8px","paddingLeft":"16px"}],[[[0,"hint-text"]],{"fontSize":"12px","color":"#888888"}],[[[0,"settings-modal"]],{"position":"fixed","top":0,"left":0,"width":"100%","height":"100%","backgroundColor":"rgba(0,0,0,0.8)","display":"flex","alignItems":"center","justifyContent":"center"}],[[[0,"modal-content"]],{"width":"90%","maxHeight":"80%","backgroundColor":"#111111","borderRadius":"12px","borderTopColor":"#222222","borderRightColor":"#222222","borderBottomColor":"#222222","borderLeftColor":"#222222","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"modal-header"]],{"flexDirection":"row","justifyContent":"space-between","alignItems":"center","paddingTop":"16px","paddingRight":"20px","paddingBottom":"16px","paddingLeft":"20px","borderBottomWidth":"1px","borderBottomStyle":"solid","borderBottomColor":"#222222"}],[[[0,"modal-title"]],{"fontSize":"18px","fontWeight":600,"color":"#ffffff"}],[[[0,"close-button"]],{"width":"32px","height":"32px","display":"flex","alignItems":"center","justifyContent":"center"}],[[[0,"close-icon"]],{"width":"16px","height":"16px","backgroundColor":"#ffffff","transform":"{\"rotate\":\"45deg\"}"}],[[[0,"modal-body"]],{"paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"settings-group"]],{"flexDirection":"column"}],[[[0,"setting-row"]],{"flexDirection":"row","alignItems":"center","justifyContent":"space-between","marginBottom":"20px"}],[[[0,"setting-label"]],{"fontSize":"16px","color":"#ffffff","flex":1}],[[[0,"temp-controls"]],{"flexDirection":"row","alignItems":"center"}],[[[0,"brightness-controls"]],{"flexDirection":"row","alignItems":"center"}],[[[0,"position-controls"]],{"flexDirection":"row","alignItems":"center"}],[[[0,"temp-button"]],{"width":"32px","height":"32px","backgroundColor":"#333333","borderRadius":"50%","display":"flex","alignItems":"center","justifyContent":"center","marginTop":"0","marginRight":"8px","marginBottom":"0","marginLeft":"8px","fontSize":"18px","color":"#ffffff","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"brightness-button"]],{"width":"32px","height":"32px","backgroundColor":"#333333","borderRadius":"50%","display":"flex","alignItems":"center","justifyContent":"center","marginTop":"0","marginRight":"8px","marginBottom":"0","marginLeft":"8px","fontSize":"18px","color":"#ffffff","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"position-button"]],{"width":"32px","height":"32px","backgroundColor":"#333333","borderRadius":"50%","display":"flex","alignItems":"center","justifyContent":"center","marginTop":"0","marginRight":"8px","marginBottom":"0","marginLeft":"8px","fontSize":"18px","color":"#ffffff","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"temp-display"]],{"fontSize":"16px","fontWeight":600,"color":"#00bcd4","minWidth":"60px","textAlign":"center"}],[[[0,"brightness-display"]],{"fontSize":"16px","fontWeight":600,"color":"#00bcd4","minWidth":"60px","textAlign":"center"}],[[[0,"position-display"]],{"fontSize":"16px","fontWeight":600,"color":"#00bcd4","minWidth":"60px","textAlign":"center"}],[[[0,"mode-controls"]],{"flexDirection":"row","justifyContent":"space-around"}],[[[0,"mode-chip"]],{"paddingTop":"8px","paddingRight":"16px","paddingBottom":"8px","paddingLeft":"16px","backgroundColor":"#333333","borderRadius":"16px","borderTopColor":"#444444","borderRightColor":"#444444","borderBottomColor":"#444444","borderLeftColor":"#444444","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"mode-chip"],[0,"selected"]],{"backgroundColor":"#ff6b35","borderTopColor":"#ff8a50","borderRightColor":"#ff8a50","borderBottomColor":"#ff8a50","borderLeftColor":"#ff8a50"}],[[[0,"chip-text"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"button-text"]],{"fontSize":"18px","color":"#ffffff","fontWeight":600}]]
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
    currentMode: "direct",
    currentView: "main",
    deviceController: null,
    voiceController: null,
    gestureController: null,
    currentTime: '',
    currentDate: '',
    currentScene: 'home',
    devices: {
      light: {
        status: 'off',
        brightness: 50
      },
      airConditioner: {
        status: 'off',
        temperature: 26,
        mode: 'cool'
      },
      curtain: {
        status: 'closed',
        position: 0
      }
    },
    selectedDevice: {
      type: '',
      title: '',
      status: '',
      info: ''
    },
    voiceStatus: {
      isListening: false
    },
    gestureStatus: {
      isEnabled: false
    },
    showSettings: false,
    settingsType: '',
    settingsTitle: '',
    swipeDetector: {
      startX: 0,
      startY: 0,
      startTime: 0
    },
    sliderState: {
      isDragging: false,
      currentSlider: '',
      startX: 0,
      startValue: 0
    }
  },
  onInit() {
    this.deviceController = new _deviceController.default();
    this.voiceController = new _voiceController.default();
    this.gestureController = new _gestureController.default();
    this.updateTime();
    this.updateDeviceStatus();
    setInterval(() => {
      this.updateTime();
    }, 1000);
    console.log('智能家居控制界面初始化完成');
  },
  updateTime() {
    const now = new Date();
    this.currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    this.currentDate = now.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
      weekday: 'short'
    });
  },
  // 场景模式控制
  setScene(scene) {
    this.currentScene = scene;
    console.log('Setting scene to:', scene);

    // 根据场景自动调整设备状态
    switch (scene) {
      case 'home':
        this.devices.light.status = 'on';
        this.devices.light.brightness = 70;
        this.devices.airConditioner.status = 'on';
        this.devices.airConditioner.temperature = 24;
        this.devices.curtain.status = 'open';
        this.devices.curtain.position = 50;
        break;
      case 'sleep':
        this.devices.light.status = 'on';
        this.devices.light.brightness = 20;
        this.devices.airConditioner.status = 'on';
        this.devices.airConditioner.temperature = 22;
        this.devices.curtain.status = 'closed';
        this.devices.curtain.position = 0;
        break;
      case 'away':
        this.devices.light.status = 'off';
        this.devices.airConditioner.status = 'off';
        this.devices.curtain.status = 'closed';
        this.devices.curtain.position = 0;
        break;
      case 'party':
        this.devices.light.status = 'on';
        this.devices.light.brightness = 100;
        this.devices.airConditioner.status = 'on';
        this.devices.airConditioner.temperature = 20;
        this.devices.curtain.status = 'open';
        this.devices.curtain.position = 100;
        break;
    }

    // 触发设备状态更新
    this.updateDeviceStates();
  },
  updateDeviceStates() {
    // 这里可以添加实际的设备控制逻辑
    console.log('Device states updated:', this.devices);
  },
  getModeText(mode) {
    const modeMap = {
      'direct': '触控',
      'voice': '语音',
      'gesture': '手势',
      'cool': '制冷',
      'heat': '制热',
      'auto': '自动',
      'fan': '送风'
    };
    return modeMap[mode] || mode;
  },
  // 显示设备控制界面
  showDeviceControl(deviceType) {
    this.currentView = 'device';
    switch (deviceType) {
      case 'light':
        this.selectedDevice = {
          type: 'light',
          title: '灯光',
          status: this.devices.light.status,
          info: this.devices.light.status === 'on' ? `亮度 ${this.devices.light.brightness}%` : ''
        };
        break;
      case 'ac':
        this.selectedDevice = {
          type: 'ac',
          title: '空调',
          status: this.devices.airConditioner.status,
          info: this.devices.airConditioner.status === 'on' ? `${this.devices.airConditioner.temperature}°C · ${this.getModeText(this.devices.airConditioner.mode)}` : ''
        };
        break;
      case 'curtain':
        this.selectedDevice = {
          type: 'curtain',
          title: '窗帘',
          status: this.devices.curtain.status,
          info: this.devices.curtain.status === 'open' ? `开启 ${this.devices.curtain.position}%` : ''
        };
        break;
    }
  },
  // 返回主界面
  showMainView() {
    this.currentView = 'main';
  },
  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'on': 'ON',
      'off': 'OFF',
      'open': 'OPEN',
      'close': 'CLOSE',
      'closed': 'CLOSE'
    };
    return statusMap[status] || status;
  },
  // 获取切换按钮文本
  getToggleText(status) {
    const toggleMap = {
      'on': '关闭',
      'off': '开启',
      'open': '关闭',
      'close': '开启',
      'closed': '开启'
    };
    return toggleMap[status] || '切换';
  },
  // 切换选中设备状态
  toggleSelectedDevice() {
    switch (this.selectedDevice.type) {
      case 'light':
        this.toggleLight();
        break;
      case 'ac':
        this.toggleAC();
        break;
      case 'curtain':
        this.toggleCurtain();
        break;
    }
    // 更新选中设备信息
    this.showDeviceControl(this.selectedDevice.type);
  },
  // 显示设备设置
  showDeviceSettings() {
    switch (this.selectedDevice.type) {
      case 'light':
        this.showLightSettings();
        break;
      case 'ac':
        this.showACSettings();
        break;
      case 'curtain':
        this.showCurtainSettings();
        break;
    }
  },
  switchMode(mode) {
    this.currentMode = mode;
    console.log('切换到控制模式:', mode);
  },
  // 设备开关切换
  toggleLight() {
    const newStatus = this.devices.light.status === 'on' ? 'off' : 'on';
    this.deviceController.controlLight(newStatus);
    this.updateDeviceStatus();
  },
  toggleAC() {
    const newStatus = this.devices.airConditioner.status === 'on' ? 'off' : 'on';
    this.deviceController.controlAirConditioner(newStatus);
    this.updateDeviceStatus();
  },
  toggleCurtain() {
    const newStatus = this.devices.curtain.status === 'open' ? 'close' : 'open';
    this.deviceController.controlCurtain(newStatus);
    this.updateDeviceStatus();
  },
  // 显示设置界面
  showLightSettings() {
    this.settingsType = 'light';
    this.settingsTitle = '灯光设置';
    this.showSettings = true;
  },
  showACSettings() {
    this.settingsType = 'ac';
    this.settingsTitle = '空调设置';
    this.showSettings = true;
  },
  showCurtainSettings() {
    this.settingsType = 'curtain';
    this.settingsTitle = '窗帘设置';
    this.showSettings = true;
  },
  hideSettings() {
    this.showSettings = false;
  },
  stopPropagation() {
    // 阻止事件冒泡
  },
  // 空调设置
  adjustTemp(delta) {
    const newTemp = Math.max(16, Math.min(30, this.devices.airConditioner.temperature + delta));
    this.deviceController.controlAirConditioner('setTemperature', {
      temperature: newTemp
    });
    this.updateDeviceStatus();
  },
  setACMode(mode) {
    this.deviceController.controlAirConditioner('setMode', {
      mode: mode
    });
    this.updateDeviceStatus();
  },
  // 灯光设置
  adjustBrightness(delta) {
    const newBrightness = Math.max(0, Math.min(100, this.devices.light.brightness + delta));
    this.deviceController.controlLight('setBrightness', {
      brightness: newBrightness
    });
    this.updateDeviceStatus();
  },
  // 窗帘设置
  adjustPosition(delta) {
    const newPosition = Math.max(0, Math.min(100, this.devices.curtain.position + delta));
    this.deviceController.controlCurtain('setPosition', {
      position: newPosition
    });
    this.updateDeviceStatus();
  },
  // 语音控制
  toggleVoiceListening() {
    if (this.voiceStatus.isListening) {
      this.voiceController.stopListening();
      this.voiceStatus.isListening = false;
    } else {
      this.voiceController.startListening();
      this.voiceStatus.isListening = true;
    }
  },
  testVoice(command) {
    const result = this.voiceController.simulateVoiceRecognition(command);
    this.updateDeviceStatus();
    console.log('语音测试结果:', result);
  },
  // 手势控制
  toggleGestureRecognition() {
    if (this.gestureStatus.isEnabled) {
      this.gestureController.disableGestureRecognition();
      this.gestureStatus.isEnabled = false;
    } else {
      this.gestureController.enableGestureRecognition();
      this.gestureStatus.isEnabled = true;
    }
  },
  testGesture(gestureType) {
    const result = this.gestureController.simulateGesture(gestureType);
    this.updateDeviceStatus();
    console.log('手势测试结果:', result);
  },
  // 更新设备状态显示
  updateDeviceStatus() {
    const status = this.deviceController.getAllDevicesStatus();
    this.devices = status.devices;
  },
  // 滑块控制方法
  startSlider(type, event) {
    this.sliderState.isDragging = true;
    this.sliderState.currentSlider = type;
    this.sliderState.startX = event.touches[0].pageX;
    switch (type) {
      case 'brightness':
        this.sliderState.startValue = this.devices.light.brightness;
        break;
      case 'temperature':
        this.sliderState.startValue = this.devices.airConditioner.temperature;
        break;
      case 'position':
        this.sliderState.startValue = this.devices.curtain.position;
        break;
    }
  },
  moveSlider(type, event) {
    if (!this.sliderState.isDragging || this.sliderState.currentSlider !== type) return;
    const currentX = event.touches[0].pageX;
    const deltaX = currentX - this.sliderState.startX;
    const sliderWidth = 280; // 滑块轨道宽度
    const deltaPercent = deltaX / sliderWidth * 100;
    let newValue = this.sliderState.startValue + deltaPercent;
    switch (type) {
      case 'brightness':
        newValue = Math.max(0, Math.min(100, newValue));
        this.deviceController.controlLight('setBrightness', {
          brightness: Math.round(newValue)
        });
        break;
      case 'temperature':
        newValue = Math.max(16, Math.min(30, this.sliderState.startValue + deltaPercent * 14 / 100));
        this.deviceController.controlAirConditioner('setTemperature', {
          temperature: Math.round(newValue)
        });
        break;
      case 'position':
        newValue = Math.max(0, Math.min(100, newValue));
        this.deviceController.controlCurtain('setPosition', {
          position: Math.round(newValue)
        });
        break;
    }
    this.updateDeviceStatus();
  },
  endSlider() {
    this.sliderState.isDragging = false;
    this.sliderState.currentSlider = '';
  },
  // 页面跳转方法
  goToVoice() {
    _system.default.push({
      uri: '/pages/voice/voice'
    });
  },
  goToGesture() {
    _system.default.push({
      uri: '/pages/gesture/gesture'
    });
  },
  goToHealth() {
    _system.default.push({
      uri: '/pages/health/health'
    });
  },
  goToMultimodal() {
    _system.default.push({
      uri: '/pages/multimodal/multimodal'
    });
  },
  goToSettings() {
    _system.default.push({
      uri: '/pages/settings/settings'
    });
  },
  // 获取状态摘要
  getStatusSummary() {
    const activeDevices = [];
    if (this.devices.light.status === 'on') {
      activeDevices.push(`灯光 ${this.devices.light.brightness}%`);
    }
    if (this.devices.airConditioner.status === 'on') {
      activeDevices.push(`空调 ${this.devices.airConditioner.temperature}°C`);
    }
    if (this.devices.curtain.status === 'open') {
      activeDevices.push(`窗帘 ${this.devices.curtain.position}%`);
    }
    if (activeDevices.length === 0) {
      return '所有设备已关闭';
    }
    return `已开启: ${activeDevices.join(' · ')}`;
  },
  // 手势处理函数
  handleTouchStart(event) {
    const touch = event.touches[0];
    this.swipeDetector.startX = touch.pageX;
    this.swipeDetector.startY = touch.pageY;
    this.swipeDetector.startTime = Date.now();
  },
  handleTouchEnd(event) {
    const touch = event.changedTouches[0];
    const endX = touch.pageX;
    const endY = touch.pageY;
    const endTime = Date.now();
    const deltaX = endX - this.swipeDetector.startX;
    const deltaY = endY - this.swipeDetector.startY;
    const deltaTime = endTime - this.swipeDetector.startTime;
    const distance = Math.abs(deltaX);
    const velocity = distance / deltaTime;

    // 检查是否为有效滑动手势
    if (distance > 50 && velocity > 0.3 && Math.abs(deltaY) < Math.abs(deltaX)) {
      if (deltaX > 0) {
        this.handleSwipeRight();
      } else {
        this.handleSwipeLeft();
      }
    }
  },
  handleSwipeLeft() {
    console.log('Left swipe detected');
    if (this.currentView === 'device') {
      // 如果在设备详情页，返回主界面
      this.showMainView();
    } else if (this.currentView === 'main') {
      // 主界面左滑可以切换到下一个模式
      const modes = ['direct', 'voice', 'gesture'];
      const currentIndex = modes.indexOf(this.currentMode);
      const nextIndex = (currentIndex + 1) % modes.length;
      this.switchMode(modes[nextIndex]);
    }
  },
  handleSwipeRight() {
    console.log('Right swipe detected');
    if (this.currentView === 'main') {
      // 主界面右滑可以切换到上一个模式
      const modes = ['direct', 'voice', 'gesture'];
      const currentIndex = modes.indexOf(this.currentMode);
      const prevIndex = (currentIndex - 1 + modes.length) % modes.length;
      this.switchMode(modes[prevIndex]);
    }
  },
  handleDetailSwipe() {
    console.log('Left swipe detected on detail page');
    // 详情页左滑返回主界面
    this.showMainView();
  },
  goToVoice() {
    _system.default.push({
      uri: "/pages/voice"
    });
  },
  goToGesture() {
    _system.default.push({
      uri: "/pages/gesture"
    });
  },
  goToHealth() {
    _system.default.push({
      uri: "/pages/health"
    });
  },
  goToMultimodal() {
    _system.default.push({
      uri: "/pages/multimodal"
    });
  },
  goToSettings() {
    _system.default.push({
      uri: "/pages/settings"
    });
  },
  routeDetail() {
    _system.default.push({
      uri: "/pages/detail"
    });
  },
  getStatusSummary() {
    const onCount = [this.devices.light.status === 'on', this.devices.airConditioner.status === 'on', this.devices.curtain.status === 'open'].filter(Boolean).length;
    if (onCount === 0) {
      return "所有设备已关闭";
    } else if (onCount === 3) {
      return "所有设备已开启";
    } else {
      return `${onCount}个设备已开启`;
    }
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
"__opts__":{"classList":["w-full","h-full","bg-gradient"]}}, [aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.currentView==="main"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["main-page"]}}, [aiot.__ce__("list", {"__vm__":_vm_,
"__opts__":{"classList":["main-list"]}}, [aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["modern-header"],
"type":"title"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["time-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["current-time"],
"value":function() { return _vm_.currentTime }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["date-text"],
"value":function() { return _vm_.currentDate }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-indicators"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["battery-indicator"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["battery-icon"],
"value":"🔋"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["battery-text"],
"value":"85%"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["connection-indicator"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["wifi-icon"],
"value":"📶"}}, [])])])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["app-title"],
"value":"智能家居控制中心"}}, [])]),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["scene-modes"],
"type":"scene"}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"场景模式"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["scene-grid"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("scene-card " + (_vm_.currentScene==="home"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScene("home", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-icon"],
"value":"🏠"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-name"],
"value":"居家"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("scene-card " + (_vm_.currentScene==="sleep"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScene("sleep", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-icon"],
"value":"🌙"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-name"],
"value":"睡眠"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("scene-card " + (_vm_.currentScene==="away"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScene("away", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-icon"],
"value":"🚪"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-name"],
"value":"外出"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("scene-card " + (_vm_.currentScene==="party"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScene("party", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-icon"],
"value":"🎉"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scene-name"],
"value":"聚会"}}, [])])])]),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["device-cards"],
"type":"device"}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"设备控制"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["cards-container"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-card " + (_vm_.devices.light.status==="on"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.showDeviceControl("light", evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-icon","light-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"💡"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-toggle " + (_vm_.devices.light.status==="on"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleLight(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["toggle-handle"]}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-name"],
"value":"智能灯光"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-status"],
"value":function() { return _vm_.devices.light.status==="on"?_vm_.devices.light.brightness+"% \u4EAE\u5EA6":"\u5DF2\u5173\u95ED" }}}, [])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.devices.light.status==="on"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-progress"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["progress-bar"],
"style":function() {
        return $translateStyle$("width: " + (_vm_.devices.light.brightness) + "%")
      }}}, [])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-card " + (_vm_.devices.airConditioner.status==="on"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.showDeviceControl("ac", evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-icon","ac-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"❄️"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-toggle " + (_vm_.devices.airConditioner.status==="on"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleAC(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["toggle-handle"]}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-name"],
"value":"智能空调"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-status"],
"value":function() { return _vm_.devices.airConditioner.status==="on"?_vm_.devices.airConditioner.temperature+"\xB0C \xB7 "+_vm_.getModeText(_vm_.devices.airConditioner.mode):"\u5DF2\u5173\u95ED" }}}, [])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.devices.airConditioner.status==="on"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-indicator"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("temp-indicator " + (_vm_.devices.airConditioner.mode))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["temp-text"],
"value":function() { return (_vm_.devices.airConditioner.temperature) + "°" }}}, [])])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-card " + (_vm_.devices.curtain.status==="open"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.showDeviceControl("curtain", evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-icon","curtain-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🪟"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-toggle " + (_vm_.devices.curtain.status==="open"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleCurtain(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["toggle-handle"]}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-name"],
"value":"智能窗帘"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-status"],
"value":function() { return _vm_.devices.curtain.status==="open"?"\u5F00\u542F "+_vm_.devices.curtain.position+"%":"\u5DF2\u5173\u95ED" }}}, [])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.devices.curtain.status==="open"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["card-progress"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["progress-bar"],
"style":function() {
        return $translateStyle$("width: " + (_vm_.devices.curtain.position) + "%")
      }}}, [])])]
        })])])]),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["divider-item"],
"type":"divider"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["divider-line"]}}, [])]),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["control-mode-item"],
"type":"control-mode"}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"控制模式"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["mode-selector"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-option " + (_vm_.currentMode==="direct"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.switchMode("direct", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["mode-text"],
"value":"直接"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-option " + (_vm_.currentMode==="voice"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.switchMode("voice", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["mode-text"],
"value":"语音"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-option " + (_vm_.currentMode==="gesture"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.switchMode("gesture", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["mode-text"],
"value":"手势"}}, [])])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.currentMode==="voice"); }}}, function(){
          return [aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["voice-control-item"],
"type":"voice-control"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["voice-interface"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("voice-status " + (_vm_.voiceStatus.isListening?"listening":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["voice-icon"],
"value":"🎤"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["voice-text"],
"value":function() { return _vm_.voiceStatus.isListening?"\u6B63\u5728\u76D1\u542C...":"\u70B9\u51FB\u5F00\u59CB\u8BED\u97F3\u63A7\u5236" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("voice-button " + (_vm_.voiceStatus.isListening?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleVoiceListening(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["voice-btn-text"],
"value":function() { return _vm_.voiceStatus.isListening?"\u505C\u6B62":"\u5F00\u59CB" }}}, [])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.currentMode==="gesture"); }}}, function(){
          return [aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-control-item"],
"type":"gesture-control"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-interface"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("gesture-status " + (_vm_.gestureStatus.isEnabled?"enabled":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-icon"],
"value":"👋"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-text"],
"value":function() { return _vm_.gestureStatus.isEnabled?"\u624B\u52BF\u8BC6\u522B\u5DF2\u5F00\u542F":"\u70B9\u51FB\u542F\u7528\u624B\u52BF\u63A7\u5236" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("gesture-button " + (_vm_.gestureStatus.isEnabled?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleGestureRecognition(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-btn-text"],
"value":function() { return _vm_.gestureStatus.isEnabled?"\u505C\u6B62":"\u5F00\u59CB" }}}, [])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.currentMode==="direct"); }}}, function(){
          return [aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["manual-control-item"],
"type":"manual-control"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["manual-control-panel"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"手动控制"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["control-label"],
"value":"💡 灯光"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("toggle-switch " + (_vm_.devices.light.status==="on"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleLight(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["switch-handle"]}}, [])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.devices.light.status==="on"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-container"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["slider-label"],
"value":function() { return "亮度: " + (_vm_.devices.light.brightness) + "%" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-track"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-progress"],
"style":function() {
        return $translateStyle$("width: " + (_vm_.devices.light.brightness) + "%")
      }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-thumb"],
"style":function() {
        return $translateStyle$("left: " + (_vm_.devices.light.brightness) + "%")
      },
"events":{"touchstart":function(evt) { return _vm_.startSlider("brightness", _vm_.$event, evt) },
"touchmove":function(evt) { return _vm_.moveSlider("brightness", _vm_.$event, evt) },
"touchend":function(evt) { return _vm_.endSlider(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-buttons"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-btn"],
"events":{"click":function(evt) { return _vm_.adjustBrightness(-10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"-"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-btn"],
"events":{"click":function(evt) { return _vm_.adjustBrightness(10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"+"}}, [])])])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["control-label"],
"value":"❄️ 空调"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("toggle-switch " + (_vm_.devices.airConditioner.status==="on"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleAC(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["switch-handle"]}}, [])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.devices.airConditioner.status==="on"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-container"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["slider-label"],
"value":function() { return "温度: " + (_vm_.devices.airConditioner.temperature) + "°C" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-track"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-progress"],
"style":function() {
        return $translateStyle$("width: " + ((_vm_.devices.airConditioner.temperature-16)*100/14) + "%")
      }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-thumb"],
"style":function() {
        return $translateStyle$("left: " + ((_vm_.devices.airConditioner.temperature-16)*100/14) + "%")
      },
"events":{"touchstart":function(evt) { return _vm_.startSlider("temperature", _vm_.$event, evt) },
"touchmove":function(evt) { return _vm_.moveSlider("temperature", _vm_.$event, evt) },
"touchend":function(evt) { return _vm_.endSlider(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-buttons"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-btn"],
"events":{"click":function(evt) { return _vm_.adjustTemp(-1, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"-"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-btn"],
"events":{"click":function(evt) { return _vm_.adjustTemp(1, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"+"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["mode-selector-mini"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-chip-mini " + (_vm_.devices.airConditioner.mode==="cool"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setACMode("cool", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"制冷"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-chip-mini " + (_vm_.devices.airConditioner.mode==="heat"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setACMode("heat", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"制热"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-chip-mini " + (_vm_.devices.airConditioner.mode==="auto"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setACMode("auto", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"自动"}}, [])])])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["control-label"],
"value":"🏠 窗帘"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("toggle-switch " + (_vm_.devices.curtain.status==="open"?"on":"off"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleCurtain(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["switch-handle"]}}, [])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.devices.curtain.status==="open"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-container"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["slider-label"],
"value":function() { return "开启度: " + (_vm_.devices.curtain.position) + "%" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-track"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-progress"],
"style":function() {
        return $translateStyle$("width: " + (_vm_.devices.curtain.position) + "%")
      }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-thumb"],
"style":function() {
        return $translateStyle$("left: " + (_vm_.devices.curtain.position) + "%")
      },
"events":{"touchstart":function(evt) { return _vm_.startSlider("position", _vm_.$event, evt) },
"touchmove":function(evt) { return _vm_.moveSlider("position", _vm_.$event, evt) },
"touchend":function(evt) { return _vm_.endSlider(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-buttons"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-btn"],
"events":{"click":function(evt) { return _vm_.adjustPosition(-10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"-"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["slider-btn"],
"events":{"click":function(evt) { return _vm_.adjustPosition(10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"value":"+"}}, [])])])])]
        })])])])]
        }),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["divider-item"],
"type":"divider"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["divider-line"]}}, [])]),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["function-entries-item"],
"type":"function"}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["function-entries"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["entry-item"],
"events":{"click":function(evt) { return _vm_.goToVoice(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-icon"],
"value":"🎤"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-text"],
"value":"语音控制"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["entry-item"],
"events":{"click":function(evt) { return _vm_.goToGesture(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-icon"],
"value":"👋"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-text"],
"value":"手势设置"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["entry-item"],
"events":{"click":function(evt) { return _vm_.goToHealth(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-icon"],
"value":"❤️"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-text"],
"value":"健康监测"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["entry-item"],
"events":{"click":function(evt) { return _vm_.goToMultimodal(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-icon"],
"value":"🔄"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-text"],
"value":"多模态管理"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["entry-item"],
"events":{"click":function(evt) { return _vm_.goToSettings(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-icon"],
"value":"⚙️"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["entry-text"],
"value":"设置"}}, [])])])]),
aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"classList":["status-summary-item"],
"type":"status"}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-summary"],
"value":function() { return _vm_.getStatusSummary() }}}, [])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.currentView==="device"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["detail-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["nav-bar"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-button"],
"events":{"click":function(evt) { return _vm_.showMainView(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-arrow"]}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["nav-title"],
"value":function() { return _vm_.selectedDevice.title }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["nav-action"],
"events":{"click":function(evt) { return _vm_.showDeviceSettings(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-icon"]}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-status-panel"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-visual"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("device-avatar " + (_vm_.selectedDevice.type) + " " + (_vm_.selectedDevice.status))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["avatar-content"]}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":function() { return _vm_.getStatusText(_vm_.selectedDevice.status) }}}, []),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.selectedDevice.info); }}}, function(){
          return [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-detail"],
"value":function() { return _vm_.selectedDevice.info }}}, [])]
        })])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["quick-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("control-button primary " + (_vm_.selectedDevice.status==="on"||_vm_.selectedDevice.status==="open"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleSelectedDevice(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-icon","power-icon"]}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["control-text"],
"value":function() { return _vm_.getToggleText(_vm_.selectedDevice.status) }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["swipe-hint"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["hint-text"],
"value":"← 滑动返回"}}, [])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showSettings); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-modal"],
"events":{"click":function(evt) { return _vm_.hideSettings(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-content"],
"events":{"click":function(evt) { return _vm_.stopPropagation(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["modal-title"],
"value":function() { return _vm_.settingsTitle }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-button"],
"events":{"click":function(evt) { return _vm_.hideSettings(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-icon"]}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-body"]}}, [aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.settingsType==="ac"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"温度调节"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["temp-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["temp-button"],
"events":{"click":function(evt) { return _vm_.adjustTemp(-1, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["button-text"],
"value":"-"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["temp-display"],
"value":function() { return (_vm_.devices.airConditioner.temperature) + "°C" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["temp-button"],
"events":{"click":function(evt) { return _vm_.adjustTemp(1, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["button-text"],
"value":"+"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"运行模式"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["mode-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-chip " + (_vm_.devices.airConditioner.mode==="cool"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setACMode("cool", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["chip-text"],
"value":"制冷"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-chip " + (_vm_.devices.airConditioner.mode==="heat"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setACMode("heat", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["chip-text"],
"value":"制热"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mode-chip " + (_vm_.devices.airConditioner.mode==="auto"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setACMode("auto", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["chip-text"],
"value":"自动"}}, [])])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.settingsType==="light"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"亮度调节"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["brightness-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["brightness-button"],
"events":{"click":function(evt) { return _vm_.adjustBrightness(-10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["button-text"],
"value":"-"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["brightness-display"],
"value":function() { return (_vm_.devices.light.brightness) + "%" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["brightness-button"],
"events":{"click":function(evt) { return _vm_.adjustBrightness(10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["button-text"],
"value":"+"}}, [])])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.settingsType==="curtain"); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"位置调节"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["position-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["position-button"],
"events":{"click":function(evt) { return _vm_.adjustPosition(-10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["button-text"],
"value":"-"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["position-display"],
"value":function() { return (_vm_.devices.curtain.position) + "%" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["position-button"],
"events":{"click":function(evt) { return _vm_.adjustPosition(10, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["button-text"],
"value":"+"}}, [])])])])])]
        })])])])]
        })])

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
//# sourceMappingURL=index.js.map