"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _system = _interopRequireDefault($app_require$("@app-module/system.bluetooth"));
var _system2 = _interopRequireDefault($app_require$("@app-module/system.sensor"));
var _system3 = _interopRequireDefault($app_require$("@app-module/system.device"));
var _system4 = _interopRequireDefault($app_require$("@app-module/system.storage"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), !0).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); } /**
 * 蓝牙通信服务模块
 * 基于Vela快应用开发规范实现的蓝牙通信功能
 * 支持传感器数据采集和实时传输
 */ // 导入Vela系统模块
// BLE服务和特征值UUID定义
const BLE_SERVICES = {
  SENSOR_SERVICE: '6E400001-B5A3-F393-E0A9-E50E24DCCA9E',
  AUDIO_SERVICE: '6E400002-B5A3-F393-E0A9-E50E24DCCA9E',
  DEVICE_INFO_SERVICE: '180A',
  BATTERY_SERVICE: '180F',
  HEART_RATE_SERVICE: '180D'
};
const BLE_CHARACTERISTICS = {
  ACCELEROMETER_DATA: '6E400003-B5A3-F393-E0A9-E50E24DCCA9E',
  GYROSCOPE_DATA: '6E400004-B5A3-F393-E0A9-E50E24DCCA9E',
  AUDIO_DATA: '6E400005-B5A3-F393-E0A9-E50E24DCCA9E',
  AUDIO_CONTROL: '6E400006-B5A3-F393-E0A9-E50E24DCCA9E',
  HEART_RATE_DATA: '2A37',
  BATTERY_LEVEL: '2A19',
  DEVICE_NAME: '2A00',
  SENSOR_CONFIG: '6E400007-B5A3-F393-E0A9-E50E24DCCA9E'
};

/**
 * 蓝牙通信服务类
 */
class BluetoothService {
  constructor() {
    this.isConnected = false;
    this.connectedDevice = null;
    this.sensorDataBuffer = [];
    this.audioDataBuffer = [];
    this.transmissionInterval = null;
    this.callbacks = {
      onConnected: null,
      onDisconnected: null,
      onDataSent: null,
      onError: null
    };

    // 传感器配置
    this.sensorConfig = {
      accelerometerEnabled: true,
      gyroscopeEnabled: true,
      microphoneEnabled: false,
      heartRateEnabled: true,
      samplingRate: 50,
      // 50Hz
      dataTransmissionRate: 10,
      // 10Hz
      bufferSize: 100,
      enableDataCompression: false
    };
    this.init();
  }

  /**
   * 初始化蓝牙服务
   */
  init() {
    try {
      // 检查蓝牙支持
      this.checkBluetoothSupport();

      // 初始化传感器
      this.initializeSensors();

      // 加载配置
      this.loadConfiguration();
      console.log('蓝牙服务初始化完成');
    } catch (error) {
      console.error('蓝牙服务初始化失败:', error);
      this.handleError('INIT_FAILED', error.message);
    }
  }

  /**
   * 检查蓝牙支持
   */
  checkBluetoothSupport() {
    try {
      // 在Vela环境中检查蓝牙模块
      if (!_system.default) {
        throw new Error('蓝牙模块不可用');
      }
      console.log('蓝牙模块检查通过');
    } catch (error) {
      console.error('蓝牙支持检查失败:', error);
      throw error;
    }
  }

  /**
   * 初始化传感器
   */
  initializeSensors() {
    try {
      // 初始化加速度计
      if (this.sensorConfig.accelerometerEnabled) {
        this.initAccelerometer();
      }

      // 初始化陀螺仪
      if (this.sensorConfig.gyroscopeEnabled) {
        this.initGyroscope();
      }

      // 初始化心率传感器
      if (this.sensorConfig.heartRateEnabled) {
        this.initHeartRateSensor();
      }
      console.log('传感器初始化完成');
    } catch (error) {
      console.error('传感器初始化失败:', error);
    }
  }

  /**
   * 初始化加速度计
   */
  initAccelerometer() {
    try {
      // 在Vela环境中，传感器API可能不完全支持
      // 使用模拟数据进行开发测试
      console.log('加速度计初始化（模拟模式）');

      // 模拟加速度计数据生成
      this.startAccelerometerSimulation();
    } catch (error) {
      console.error('加速度计初始化失败:', error);
    }
  }

  /**
   * 初始化陀螺仪
   */
  initGyroscope() {
    try {
      console.log('陀螺仪初始化（模拟模式）');
      this.startGyroscopeSimulation();
    } catch (error) {
      console.error('陀螺仪初始化失败:', error);
    }
  }

  /**
   * 初始化心率传感器
   */
  initHeartRateSensor() {
    try {
      console.log('心率传感器初始化（模拟模式）');
      this.startHeartRateSimulation();
    } catch (error) {
      console.error('心率传感器初始化失败:', error);
    }
  }

  /**
   * 开始广播蓝牙服务
   */
  startAdvertising() {
    try {
      // 在实际Vela环境中实现BLE广播
      // 当前使用模拟实现
      console.log('开始BLE广播');
      const advertisingData = {
        localName: 'SmartBand-9Pro',
        serviceUuids: [BLE_SERVICES.SENSOR_SERVICE],
        manufacturerData: this.createManufacturerData()
      };

      // 模拟广播开始
      setTimeout(() => {
        console.log('BLE广播已启动');
        this.isAdvertising = true;
      }, 1000);
    } catch (error) {
      console.error('启动广播失败:', error);
      this.handleError('ADVERTISING_FAILED', error.message);
    }
  }

  /**
   * 创建制造商数据
   */
  createManufacturerData() {
    const data = new Uint8Array(8);
    data[0] = 0x4C; // 小米公司ID低字节
    data[1] = 0x00; // 小米公司ID高字节
    data[2] = 0x01; // 设备类型：手环
    data[3] = 0x02; // 固件版本
    data[4] = this.getBatteryLevel(); // 电池电量
    data[5] = this.getConnectionStatus(); // 连接状态
    data[6] = 0x00; // 保留字节
    data[7] = 0x00; // 保留字节
    return data.buffer;
  }

  /**
   * 处理设备连接
   */
  onDeviceConnected(device) {
    try {
      this.isConnected = true;
      this.connectedDevice = device;
      console.log('设备已连接:', device.deviceId);

      // 开始数据传输
      this.startDataTransmission();

      // 触发连接回调
      if (this.callbacks.onConnected) {
        this.callbacks.onConnected(device);
      }
    } catch (error) {
      console.error('处理设备连接失败:', error);
      this.handleError('CONNECTION_HANDLING_FAILED', error.message);
    }
  }

  /**
   * 处理设备断开
   */
  onDeviceDisconnected(device) {
    try {
      this.isConnected = false;
      this.connectedDevice = null;
      console.log('设备已断开:', device.deviceId);

      // 停止数据传输
      this.stopDataTransmission();

      // 触发断开回调
      if (this.callbacks.onDisconnected) {
        this.callbacks.onDisconnected(device);
      }
    } catch (error) {
      console.error('处理设备断开失败:', error);
    }
  }

  /**
   * 开始数据传输
   */
  startDataTransmission() {
    if (this.transmissionInterval) {
      clearInterval(this.transmissionInterval);
    }
    const interval = 1000 / this.sensorConfig.dataTransmissionRate;
    this.transmissionInterval = setInterval(() => {
      this.transmitSensorData();
    }, interval);
    console.log(`数据传输已启动，频率: ${this.sensorConfig.dataTransmissionRate}Hz`);
  }

  /**
   * 停止数据传输
   */
  stopDataTransmission() {
    if (this.transmissionInterval) {
      clearInterval(this.transmissionInterval);
      this.transmissionInterval = null;
    }
    console.log('数据传输已停止');
  }

  /**
   * 传输传感器数据
   */
  transmitSensorData() {
    try {
      if (!this.isConnected || !this.connectedDevice) {
        return;
      }

      // 创建数据包
      const dataPacket = this.createSensorDataPacket();

      // 发送数据
      this.sendDataPacket(dataPacket);
    } catch (error) {
      console.error('传输传感器数据失败:', error);
      this.handleError('DATA_TRANSMISSION_FAILED', error.message);
    }
  }

  /**
   * 创建传感器数据包
   */
  createSensorDataPacket() {
    const timestamp = Date.now();
    const packet = {
      deviceId: this.getDeviceId(),
      packetId: timestamp,
      sequenceNumber: this.getNextSequenceNumber(),
      timestamp: timestamp,
      batteryLevel: this.getBatteryLevel(),
      checksum: ''
    };

    // 添加传感器数据
    if (this.sensorConfig.accelerometerEnabled && this.sensorDataBuffer.length > 0) {
      packet.accelerometer = this.getLatestAccelerometerData();
    }
    if (this.sensorConfig.gyroscopeEnabled && this.sensorDataBuffer.length > 0) {
      packet.gyroscope = this.getLatestGyroscopeData();
    }
    if (this.sensorConfig.heartRateEnabled) {
      packet.heartRate = this.getLatestHeartRateData();
    }

    // 计算校验和
    packet.checksum = this.calculateChecksum(packet);
    return packet;
  }

  /**
   * 发送数据包
   */
  sendDataPacket(packet) {
    try {
      // 将数据包转换为二进制格式
      const binaryData = this.serializeDataPacket(packet);

      // 发送到对应的特征值
      if (packet.accelerometer) {
        this.sendToCharacteristic(BLE_CHARACTERISTICS.ACCELEROMETER_DATA, binaryData.accelerometer);
      }
      if (packet.gyroscope) {
        this.sendToCharacteristic(BLE_CHARACTERISTICS.GYROSCOPE_DATA, binaryData.gyroscope);
      }
      if (packet.heartRate) {
        this.sendToCharacteristic(BLE_CHARACTERISTICS.HEART_RATE_DATA, binaryData.heartRate);
      }

      // 触发数据发送回调
      if (this.callbacks.onDataSent) {
        this.callbacks.onDataSent(packet);
      }
    } catch (error) {
      console.error('发送数据包失败:', error);
      this.handleError('PACKET_SEND_FAILED', error.message);
    }
  }

  /**
   * 序列化数据包
   */
  serializeDataPacket(packet) {
    const result = {};

    // 序列化加速度计数据
    if (packet.accelerometer) {
      const buffer = new ArrayBuffer(18);
      const view = new DataView(buffer);
      view.setFloat32(0, packet.accelerometer.acceleration.x, true);
      view.setFloat32(4, packet.accelerometer.acceleration.y, true);
      view.setFloat32(8, packet.accelerometer.acceleration.z, true);
      view.setUint16(12, packet.accelerometer.sampleRate, true);
      view.setUint32(14, packet.sequenceNumber, true);
      result.accelerometer = buffer;
    }

    // 序列化陀螺仪数据
    if (packet.gyroscope) {
      const buffer = new ArrayBuffer(18);
      const view = new DataView(buffer);
      view.setFloat32(0, packet.gyroscope.angularVelocity.x, true);
      view.setFloat32(4, packet.gyroscope.angularVelocity.y, true);
      view.setFloat32(8, packet.gyroscope.angularVelocity.z, true);
      view.setUint16(12, packet.gyroscope.sampleRate, true);
      view.setUint32(14, packet.sequenceNumber, true);
      result.gyroscope = buffer;
    }

    // 序列化心率数据
    if (packet.heartRate) {
      const buffer = new ArrayBuffer(10);
      const view = new DataView(buffer);
      view.setUint16(0, packet.heartRate.bpm, true);
      view.setFloat32(2, packet.heartRate.confidence, true);
      view.setUint32(6, packet.sequenceNumber, true);
      result.heartRate = buffer;
    }
    return result;
  }

  /**
   * 发送到特征值
   */
  sendToCharacteristic(characteristicId, data) {
    try {
      // 在实际Vela环境中使用BLE API发送数据
      // 当前使用模拟实现
      console.log(`发送数据到特征值 ${characteristicId}:`, data.byteLength, '字节');

      // 模拟发送延迟
      setTimeout(() => {
        console.log(`数据发送完成: ${characteristicId}`);
      }, 10);
    } catch (error) {
      console.error('发送到特征值失败:', error);
      throw error;
    }
  }

  /**
   * 开始加速度计模拟
   */
  startAccelerometerSimulation() {
    const interval = 1000 / this.sensorConfig.samplingRate;
    setInterval(() => {
      const data = {
        acceleration: {
          x: (Math.random() - 0.5) * 20,
          // -10 到 10 m/s²
          y: (Math.random() - 0.5) * 20,
          z: 9.8 + (Math.random() - 0.5) * 2 // 重力加速度 ± 1
        },
        magnitude: 0,
        timestamp: Date.now(),
        sampleRate: this.sensorConfig.samplingRate
      };

      // 计算合成加速度
      data.magnitude = Math.sqrt(data.acceleration.x ** 2 + data.acceleration.y ** 2 + data.acceleration.z ** 2);
      this.addToSensorBuffer('accelerometer', data);
    }, interval);
  }

  /**
   * 开始陀螺仪模拟
   */
  startGyroscopeSimulation() {
    const interval = 1000 / this.sensorConfig.samplingRate;
    setInterval(() => {
      const data = {
        angularVelocity: {
          x: (Math.random() - 0.5) * 6.28,
          // -π 到 π rad/s
          y: (Math.random() - 0.5) * 6.28,
          z: (Math.random() - 0.5) * 6.28
        },
        timestamp: Date.now(),
        sampleRate: this.sensorConfig.samplingRate
      };
      this.addToSensorBuffer('gyroscope', data);
    }, interval);
  }

  /**
   * 开始心率模拟
   */
  startHeartRateSimulation() {
    setInterval(() => {
      const data = {
        bpm: 60 + Math.floor(Math.random() * 40),
        // 60-100 BPM
        confidence: 0.8 + Math.random() * 0.2,
        // 0.8-1.0
        timestamp: Date.now(),
        quality: 'good'
      };
      this.addToSensorBuffer('heartRate', data);
    }, 5000); // 每5秒更新一次心率
  }

  /**
   * 添加到传感器缓冲区
   */
  addToSensorBuffer(type, data) {
    if (!this.sensorDataBuffer[type]) {
      this.sensorDataBuffer[type] = [];
    }
    this.sensorDataBuffer[type].push(data);

    // 限制缓冲区大小
    if (this.sensorDataBuffer[type].length > this.sensorConfig.bufferSize) {
      this.sensorDataBuffer[type].shift();
    }
  }

  /**
   * 获取最新加速度计数据
   */
  getLatestAccelerometerData() {
    const buffer = this.sensorDataBuffer.accelerometer || [];
    return buffer.length > 0 ? buffer[buffer.length - 1] : null;
  }

  /**
   * 获取最新陀螺仪数据
   */
  getLatestGyroscopeData() {
    const buffer = this.sensorDataBuffer.gyroscope || [];
    return buffer.length > 0 ? buffer[buffer.length - 1] : null;
  }

  /**
   * 获取最新心率数据
   */
  getLatestHeartRateData() {
    const buffer = this.sensorDataBuffer.heartRate || [];
    return buffer.length > 0 ? buffer[buffer.length - 1] : null;
  }

  /**
   * 获取设备ID
   */
  getDeviceId() {
    try {
      // 在实际Vela环境中获取设备ID
      return 'BAND-9PRO-' + Date.now().toString(36);
    } catch (error) {
      return 'UNKNOWN-DEVICE';
    }
  }

  /**
   * 获取电池电量
   */
  getBatteryLevel() {
    try {
      // 在实际Vela环境中获取电池电量
      // device.getBatteryInfo()
      return 85; // 模拟电量
    } catch (error) {
      return 50;
    }
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus() {
    return this.isConnected ? 1 : 0;
  }

  /**
   * 获取下一个序列号
   */
  getNextSequenceNumber() {
    if (!this.sequenceNumber) {
      this.sequenceNumber = 0;
    }
    return ++this.sequenceNumber;
  }

  /**
   * 计算校验和
   */
  calculateChecksum(packet) {
    const str = JSON.stringify(packet, (key, value) => {
      if (key === 'checksum') return undefined;
      return value;
    });
    let checksum = 0;
    for (let i = 0; i < str.length; i++) {
      checksum ^= str.charCodeAt(i);
    }
    return checksum.toString(16).padStart(2, '0');
  }

  /**
   * 加载配置
   */
  loadConfiguration() {
    _system4.default.get({
      key: 'bluetoothConfig',
      default: JSON.stringify(this.sensorConfig),
      success: data => {
        try {
          const config = JSON.parse(data);
          this.sensorConfig = _objectSpread(_objectSpread({}, this.sensorConfig), config);
          console.log('配置加载成功:', this.sensorConfig);
        } catch (error) {
          console.error('配置解析失败:', error);
        }
      },
      fail: error => {
        console.error('配置加载失败:', error);
      }
    });
  }

  /**
   * 保存配置
   */
  saveConfiguration() {
    _system4.default.set({
      key: 'bluetoothConfig',
      value: JSON.stringify(this.sensorConfig),
      success: () => {
        console.log('配置保存成功');
      },
      fail: error => {
        console.error('配置保存失败:', error);
      }
    });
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
   * 错误处理
   */
  handleError(type, message) {
    const error = {
      type: type,
      message: message,
      timestamp: Date.now()
    };
    console.error('蓝牙服务错误:', error);
    if (this.callbacks.onError) {
      this.callbacks.onError(error);
    }
  }

  /**
   * 设置传感器配置
   */
  setSensorConfig(config) {
    this.sensorConfig = _objectSpread(_objectSpread({}, this.sensorConfig), config);
    this.saveConfiguration();
    console.log('传感器配置已更新:', this.sensorConfig);
  }

  /**
   * 启动蓝牙服务
   */
  start() {
    try {
      this.startAdvertising();
      console.log('蓝牙服务已启动');
    } catch (error) {
      console.error('启动蓝牙服务失败:', error);
      this.handleError('SERVICE_START_FAILED', error.message);
    }
  }

  /**
   * 停止蓝牙服务
   */
  stop() {
    try {
      this.stopDataTransmission();
      this.isAdvertising = false;
      console.log('蓝牙服务已停止');
    } catch (error) {
      console.error('停止蓝牙服务失败:', error);
    }
  }

  /**
   * 获取服务状态
   */
  getStatus() {
    var _this$sensorDataBuffe, _this$sensorDataBuffe2, _this$sensorDataBuffe3;
    return {
      isConnected: this.isConnected,
      isAdvertising: this.isAdvertising || false,
      connectedDevice: this.connectedDevice,
      sensorConfig: this.sensorConfig,
      bufferStatus: {
        accelerometer: ((_this$sensorDataBuffe = this.sensorDataBuffer.accelerometer) === null || _this$sensorDataBuffe === void 0 ? void 0 : _this$sensorDataBuffe.length) || 0,
        gyroscope: ((_this$sensorDataBuffe2 = this.sensorDataBuffer.gyroscope) === null || _this$sensorDataBuffe2 === void 0 ? void 0 : _this$sensorDataBuffe2.length) || 0,
        heartRate: ((_this$sensorDataBuffe3 = this.sensorDataBuffer.heartRate) === null || _this$sensorDataBuffe3 === void 0 ? void 0 : _this$sensorDataBuffe3.length) || 0
      },
      sequenceNumber: this.sequenceNumber || 0
    };
  }

  /**
   * 清理资源
   */
  dispose() {
    this.stopDataTransmission();
    this.isConnected = false;
    this.connectedDevice = null;
    this.sensorDataBuffer = [];
    this.audioDataBuffer = [];
    console.log('蓝牙服务资源已清理');
  }
}

// 创建单例实例
const bluetoothService = new BluetoothService();
var _default = exports.default = bluetoothService;
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJuYW1lcyI6WyJfc3lzdGVtIiwiX2ludGVyb3BSZXF1aXJlRGVmYXVsdCIsIiRhcHBfcmVxdWlyZSQiLCJfc3lzdGVtMiIsIl9zeXN0ZW0zIiwiX3N5c3RlbTQiLCJlIiwiX19lc01vZHVsZSIsImRlZmF1bHQiLCJvd25LZXlzIiwiciIsInQiLCJPYmplY3QiLCJrZXlzIiwiZ2V0T3duUHJvcGVydHlTeW1ib2xzIiwibyIsImZpbHRlciIsImdldE93blByb3BlcnR5RGVzY3JpcHRvciIsImVudW1lcmFibGUiLCJwdXNoIiwiYXBwbHkiLCJfb2JqZWN0U3ByZWFkIiwiYXJndW1lbnRzIiwibGVuZ3RoIiwiZm9yRWFjaCIsIl9kZWZpbmVQcm9wZXJ0eSIsImdldE93blByb3BlcnR5RGVzY3JpcHRvcnMiLCJkZWZpbmVQcm9wZXJ0aWVzIiwiZGVmaW5lUHJvcGVydHkiLCJfdG9Qcm9wZXJ0eUtleSIsInZhbHVlIiwiY29uZmlndXJhYmxlIiwid3JpdGFibGUiLCJpIiwiX3RvUHJpbWl0aXZlIiwiU3ltYm9sIiwidG9QcmltaXRpdmUiLCJjYWxsIiwiVHlwZUVycm9yIiwiU3RyaW5nIiwiTnVtYmVyIiwiQkxFX1NFUlZJQ0VTIiwiU0VOU09SX1NFUlZJQ0UiLCJBVURJT19TRVJWSUNFIiwiREVWSUNFX0lORk9fU0VSVklDRSIsIkJBVFRFUllfU0VSVklDRSIsIkhFQVJUX1JBVEVfU0VSVklDRSIsIkJMRV9DSEFSQUNURVJJU1RJQ1MiLCJBQ0NFTEVST01FVEVSX0RBVEEiLCJHWVJPU0NPUEVfREFUQSIsIkFVRElPX0RBVEEiLCJBVURJT19DT05UUk9MIiwiSEVBUlRfUkFURV9EQVRBIiwiQkFUVEVSWV9MRVZFTCIsIkRFVklDRV9OQU1FIiwiU0VOU09SX0NPTkZJRyIsIkJsdWV0b290aFNlcnZpY2UiLCJjb25zdHJ1Y3RvciIsImlzQ29ubmVjdGVkIiwiY29ubmVjdGVkRGV2aWNlIiwic2Vuc29yRGF0YUJ1ZmZlciIsImF1ZGlvRGF0YUJ1ZmZlciIsInRyYW5zbWlzc2lvbkludGVydmFsIiwiY2FsbGJhY2tzIiwib25Db25uZWN0ZWQiLCJvbkRpc2Nvbm5lY3RlZCIsIm9uRGF0YVNlbnQiLCJvbkVycm9yIiwic2Vuc29yQ29uZmlnIiwiYWNjZWxlcm9tZXRlckVuYWJsZWQiLCJneXJvc2NvcGVFbmFibGVkIiwibWljcm9waG9uZUVuYWJsZWQiLCJoZWFydFJhdGVFbmFibGVkIiwic2FtcGxpbmdSYXRlIiwiZGF0YVRyYW5zbWlzc2lvblJhdGUiLCJidWZmZXJTaXplIiwiZW5hYmxlRGF0YUNvbXByZXNzaW9uIiwiaW5pdCIsImNoZWNrQmx1ZXRvb3RoU3VwcG9ydCIsImluaXRpYWxpemVTZW5zb3JzIiwibG9hZENvbmZpZ3VyYXRpb24iLCJjb25zb2xlIiwibG9nIiwiZXJyb3IiLCJoYW5kbGVFcnJvciIsIm1lc3NhZ2UiLCJibGUiLCJFcnJvciIsImluaXRBY2NlbGVyb21ldGVyIiwiaW5pdEd5cm9zY29wZSIsImluaXRIZWFydFJhdGVTZW5zb3IiLCJzdGFydEFjY2VsZXJvbWV0ZXJTaW11bGF0aW9uIiwic3RhcnRHeXJvc2NvcGVTaW11bGF0aW9uIiwic3RhcnRIZWFydFJhdGVTaW11bGF0aW9uIiwic3RhcnRBZHZlcnRpc2luZyIsImFkdmVydGlzaW5nRGF0YSIsImxvY2FsTmFtZSIsInNlcnZpY2VVdWlkcyIsIm1hbnVmYWN0dXJlckRhdGEiLCJjcmVhdGVNYW51ZmFjdHVyZXJEYXRhIiwic2V0VGltZW91dCIsImlzQWR2ZXJ0aXNpbmciLCJkYXRhIiwiVWludDhBcnJheSIsImdldEJhdHRlcnlMZXZlbCIsImdldENvbm5lY3Rpb25TdGF0dXMiLCJidWZmZXIiLCJvbkRldmljZUNvbm5lY3RlZCIsImRldmljZSIsImRldmljZUlkIiwic3RhcnREYXRhVHJhbnNtaXNzaW9uIiwib25EZXZpY2VEaXNjb25uZWN0ZWQiLCJzdG9wRGF0YVRyYW5zbWlzc2lvbiIsImNsZWFySW50ZXJ2YWwiLCJpbnRlcnZhbCIsInNldEludGVydmFsIiwidHJhbnNtaXRTZW5zb3JEYXRhIiwiZGF0YVBhY2tldCIsImNyZWF0ZVNlbnNvckRhdGFQYWNrZXQiLCJzZW5kRGF0YVBhY2tldCIsInRpbWVzdGFtcCIsIkRhdGUiLCJub3ciLCJwYWNrZXQiLCJnZXREZXZpY2VJZCIsInBhY2tldElkIiwic2VxdWVuY2VOdW1iZXIiLCJnZXROZXh0U2VxdWVuY2VOdW1iZXIiLCJiYXR0ZXJ5TGV2ZWwiLCJjaGVja3N1bSIsImFjY2VsZXJvbWV0ZXIiLCJnZXRMYXRlc3RBY2NlbGVyb21ldGVyRGF0YSIsImd5cm9zY29wZSIsImdldExhdGVzdEd5cm9zY29wZURhdGEiLCJoZWFydFJhdGUiLCJnZXRMYXRlc3RIZWFydFJhdGVEYXRhIiwiY2FsY3VsYXRlQ2hlY2tzdW0iLCJiaW5hcnlEYXRhIiwic2VyaWFsaXplRGF0YVBhY2tldCIsInNlbmRUb0NoYXJhY3RlcmlzdGljIiwicmVzdWx0IiwiQXJyYXlCdWZmZXIiLCJ2aWV3IiwiRGF0YVZpZXciLCJzZXRGbG9hdDMyIiwiYWNjZWxlcmF0aW9uIiwieCIsInkiLCJ6Iiwic2V0VWludDE2Iiwic2FtcGxlUmF0ZSIsInNldFVpbnQzMiIsImFuZ3VsYXJWZWxvY2l0eSIsImJwbSIsImNvbmZpZGVuY2UiLCJjaGFyYWN0ZXJpc3RpY0lkIiwiYnl0ZUxlbmd0aCIsIk1hdGgiLCJyYW5kb20iLCJtYWduaXR1ZGUiLCJzcXJ0IiwiYWRkVG9TZW5zb3JCdWZmZXIiLCJmbG9vciIsInF1YWxpdHkiLCJ0eXBlIiwic2hpZnQiLCJ0b1N0cmluZyIsInN0ciIsIkpTT04iLCJzdHJpbmdpZnkiLCJrZXkiLCJ1bmRlZmluZWQiLCJjaGFyQ29kZUF0IiwicGFkU3RhcnQiLCJzdG9yYWdlIiwiZ2V0Iiwic3VjY2VzcyIsImNvbmZpZyIsInBhcnNlIiwiZmFpbCIsInNhdmVDb25maWd1cmF0aW9uIiwic2V0Iiwic2V0Q2FsbGJhY2siLCJldmVudCIsImNhbGxiYWNrIiwiaGFzT3duUHJvcGVydHkiLCJzZXRTZW5zb3JDb25maWciLCJzdGFydCIsInN0b3AiLCJnZXRTdGF0dXMiLCJfdGhpcyRzZW5zb3JEYXRhQnVmZmUiLCJfdGhpcyRzZW5zb3JEYXRhQnVmZmUyIiwiX3RoaXMkc2Vuc29yRGF0YUJ1ZmZlMyIsImJ1ZmZlclN0YXR1cyIsImRpc3Bvc2UiLCJibHVldG9vdGhTZXJ2aWNlIiwiX2RlZmF1bHQiLCJleHBvcnRzIl0sInNvdXJjZXMiOlsic3JjL2NvbW1vbi9ibHVldG9vdGgtc2VydmljZS5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIOiTneeJmemAmuS/oeacjeWKoeaooeWdl1xuICog5Z+65LqOVmVsYeW/q+W6lOeUqOW8gOWPkeinhOiMg+WunueOsOeahOiTneeJmemAmuS/oeWKn+iDvVxuICog5pSv5oyB5Lyg5oSf5Zmo5pWw5o2u6YeH6ZuG5ZKM5a6e5pe25Lyg6L6TXG4gKi9cblxuLy8g5a+85YWlVmVsYeezu+e7n+aooeWdl1xuaW1wb3J0IGJsZSBmcm9tICdAc3lzdGVtLmJsdWV0b290aCc7XG5pbXBvcnQgc2Vuc29yIGZyb20gJ0BzeXN0ZW0uc2Vuc29yJztcbmltcG9ydCBkZXZpY2UgZnJvbSAnQHN5c3RlbS5kZXZpY2UnO1xuaW1wb3J0IHN0b3JhZ2UgZnJvbSAnQHN5c3RlbS5zdG9yYWdlJztcblxuLy8gQkxF5pyN5Yqh5ZKM54m55b6B5YC8VVVJROWumuS5iVxuY29uc3QgQkxFX1NFUlZJQ0VTID0ge1xuICBTRU5TT1JfU0VSVklDRTogJzZFNDAwMDAxLUI1QTMtRjM5My1FMEE5LUU1MEUyNERDQ0E5RScsXG4gIEFVRElPX1NFUlZJQ0U6ICc2RTQwMDAwMi1CNUEzLUYzOTMtRTBBOS1FNTBFMjREQ0NBOUUnLFxuICBERVZJQ0VfSU5GT19TRVJWSUNFOiAnMTgwQScsXG4gIEJBVFRFUllfU0VSVklDRTogJzE4MEYnLFxuICBIRUFSVF9SQVRFX1NFUlZJQ0U6ICcxODBEJ1xufTtcblxuY29uc3QgQkxFX0NIQVJBQ1RFUklTVElDUyA9IHtcbiAgQUNDRUxFUk9NRVRFUl9EQVRBOiAnNkU0MDAwMDMtQjVBMy1GMzkzLUUwQTktRTUwRTI0RENDQTlFJyxcbiAgR1lST1NDT1BFX0RBVEE6ICc2RTQwMDAwNC1CNUEzLUYzOTMtRTBBOS1FNTBFMjREQ0NBOUUnLFxuICBBVURJT19EQVRBOiAnNkU0MDAwMDUtQjVBMy1GMzkzLUUwQTktRTUwRTI0RENDQTlFJyxcbiAgQVVESU9fQ09OVFJPTDogJzZFNDAwMDA2LUI1QTMtRjM5My1FMEE5LUU1MEUyNERDQ0E5RScsXG4gIEhFQVJUX1JBVEVfREFUQTogJzJBMzcnLFxuICBCQVRURVJZX0xFVkVMOiAnMkExOScsXG4gIERFVklDRV9OQU1FOiAnMkEwMCcsXG4gIFNFTlNPUl9DT05GSUc6ICc2RTQwMDAwNy1CNUEzLUYzOTMtRTBBOS1FNTBFMjREQ0NBOUUnXG59O1xuXG4vKipcbiAqIOiTneeJmemAmuS/oeacjeWKoeexu1xuICovXG5jbGFzcyBCbHVldG9vdGhTZXJ2aWNlIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5pc0Nvbm5lY3RlZCA9IGZhbHNlO1xuICAgIHRoaXMuY29ubmVjdGVkRGV2aWNlID0gbnVsbDtcbiAgICB0aGlzLnNlbnNvckRhdGFCdWZmZXIgPSBbXTtcbiAgICB0aGlzLmF1ZGlvRGF0YUJ1ZmZlciA9IFtdO1xuICAgIHRoaXMudHJhbnNtaXNzaW9uSW50ZXJ2YWwgPSBudWxsO1xuICAgIHRoaXMuY2FsbGJhY2tzID0ge1xuICAgICAgb25Db25uZWN0ZWQ6IG51bGwsXG4gICAgICBvbkRpc2Nvbm5lY3RlZDogbnVsbCxcbiAgICAgIG9uRGF0YVNlbnQ6IG51bGwsXG4gICAgICBvbkVycm9yOiBudWxsXG4gICAgfTtcbiAgICBcbiAgICAvLyDkvKDmhJ/lmajphY3nva5cbiAgICB0aGlzLnNlbnNvckNvbmZpZyA9IHtcbiAgICAgIGFjY2VsZXJvbWV0ZXJFbmFibGVkOiB0cnVlLFxuICAgICAgZ3lyb3Njb3BlRW5hYmxlZDogdHJ1ZSxcbiAgICAgIG1pY3JvcGhvbmVFbmFibGVkOiBmYWxzZSxcbiAgICAgIGhlYXJ0UmF0ZUVuYWJsZWQ6IHRydWUsXG4gICAgICBzYW1wbGluZ1JhdGU6IDUwLCAvLyA1MEh6XG4gICAgICBkYXRhVHJhbnNtaXNzaW9uUmF0ZTogMTAsIC8vIDEwSHpcbiAgICAgIGJ1ZmZlclNpemU6IDEwMCxcbiAgICAgIGVuYWJsZURhdGFDb21wcmVzc2lvbjogZmFsc2VcbiAgICB9O1xuICAgIFxuICAgIHRoaXMuaW5pdCgpO1xuICB9XG5cbiAgLyoqXG4gICAqIOWIneWni+WMluiTneeJmeacjeWKoVxuICAgKi9cbiAgaW5pdCgpIHtcbiAgICB0cnkge1xuICAgICAgLy8g5qOA5p+l6JOd54mZ5pSv5oyBXG4gICAgICB0aGlzLmNoZWNrQmx1ZXRvb3RoU3VwcG9ydCgpO1xuICAgICAgXG4gICAgICAvLyDliJ3lp4vljJbkvKDmhJ/lmahcbiAgICAgIHRoaXMuaW5pdGlhbGl6ZVNlbnNvcnMoKTtcbiAgICAgIFxuICAgICAgLy8g5Yqg6L296YWN572uXG4gICAgICB0aGlzLmxvYWRDb25maWd1cmF0aW9uKCk7XG4gICAgICBcbiAgICAgIGNvbnNvbGUubG9nKCfok53niZnmnI3liqHliJ3lp4vljJblrozmiJAnKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcign6JOd54mZ5pyN5Yqh5Yid5aeL5YyW5aSx6LSlOicsIGVycm9yKTtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ0lOSVRfRkFJTEVEJywgZXJyb3IubWVzc2FnZSk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOajgOafpeiTneeJmeaUr+aMgVxuICAgKi9cbiAgY2hlY2tCbHVldG9vdGhTdXBwb3J0KCkge1xuICAgIHRyeSB7XG4gICAgICAvLyDlnKhWZWxh546v5aKD5Lit5qOA5p+l6JOd54mZ5qih5Z2XXG4gICAgICBpZiAoIWJsZSkge1xuICAgICAgICB0aHJvdyBuZXcgRXJyb3IoJ+iTneeJmeaooeWdl+S4jeWPr+eUqCcpO1xuICAgICAgfVxuICAgICAgY29uc29sZS5sb2coJ+iTneeJmeaooeWdl+ajgOafpemAmui/hycpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCfok53niZnmlK/mjIHmo4Dmn6XlpLHotKU6JywgZXJyb3IpO1xuICAgICAgdGhyb3cgZXJyb3I7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOWIneWni+WMluS8oOaEn+WZqFxuICAgKi9cbiAgaW5pdGlhbGl6ZVNlbnNvcnMoKSB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIOWIneWni+WMluWKoOmAn+W6puiuoVxuICAgICAgaWYgKHRoaXMuc2Vuc29yQ29uZmlnLmFjY2VsZXJvbWV0ZXJFbmFibGVkKSB7XG4gICAgICAgIHRoaXMuaW5pdEFjY2VsZXJvbWV0ZXIoKTtcbiAgICAgIH1cbiAgICAgIFxuICAgICAgLy8g5Yid5aeL5YyW6ZmA6J665LuqXG4gICAgICBpZiAodGhpcy5zZW5zb3JDb25maWcuZ3lyb3Njb3BlRW5hYmxlZCkge1xuICAgICAgICB0aGlzLmluaXRHeXJvc2NvcGUoKTtcbiAgICAgIH1cbiAgICAgIFxuICAgICAgLy8g5Yid5aeL5YyW5b+D546H5Lyg5oSf5ZmoXG4gICAgICBpZiAodGhpcy5zZW5zb3JDb25maWcuaGVhcnRSYXRlRW5hYmxlZCkge1xuICAgICAgICB0aGlzLmluaXRIZWFydFJhdGVTZW5zb3IoKTtcbiAgICAgIH1cbiAgICAgIFxuICAgICAgY29uc29sZS5sb2coJ+S8oOaEn+WZqOWIneWni+WMluWujOaIkCcpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCfkvKDmhJ/lmajliJ3lp4vljJblpLHotKU6JywgZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDliJ3lp4vljJbliqDpgJ/luqborqFcbiAgICovXG4gIGluaXRBY2NlbGVyb21ldGVyKCkge1xuICAgIHRyeSB7XG4gICAgICAvLyDlnKhWZWxh546v5aKD5Lit77yM5Lyg5oSf5ZmoQVBJ5Y+v6IO95LiN5a6M5YWo5pSv5oyBXG4gICAgICAvLyDkvb/nlKjmqKHmi5/mlbDmja7ov5vooYzlvIDlj5HmtYvor5VcbiAgICAgIGNvbnNvbGUubG9nKCfliqDpgJ/luqborqHliJ3lp4vljJbvvIjmqKHmi5/mqKHlvI/vvIknKTtcbiAgICAgIFxuICAgICAgLy8g5qih5ouf5Yqg6YCf5bqm6K6h5pWw5o2u55Sf5oiQXG4gICAgICB0aGlzLnN0YXJ0QWNjZWxlcm9tZXRlclNpbXVsYXRpb24oKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcign5Yqg6YCf5bqm6K6h5Yid5aeL5YyW5aSx6LSlOicsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICog5Yid5aeL5YyW6ZmA6J665LuqXG4gICAqL1xuICBpbml0R3lyb3Njb3BlKCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zb2xlLmxvZygn6ZmA6J665Luq5Yid5aeL5YyW77yI5qih5ouf5qih5byP77yJJyk7XG4gICAgICB0aGlzLnN0YXJ0R3lyb3Njb3BlU2ltdWxhdGlvbigpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCfpmYDonrrku6rliJ3lp4vljJblpLHotKU6JywgZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDliJ3lp4vljJblv4PnjofkvKDmhJ/lmahcbiAgICovXG4gIGluaXRIZWFydFJhdGVTZW5zb3IoKSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnNvbGUubG9nKCflv4PnjofkvKDmhJ/lmajliJ3lp4vljJbvvIjmqKHmi5/mqKHlvI/vvIknKTtcbiAgICAgIHRoaXMuc3RhcnRIZWFydFJhdGVTaW11bGF0aW9uKCk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ+W/g+eOh+S8oOaEn+WZqOWIneWni+WMluWksei0pTonLCBlcnJvcik7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOW8gOWni+W5v+aSreiTneeJmeacjeWKoVxuICAgKi9cbiAgc3RhcnRBZHZlcnRpc2luZygpIHtcbiAgICB0cnkge1xuICAgICAgLy8g5Zyo5a6e6ZmFVmVsYeeOr+Wig+S4reWunueOsEJMReW5v+aSrVxuICAgICAgLy8g5b2T5YmN5L2/55So5qih5ouf5a6e546wXG4gICAgICBjb25zb2xlLmxvZygn5byA5aeLQkxF5bm/5pKtJyk7XG4gICAgICBcbiAgICAgIGNvbnN0IGFkdmVydGlzaW5nRGF0YSA9IHtcbiAgICAgICAgbG9jYWxOYW1lOiAnU21hcnRCYW5kLTlQcm8nLFxuICAgICAgICBzZXJ2aWNlVXVpZHM6IFtCTEVfU0VSVklDRVMuU0VOU09SX1NFUlZJQ0VdLFxuICAgICAgICBtYW51ZmFjdHVyZXJEYXRhOiB0aGlzLmNyZWF0ZU1hbnVmYWN0dXJlckRhdGEoKVxuICAgICAgfTtcbiAgICAgIFxuICAgICAgLy8g5qih5ouf5bm/5pKt5byA5aeLXG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgY29uc29sZS5sb2coJ0JMReW5v+aSreW3suWQr+WKqCcpO1xuICAgICAgICB0aGlzLmlzQWR2ZXJ0aXNpbmcgPSB0cnVlO1xuICAgICAgfSwgMTAwMCk7XG4gICAgICBcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcign5ZCv5Yqo5bm/5pKt5aSx6LSlOicsIGVycm9yKTtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ0FEVkVSVElTSU5HX0ZBSUxFRCcsIGVycm9yLm1lc3NhZ2UpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDliJvlu7rliLbpgKDllYbmlbDmja5cbiAgICovXG4gIGNyZWF0ZU1hbnVmYWN0dXJlckRhdGEoKSB7XG4gICAgY29uc3QgZGF0YSA9IG5ldyBVaW50OEFycmF5KDgpO1xuICAgIGRhdGFbMF0gPSAweDRDOyAvLyDlsI/nsbPlhazlj7hJROS9juWtl+iKglxuICAgIGRhdGFbMV0gPSAweDAwOyAvLyDlsI/nsbPlhazlj7hJROmrmOWtl+iKglxuICAgIGRhdGFbMl0gPSAweDAxOyAvLyDorr7lpIfnsbvlnovvvJrmiYvnjq9cbiAgICBkYXRhWzNdID0gMHgwMjsgLy8g5Zu65Lu254mI5pysXG4gICAgZGF0YVs0XSA9IHRoaXMuZ2V0QmF0dGVyeUxldmVsKCk7IC8vIOeUteaxoOeUtemHj1xuICAgIGRhdGFbNV0gPSB0aGlzLmdldENvbm5lY3Rpb25TdGF0dXMoKTsgLy8g6L+e5o6l54q25oCBXG4gICAgZGF0YVs2XSA9IDB4MDA7IC8vIOS/neeVmeWtl+iKglxuICAgIGRhdGFbN10gPSAweDAwOyAvLyDkv53nlZnlrZfoioJcbiAgICByZXR1cm4gZGF0YS5idWZmZXI7XG4gIH1cblxuICAvKipcbiAgICog5aSE55CG6K6+5aSH6L+e5o6lXG4gICAqL1xuICBvbkRldmljZUNvbm5lY3RlZChkZXZpY2UpIHtcbiAgICB0cnkge1xuICAgICAgdGhpcy5pc0Nvbm5lY3RlZCA9IHRydWU7XG4gICAgICB0aGlzLmNvbm5lY3RlZERldmljZSA9IGRldmljZTtcbiAgICAgIFxuICAgICAgY29uc29sZS5sb2coJ+iuvuWkh+W3sui/nuaOpTonLCBkZXZpY2UuZGV2aWNlSWQpO1xuICAgICAgXG4gICAgICAvLyDlvIDlp4vmlbDmja7kvKDovpNcbiAgICAgIHRoaXMuc3RhcnREYXRhVHJhbnNtaXNzaW9uKCk7XG4gICAgICBcbiAgICAgIC8vIOinpuWPkei/nuaOpeWbnuiwg1xuICAgICAgaWYgKHRoaXMuY2FsbGJhY2tzLm9uQ29ubmVjdGVkKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29ubmVjdGVkKGRldmljZSk7XG4gICAgICB9XG4gICAgICBcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcign5aSE55CG6K6+5aSH6L+e5o6l5aSx6LSlOicsIGVycm9yKTtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ0NPTk5FQ1RJT05fSEFORExJTkdfRkFJTEVEJywgZXJyb3IubWVzc2FnZSk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOWkhOeQhuiuvuWkh+aWreW8gFxuICAgKi9cbiAgb25EZXZpY2VEaXNjb25uZWN0ZWQoZGV2aWNlKSB7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuaXNDb25uZWN0ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuY29ubmVjdGVkRGV2aWNlID0gbnVsbDtcbiAgICAgIFxuICAgICAgY29uc29sZS5sb2coJ+iuvuWkh+W3suaWreW8gDonLCBkZXZpY2UuZGV2aWNlSWQpO1xuICAgICAgXG4gICAgICAvLyDlgZzmraLmlbDmja7kvKDovpNcbiAgICAgIHRoaXMuc3RvcERhdGFUcmFuc21pc3Npb24oKTtcbiAgICAgIFxuICAgICAgLy8g6Kem5Y+R5pat5byA5Zue6LCDXG4gICAgICBpZiAodGhpcy5jYWxsYmFja3Mub25EaXNjb25uZWN0ZWQpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25EaXNjb25uZWN0ZWQoZGV2aWNlKTtcbiAgICAgIH1cbiAgICAgIFxuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCflpITnkIborr7lpIfmlq3lvIDlpLHotKU6JywgZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDlvIDlp4vmlbDmja7kvKDovpNcbiAgICovXG4gIHN0YXJ0RGF0YVRyYW5zbWlzc2lvbigpIHtcbiAgICBpZiAodGhpcy50cmFuc21pc3Npb25JbnRlcnZhbCkge1xuICAgICAgY2xlYXJJbnRlcnZhbCh0aGlzLnRyYW5zbWlzc2lvbkludGVydmFsKTtcbiAgICB9XG4gICAgXG4gICAgY29uc3QgaW50ZXJ2YWwgPSAxMDAwIC8gdGhpcy5zZW5zb3JDb25maWcuZGF0YVRyYW5zbWlzc2lvblJhdGU7XG4gICAgXG4gICAgdGhpcy50cmFuc21pc3Npb25JbnRlcnZhbCA9IHNldEludGVydmFsKCgpID0+IHtcbiAgICAgIHRoaXMudHJhbnNtaXRTZW5zb3JEYXRhKCk7XG4gICAgfSwgaW50ZXJ2YWwpO1xuICAgIFxuICAgIGNvbnNvbGUubG9nKGDmlbDmja7kvKDovpPlt7LlkK/liqjvvIzpopHnjoc6ICR7dGhpcy5zZW5zb3JDb25maWcuZGF0YVRyYW5zbWlzc2lvblJhdGV9SHpgKTtcbiAgfVxuXG4gIC8qKlxuICAgKiDlgZzmraLmlbDmja7kvKDovpNcbiAgICovXG4gIHN0b3BEYXRhVHJhbnNtaXNzaW9uKCkge1xuICAgIGlmICh0aGlzLnRyYW5zbWlzc2lvbkludGVydmFsKSB7XG4gICAgICBjbGVhckludGVydmFsKHRoaXMudHJhbnNtaXNzaW9uSW50ZXJ2YWwpO1xuICAgICAgdGhpcy50cmFuc21pc3Npb25JbnRlcnZhbCA9IG51bGw7XG4gICAgfVxuICAgIGNvbnNvbGUubG9nKCfmlbDmja7kvKDovpPlt7LlgZzmraInKTtcbiAgfVxuXG4gIC8qKlxuICAgKiDkvKDovpPkvKDmhJ/lmajmlbDmja5cbiAgICovXG4gIHRyYW5zbWl0U2Vuc29yRGF0YSgpIHtcbiAgICB0cnkge1xuICAgICAgaWYgKCF0aGlzLmlzQ29ubmVjdGVkIHx8ICF0aGlzLmNvbm5lY3RlZERldmljZSkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBcbiAgICAgIC8vIOWIm+W7uuaVsOaNruWMhVxuICAgICAgY29uc3QgZGF0YVBhY2tldCA9IHRoaXMuY3JlYXRlU2Vuc29yRGF0YVBhY2tldCgpO1xuICAgICAgXG4gICAgICAvLyDlj5HpgIHmlbDmja5cbiAgICAgIHRoaXMuc2VuZERhdGFQYWNrZXQoZGF0YVBhY2tldCk7XG4gICAgICBcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcign5Lyg6L6T5Lyg5oSf5Zmo5pWw5o2u5aSx6LSlOicsIGVycm9yKTtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ0RBVEFfVFJBTlNNSVNTSU9OX0ZBSUxFRCcsIGVycm9yLm1lc3NhZ2UpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDliJvlu7rkvKDmhJ/lmajmlbDmja7ljIVcbiAgICovXG4gIGNyZWF0ZVNlbnNvckRhdGFQYWNrZXQoKSB7XG4gICAgY29uc3QgdGltZXN0YW1wID0gRGF0ZS5ub3coKTtcbiAgICBcbiAgICBjb25zdCBwYWNrZXQgPSB7XG4gICAgICBkZXZpY2VJZDogdGhpcy5nZXREZXZpY2VJZCgpLFxuICAgICAgcGFja2V0SWQ6IHRpbWVzdGFtcCxcbiAgICAgIHNlcXVlbmNlTnVtYmVyOiB0aGlzLmdldE5leHRTZXF1ZW5jZU51bWJlcigpLFxuICAgICAgdGltZXN0YW1wOiB0aW1lc3RhbXAsXG4gICAgICBiYXR0ZXJ5TGV2ZWw6IHRoaXMuZ2V0QmF0dGVyeUxldmVsKCksXG4gICAgICBjaGVja3N1bTogJydcbiAgICB9O1xuICAgIFxuICAgIC8vIOa3u+WKoOS8oOaEn+WZqOaVsOaNrlxuICAgIGlmICh0aGlzLnNlbnNvckNvbmZpZy5hY2NlbGVyb21ldGVyRW5hYmxlZCAmJiB0aGlzLnNlbnNvckRhdGFCdWZmZXIubGVuZ3RoID4gMCkge1xuICAgICAgcGFja2V0LmFjY2VsZXJvbWV0ZXIgPSB0aGlzLmdldExhdGVzdEFjY2VsZXJvbWV0ZXJEYXRhKCk7XG4gICAgfVxuICAgIFxuICAgIGlmICh0aGlzLnNlbnNvckNvbmZpZy5neXJvc2NvcGVFbmFibGVkICYmIHRoaXMuc2Vuc29yRGF0YUJ1ZmZlci5sZW5ndGggPiAwKSB7XG4gICAgICBwYWNrZXQuZ3lyb3Njb3BlID0gdGhpcy5nZXRMYXRlc3RHeXJvc2NvcGVEYXRhKCk7XG4gICAgfVxuICAgIFxuICAgIGlmICh0aGlzLnNlbnNvckNvbmZpZy5oZWFydFJhdGVFbmFibGVkKSB7XG4gICAgICBwYWNrZXQuaGVhcnRSYXRlID0gdGhpcy5nZXRMYXRlc3RIZWFydFJhdGVEYXRhKCk7XG4gICAgfVxuICAgIFxuICAgIC8vIOiuoeeul+agoemqjOWSjFxuICAgIHBhY2tldC5jaGVja3N1bSA9IHRoaXMuY2FsY3VsYXRlQ2hlY2tzdW0ocGFja2V0KTtcbiAgICBcbiAgICByZXR1cm4gcGFja2V0O1xuICB9XG5cbiAgLyoqXG4gICAqIOWPkemAgeaVsOaNruWMhVxuICAgKi9cbiAgc2VuZERhdGFQYWNrZXQocGFja2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIOWwhuaVsOaNruWMhei9rOaNouS4uuS6jOi/m+WItuagvOW8j1xuICAgICAgY29uc3QgYmluYXJ5RGF0YSA9IHRoaXMuc2VyaWFsaXplRGF0YVBhY2tldChwYWNrZXQpO1xuICAgICAgXG4gICAgICAvLyDlj5HpgIHliLDlr7nlupTnmoTnibnlvoHlgLxcbiAgICAgIGlmIChwYWNrZXQuYWNjZWxlcm9tZXRlcikge1xuICAgICAgICB0aGlzLnNlbmRUb0NoYXJhY3RlcmlzdGljKEJMRV9DSEFSQUNURVJJU1RJQ1MuQUNDRUxFUk9NRVRFUl9EQVRBLCBiaW5hcnlEYXRhLmFjY2VsZXJvbWV0ZXIpO1xuICAgICAgfVxuICAgICAgXG4gICAgICBpZiAocGFja2V0Lmd5cm9zY29wZSkge1xuICAgICAgICB0aGlzLnNlbmRUb0NoYXJhY3RlcmlzdGljKEJMRV9DSEFSQUNURVJJU1RJQ1MuR1lST1NDT1BFX0RBVEEsIGJpbmFyeURhdGEuZ3lyb3Njb3BlKTtcbiAgICAgIH1cbiAgICAgIFxuICAgICAgaWYgKHBhY2tldC5oZWFydFJhdGUpIHtcbiAgICAgICAgdGhpcy5zZW5kVG9DaGFyYWN0ZXJpc3RpYyhCTEVfQ0hBUkFDVEVSSVNUSUNTLkhFQVJUX1JBVEVfREFUQSwgYmluYXJ5RGF0YS5oZWFydFJhdGUpO1xuICAgICAgfVxuICAgICAgXG4gICAgICAvLyDop6blj5HmlbDmja7lj5HpgIHlm57osINcbiAgICAgIGlmICh0aGlzLmNhbGxiYWNrcy5vbkRhdGFTZW50KSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRGF0YVNlbnQocGFja2V0KTtcbiAgICAgIH1cbiAgICAgIFxuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCflj5HpgIHmlbDmja7ljIXlpLHotKU6JywgZXJyb3IpO1xuICAgICAgdGhpcy5oYW5kbGVFcnJvcignUEFDS0VUX1NFTkRfRkFJTEVEJywgZXJyb3IubWVzc2FnZSk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOW6j+WIl+WMluaVsOaNruWMhVxuICAgKi9cbiAgc2VyaWFsaXplRGF0YVBhY2tldChwYWNrZXQpIHtcbiAgICBjb25zdCByZXN1bHQgPSB7fTtcbiAgICBcbiAgICAvLyDluo/liJfljJbliqDpgJ/luqborqHmlbDmja5cbiAgICBpZiAocGFja2V0LmFjY2VsZXJvbWV0ZXIpIHtcbiAgICAgIGNvbnN0IGJ1ZmZlciA9IG5ldyBBcnJheUJ1ZmZlcigxOCk7XG4gICAgICBjb25zdCB2aWV3ID0gbmV3IERhdGFWaWV3KGJ1ZmZlcik7XG4gICAgICB2aWV3LnNldEZsb2F0MzIoMCwgcGFja2V0LmFjY2VsZXJvbWV0ZXIuYWNjZWxlcmF0aW9uLngsIHRydWUpO1xuICAgICAgdmlldy5zZXRGbG9hdDMyKDQsIHBhY2tldC5hY2NlbGVyb21ldGVyLmFjY2VsZXJhdGlvbi55LCB0cnVlKTtcbiAgICAgIHZpZXcuc2V0RmxvYXQzMig4LCBwYWNrZXQuYWNjZWxlcm9tZXRlci5hY2NlbGVyYXRpb24ueiwgdHJ1ZSk7XG4gICAgICB2aWV3LnNldFVpbnQxNigxMiwgcGFja2V0LmFjY2VsZXJvbWV0ZXIuc2FtcGxlUmF0ZSwgdHJ1ZSk7XG4gICAgICB2aWV3LnNldFVpbnQzMigxNCwgcGFja2V0LnNlcXVlbmNlTnVtYmVyLCB0cnVlKTtcbiAgICAgIHJlc3VsdC5hY2NlbGVyb21ldGVyID0gYnVmZmVyO1xuICAgIH1cbiAgICBcbiAgICAvLyDluo/liJfljJbpmYDonrrku6rmlbDmja5cbiAgICBpZiAocGFja2V0Lmd5cm9zY29wZSkge1xuICAgICAgY29uc3QgYnVmZmVyID0gbmV3IEFycmF5QnVmZmVyKDE4KTtcbiAgICAgIGNvbnN0IHZpZXcgPSBuZXcgRGF0YVZpZXcoYnVmZmVyKTtcbiAgICAgIHZpZXcuc2V0RmxvYXQzMigwLCBwYWNrZXQuZ3lyb3Njb3BlLmFuZ3VsYXJWZWxvY2l0eS54LCB0cnVlKTtcbiAgICAgIHZpZXcuc2V0RmxvYXQzMig0LCBwYWNrZXQuZ3lyb3Njb3BlLmFuZ3VsYXJWZWxvY2l0eS55LCB0cnVlKTtcbiAgICAgIHZpZXcuc2V0RmxvYXQzMig4LCBwYWNrZXQuZ3lyb3Njb3BlLmFuZ3VsYXJWZWxvY2l0eS56LCB0cnVlKTtcbiAgICAgIHZpZXcuc2V0VWludDE2KDEyLCBwYWNrZXQuZ3lyb3Njb3BlLnNhbXBsZVJhdGUsIHRydWUpO1xuICAgICAgdmlldy5zZXRVaW50MzIoMTQsIHBhY2tldC5zZXF1ZW5jZU51bWJlciwgdHJ1ZSk7XG4gICAgICByZXN1bHQuZ3lyb3Njb3BlID0gYnVmZmVyO1xuICAgIH1cbiAgICBcbiAgICAvLyDluo/liJfljJblv4PnjofmlbDmja5cbiAgICBpZiAocGFja2V0LmhlYXJ0UmF0ZSkge1xuICAgICAgY29uc3QgYnVmZmVyID0gbmV3IEFycmF5QnVmZmVyKDEwKTtcbiAgICAgIGNvbnN0IHZpZXcgPSBuZXcgRGF0YVZpZXcoYnVmZmVyKTtcbiAgICAgIHZpZXcuc2V0VWludDE2KDAsIHBhY2tldC5oZWFydFJhdGUuYnBtLCB0cnVlKTtcbiAgICAgIHZpZXcuc2V0RmxvYXQzMigyLCBwYWNrZXQuaGVhcnRSYXRlLmNvbmZpZGVuY2UsIHRydWUpO1xuICAgICAgdmlldy5zZXRVaW50MzIoNiwgcGFja2V0LnNlcXVlbmNlTnVtYmVyLCB0cnVlKTtcbiAgICAgIHJlc3VsdC5oZWFydFJhdGUgPSBidWZmZXI7XG4gICAgfVxuICAgIFxuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICAvKipcbiAgICog5Y+R6YCB5Yiw54m55b6B5YC8XG4gICAqL1xuICBzZW5kVG9DaGFyYWN0ZXJpc3RpYyhjaGFyYWN0ZXJpc3RpY0lkLCBkYXRhKSB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIOWcqOWunumZhVZlbGHnjq/looPkuK3kvb/nlKhCTEUgQVBJ5Y+R6YCB5pWw5o2uXG4gICAgICAvLyDlvZPliY3kvb/nlKjmqKHmi5/lrp7njrBcbiAgICAgIGNvbnNvbGUubG9nKGDlj5HpgIHmlbDmja7liLDnibnlvoHlgLwgJHtjaGFyYWN0ZXJpc3RpY0lkfTpgLCBkYXRhLmJ5dGVMZW5ndGgsICflrZfoioInKTtcbiAgICAgIFxuICAgICAgLy8g5qih5ouf5Y+R6YCB5bu26L+fXG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgY29uc29sZS5sb2coYOaVsOaNruWPkemAgeWujOaIkDogJHtjaGFyYWN0ZXJpc3RpY0lkfWApO1xuICAgICAgfSwgMTApO1xuICAgICAgXG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ+WPkemAgeWIsOeJueW+geWAvOWksei0pTonLCBlcnJvcik7XG4gICAgICB0aHJvdyBlcnJvcjtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICog5byA5aeL5Yqg6YCf5bqm6K6h5qih5oufXG4gICAqL1xuICBzdGFydEFjY2VsZXJvbWV0ZXJTaW11bGF0aW9uKCkge1xuICAgIGNvbnN0IGludGVydmFsID0gMTAwMCAvIHRoaXMuc2Vuc29yQ29uZmlnLnNhbXBsaW5nUmF0ZTtcbiAgICBcbiAgICBzZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0ge1xuICAgICAgICBhY2NlbGVyYXRpb246IHtcbiAgICAgICAgICB4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMCwgLy8gLTEwIOWIsCAxMCBtL3PCslxuICAgICAgICAgIHk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIwLFxuICAgICAgICAgIHo6IDkuOCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgLy8g6YeN5Yqb5Yqg6YCf5bqmIMKxIDFcbiAgICAgICAgfSxcbiAgICAgICAgbWFnbml0dWRlOiAwLFxuICAgICAgICB0aW1lc3RhbXA6IERhdGUubm93KCksXG4gICAgICAgIHNhbXBsZVJhdGU6IHRoaXMuc2Vuc29yQ29uZmlnLnNhbXBsaW5nUmF0ZVxuICAgICAgfTtcbiAgICAgIFxuICAgICAgLy8g6K6h566X5ZCI5oiQ5Yqg6YCf5bqmXG4gICAgICBkYXRhLm1hZ25pdHVkZSA9IE1hdGguc3FydChcbiAgICAgICAgZGF0YS5hY2NlbGVyYXRpb24ueCAqKiAyICsgXG4gICAgICAgIGRhdGEuYWNjZWxlcmF0aW9uLnkgKiogMiArIFxuICAgICAgICBkYXRhLmFjY2VsZXJhdGlvbi56ICoqIDJcbiAgICAgICk7XG4gICAgICBcbiAgICAgIHRoaXMuYWRkVG9TZW5zb3JCdWZmZXIoJ2FjY2VsZXJvbWV0ZXInLCBkYXRhKTtcbiAgICB9LCBpbnRlcnZhbCk7XG4gIH1cblxuICAvKipcbiAgICog5byA5aeL6ZmA6J665Luq5qih5oufXG4gICAqL1xuICBzdGFydEd5cm9zY29wZVNpbXVsYXRpb24oKSB7XG4gICAgY29uc3QgaW50ZXJ2YWwgPSAxMDAwIC8gdGhpcy5zZW5zb3JDb25maWcuc2FtcGxpbmdSYXRlO1xuICAgIFxuICAgIHNldEludGVydmFsKCgpID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSB7XG4gICAgICAgIGFuZ3VsYXJWZWxvY2l0eToge1xuICAgICAgICAgIHg6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYuMjgsIC8vIC3PgCDliLAgz4AgcmFkL3NcbiAgICAgICAgICB5OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2LjI4LFxuICAgICAgICAgIHo6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYuMjhcbiAgICAgICAgfSxcbiAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpLFxuICAgICAgICBzYW1wbGVSYXRlOiB0aGlzLnNlbnNvckNvbmZpZy5zYW1wbGluZ1JhdGVcbiAgICAgIH07XG4gICAgICBcbiAgICAgIHRoaXMuYWRkVG9TZW5zb3JCdWZmZXIoJ2d5cm9zY29wZScsIGRhdGEpO1xuICAgIH0sIGludGVydmFsKTtcbiAgfVxuXG4gIC8qKlxuICAgKiDlvIDlp4vlv4PnjofmqKHmi59cbiAgICovXG4gIHN0YXJ0SGVhcnRSYXRlU2ltdWxhdGlvbigpIHtcbiAgICBzZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0ge1xuICAgICAgICBicG06IDYwICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogNDApLCAvLyA2MC0xMDAgQlBNXG4gICAgICAgIGNvbmZpZGVuY2U6IDAuOCArIE1hdGgucmFuZG9tKCkgKiAwLjIsIC8vIDAuOC0xLjBcbiAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpLFxuICAgICAgICBxdWFsaXR5OiAnZ29vZCdcbiAgICAgIH07XG4gICAgICBcbiAgICAgIHRoaXMuYWRkVG9TZW5zb3JCdWZmZXIoJ2hlYXJ0UmF0ZScsIGRhdGEpO1xuICAgIH0sIDUwMDApOyAvLyDmr48156eS5pu05paw5LiA5qyh5b+D546HXG4gIH1cblxuICAvKipcbiAgICog5re75Yqg5Yiw5Lyg5oSf5Zmo57yT5Yay5Yy6XG4gICAqL1xuICBhZGRUb1NlbnNvckJ1ZmZlcih0eXBlLCBkYXRhKSB7XG4gICAgaWYgKCF0aGlzLnNlbnNvckRhdGFCdWZmZXJbdHlwZV0pIHtcbiAgICAgIHRoaXMuc2Vuc29yRGF0YUJ1ZmZlclt0eXBlXSA9IFtdO1xuICAgIH1cbiAgICBcbiAgICB0aGlzLnNlbnNvckRhdGFCdWZmZXJbdHlwZV0ucHVzaChkYXRhKTtcbiAgICBcbiAgICAvLyDpmZDliLbnvJPlhrLljLrlpKflsI9cbiAgICBpZiAodGhpcy5zZW5zb3JEYXRhQnVmZmVyW3R5cGVdLmxlbmd0aCA+IHRoaXMuc2Vuc29yQ29uZmlnLmJ1ZmZlclNpemUpIHtcbiAgICAgIHRoaXMuc2Vuc29yRGF0YUJ1ZmZlclt0eXBlXS5zaGlmdCgpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDojrflj5bmnIDmlrDliqDpgJ/luqborqHmlbDmja5cbiAgICovXG4gIGdldExhdGVzdEFjY2VsZXJvbWV0ZXJEYXRhKCkge1xuICAgIGNvbnN0IGJ1ZmZlciA9IHRoaXMuc2Vuc29yRGF0YUJ1ZmZlci5hY2NlbGVyb21ldGVyIHx8IFtdO1xuICAgIHJldHVybiBidWZmZXIubGVuZ3RoID4gMCA/IGJ1ZmZlcltidWZmZXIubGVuZ3RoIC0gMV0gOiBudWxsO1xuICB9XG5cbiAgLyoqXG4gICAqIOiOt+WPluacgOaWsOmZgOieuuS7quaVsOaNrlxuICAgKi9cbiAgZ2V0TGF0ZXN0R3lyb3Njb3BlRGF0YSgpIHtcbiAgICBjb25zdCBidWZmZXIgPSB0aGlzLnNlbnNvckRhdGFCdWZmZXIuZ3lyb3Njb3BlIHx8IFtdO1xuICAgIHJldHVybiBidWZmZXIubGVuZ3RoID4gMCA/IGJ1ZmZlcltidWZmZXIubGVuZ3RoIC0gMV0gOiBudWxsO1xuICB9XG5cbiAgLyoqXG4gICAqIOiOt+WPluacgOaWsOW/g+eOh+aVsOaNrlxuICAgKi9cbiAgZ2V0TGF0ZXN0SGVhcnRSYXRlRGF0YSgpIHtcbiAgICBjb25zdCBidWZmZXIgPSB0aGlzLnNlbnNvckRhdGFCdWZmZXIuaGVhcnRSYXRlIHx8IFtdO1xuICAgIHJldHVybiBidWZmZXIubGVuZ3RoID4gMCA/IGJ1ZmZlcltidWZmZXIubGVuZ3RoIC0gMV0gOiBudWxsO1xuICB9XG5cbiAgLyoqXG4gICAqIOiOt+WPluiuvuWkh0lEXG4gICAqL1xuICBnZXREZXZpY2VJZCgpIHtcbiAgICB0cnkge1xuICAgICAgLy8g5Zyo5a6e6ZmFVmVsYeeOr+Wig+S4reiOt+WPluiuvuWkh0lEXG4gICAgICByZXR1cm4gJ0JBTkQtOVBSTy0nICsgRGF0ZS5ub3coKS50b1N0cmluZygzNik7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIHJldHVybiAnVU5LTk9XTi1ERVZJQ0UnO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDojrflj5bnlLXmsaDnlLXph49cbiAgICovXG4gIGdldEJhdHRlcnlMZXZlbCgpIHtcbiAgICB0cnkge1xuICAgICAgLy8g5Zyo5a6e6ZmFVmVsYeeOr+Wig+S4reiOt+WPlueUteaxoOeUtemHj1xuICAgICAgLy8gZGV2aWNlLmdldEJhdHRlcnlJbmZvKClcbiAgICAgIHJldHVybiA4NTsgLy8g5qih5ouf55S16YePXG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIHJldHVybiA1MDtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICog6I635Y+W6L+e5o6l54q25oCBXG4gICAqL1xuICBnZXRDb25uZWN0aW9uU3RhdHVzKCkge1xuICAgIHJldHVybiB0aGlzLmlzQ29ubmVjdGVkID8gMSA6IDA7XG4gIH1cblxuICAvKipcbiAgICog6I635Y+W5LiL5LiA5Liq5bqP5YiX5Y+3XG4gICAqL1xuICBnZXROZXh0U2VxdWVuY2VOdW1iZXIoKSB7XG4gICAgaWYgKCF0aGlzLnNlcXVlbmNlTnVtYmVyKSB7XG4gICAgICB0aGlzLnNlcXVlbmNlTnVtYmVyID0gMDtcbiAgICB9XG4gICAgcmV0dXJuICsrdGhpcy5zZXF1ZW5jZU51bWJlcjtcbiAgfVxuXG4gIC8qKlxuICAgKiDorqHnrpfmoKHpqozlkoxcbiAgICovXG4gIGNhbGN1bGF0ZUNoZWNrc3VtKHBhY2tldCkge1xuICAgIGNvbnN0IHN0ciA9IEpTT04uc3RyaW5naWZ5KHBhY2tldCwgKGtleSwgdmFsdWUpID0+IHtcbiAgICAgIGlmIChrZXkgPT09ICdjaGVja3N1bScpIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICByZXR1cm4gdmFsdWU7XG4gICAgfSk7XG4gICAgXG4gICAgbGV0IGNoZWNrc3VtID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ci5sZW5ndGg7IGkrKykge1xuICAgICAgY2hlY2tzdW0gXj0gc3RyLmNoYXJDb2RlQXQoaSk7XG4gICAgfVxuICAgIFxuICAgIHJldHVybiBjaGVja3N1bS50b1N0cmluZygxNikucGFkU3RhcnQoMiwgJzAnKTtcbiAgfVxuXG4gIC8qKlxuICAgKiDliqDovb3phY3nva5cbiAgICovXG4gIGxvYWRDb25maWd1cmF0aW9uKCkge1xuICAgIHN0b3JhZ2UuZ2V0KHtcbiAgICAgIGtleTogJ2JsdWV0b290aENvbmZpZycsXG4gICAgICBkZWZhdWx0OiBKU09OLnN0cmluZ2lmeSh0aGlzLnNlbnNvckNvbmZpZyksXG4gICAgICBzdWNjZXNzOiAoZGF0YSkgPT4ge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGNvbnN0IGNvbmZpZyA9IEpTT04ucGFyc2UoZGF0YSk7XG4gICAgICAgICAgdGhpcy5zZW5zb3JDb25maWcgPSB7IC4uLnRoaXMuc2Vuc29yQ29uZmlnLCAuLi5jb25maWcgfTtcbiAgICAgICAgICBjb25zb2xlLmxvZygn6YWN572u5Yqg6L295oiQ5YqfOicsIHRoaXMuc2Vuc29yQ29uZmlnKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgICAgICBjb25zb2xlLmVycm9yKCfphY3nva7op6PmnpDlpLHotKU6JywgZXJyb3IpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgZmFpbDogKGVycm9yKSA9PiB7XG4gICAgICAgIGNvbnNvbGUuZXJyb3IoJ+mFjee9ruWKoOi9veWksei0pTonLCBlcnJvcik7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICAvKipcbiAgICog5L+d5a2Y6YWN572uXG4gICAqL1xuICBzYXZlQ29uZmlndXJhdGlvbigpIHtcbiAgICBzdG9yYWdlLnNldCh7XG4gICAgICBrZXk6ICdibHVldG9vdGhDb25maWcnLFxuICAgICAgdmFsdWU6IEpTT04uc3RyaW5naWZ5KHRoaXMuc2Vuc29yQ29uZmlnKSxcbiAgICAgIHN1Y2Nlc3M6ICgpID0+IHtcbiAgICAgICAgY29uc29sZS5sb2coJ+mFjee9ruS/neWtmOaIkOWKnycpO1xuICAgICAgfSxcbiAgICAgIGZhaWw6IChlcnJvcikgPT4ge1xuICAgICAgICBjb25zb2xlLmVycm9yKCfphY3nva7kv53lrZjlpLHotKU6JywgZXJyb3IpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgLyoqXG4gICAqIOiuvue9ruWbnuiwg+WHveaVsFxuICAgKi9cbiAgc2V0Q2FsbGJhY2soZXZlbnQsIGNhbGxiYWNrKSB7XG4gICAgaWYgKHRoaXMuY2FsbGJhY2tzLmhhc093blByb3BlcnR5KGV2ZW50KSkge1xuICAgICAgdGhpcy5jYWxsYmFja3NbZXZlbnRdID0gY2FsbGJhY2s7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOmUmeivr+WkhOeQhlxuICAgKi9cbiAgaGFuZGxlRXJyb3IodHlwZSwgbWVzc2FnZSkge1xuICAgIGNvbnN0IGVycm9yID0ge1xuICAgICAgdHlwZTogdHlwZSxcbiAgICAgIG1lc3NhZ2U6IG1lc3NhZ2UsXG4gICAgICB0aW1lc3RhbXA6IERhdGUubm93KClcbiAgICB9O1xuICAgIFxuICAgIGNvbnNvbGUuZXJyb3IoJ+iTneeJmeacjeWKoemUmeivrzonLCBlcnJvcik7XG4gICAgXG4gICAgaWYgKHRoaXMuY2FsbGJhY2tzLm9uRXJyb3IpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRXJyb3IoZXJyb3IpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiDorr7nva7kvKDmhJ/lmajphY3nva5cbiAgICovXG4gIHNldFNlbnNvckNvbmZpZyhjb25maWcpIHtcbiAgICB0aGlzLnNlbnNvckNvbmZpZyA9IHsgLi4udGhpcy5zZW5zb3JDb25maWcsIC4uLmNvbmZpZyB9O1xuICAgIHRoaXMuc2F2ZUNvbmZpZ3VyYXRpb24oKTtcbiAgICBjb25zb2xlLmxvZygn5Lyg5oSf5Zmo6YWN572u5bey5pu05pawOicsIHRoaXMuc2Vuc29yQ29uZmlnKTtcbiAgfVxuXG4gIC8qKlxuICAgKiDlkK/liqjok53niZnmnI3liqFcbiAgICovXG4gIHN0YXJ0KCkge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLnN0YXJ0QWR2ZXJ0aXNpbmcoKTtcbiAgICAgIGNvbnNvbGUubG9nKCfok53niZnmnI3liqHlt7LlkK/liqgnKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcign5ZCv5Yqo6JOd54mZ5pyN5Yqh5aSx6LSlOicsIGVycm9yKTtcbiAgICAgIHRoaXMuaGFuZGxlRXJyb3IoJ1NFUlZJQ0VfU1RBUlRfRkFJTEVEJywgZXJyb3IubWVzc2FnZSk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOWBnOatouiTneeJmeacjeWKoVxuICAgKi9cbiAgc3RvcCgpIHtcbiAgICB0cnkge1xuICAgICAgdGhpcy5zdG9wRGF0YVRyYW5zbWlzc2lvbigpO1xuICAgICAgdGhpcy5pc0FkdmVydGlzaW5nID0gZmFsc2U7XG4gICAgICBjb25zb2xlLmxvZygn6JOd54mZ5pyN5Yqh5bey5YGc5q2iJyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ+WBnOatouiTneeJmeacjeWKoeWksei0pTonLCBlcnJvcik7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIOiOt+WPluacjeWKoeeKtuaAgVxuICAgKi9cbiAgZ2V0U3RhdHVzKCkge1xuICAgIHJldHVybiB7XG4gICAgICBpc0Nvbm5lY3RlZDogdGhpcy5pc0Nvbm5lY3RlZCxcbiAgICAgIGlzQWR2ZXJ0aXNpbmc6IHRoaXMuaXNBZHZlcnRpc2luZyB8fCBmYWxzZSxcbiAgICAgIGNvbm5lY3RlZERldmljZTogdGhpcy5jb25uZWN0ZWREZXZpY2UsXG4gICAgICBzZW5zb3JDb25maWc6IHRoaXMuc2Vuc29yQ29uZmlnLFxuICAgICAgYnVmZmVyU3RhdHVzOiB7XG4gICAgICAgIGFjY2VsZXJvbWV0ZXI6IHRoaXMuc2Vuc29yRGF0YUJ1ZmZlci5hY2NlbGVyb21ldGVyPy5sZW5ndGggfHwgMCxcbiAgICAgICAgZ3lyb3Njb3BlOiB0aGlzLnNlbnNvckRhdGFCdWZmZXIuZ3lyb3Njb3BlPy5sZW5ndGggfHwgMCxcbiAgICAgICAgaGVhcnRSYXRlOiB0aGlzLnNlbnNvckRhdGFCdWZmZXIuaGVhcnRSYXRlPy5sZW5ndGggfHwgMFxuICAgICAgfSxcbiAgICAgIHNlcXVlbmNlTnVtYmVyOiB0aGlzLnNlcXVlbmNlTnVtYmVyIHx8IDBcbiAgICB9O1xuICB9XG5cbiAgLyoqXG4gICAqIOa4heeQhui1hOa6kFxuICAgKi9cbiAgZGlzcG9zZSgpIHtcbiAgICB0aGlzLnN0b3BEYXRhVHJhbnNtaXNzaW9uKCk7XG4gICAgdGhpcy5pc0Nvbm5lY3RlZCA9IGZhbHNlO1xuICAgIHRoaXMuY29ubmVjdGVkRGV2aWNlID0gbnVsbDtcbiAgICB0aGlzLnNlbnNvckRhdGFCdWZmZXIgPSBbXTtcbiAgICB0aGlzLmF1ZGlvRGF0YUJ1ZmZlciA9IFtdO1xuICAgIGNvbnNvbGUubG9nKCfok53niZnmnI3liqHotYTmupDlt7LmuIXnkIYnKTtcbiAgfVxufVxuXG4vLyDliJvlu7rljZXkvovlrp7kvotcbmNvbnN0IGJsdWV0b290aFNlcnZpY2UgPSBuZXcgQmx1ZXRvb3RoU2VydmljZSgpO1xuXG5leHBvcnQgZGVmYXVsdCBibHVldG9vdGhTZXJ2aWNlOyJdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBT0EsSUFBQUEsT0FBQSxHQUFBQyxzQkFBQSxDQUFBQyxhQUFBO0FBQ0EsSUFBQUMsUUFBQSxHQUFBRixzQkFBQSxDQUFBQyxhQUFBO0FBQ0EsSUFBQUUsUUFBQSxHQUFBSCxzQkFBQSxDQUFBQyxhQUFBO0FBQ0EsSUFBQUcsUUFBQSxHQUFBSixzQkFBQSxDQUFBQyxhQUFBO0FBQXNDLFNBQUFELHVCQUFBSyxDQUFBLFdBQUFBLENBQUEsSUFBQUEsQ0FBQSxDQUFBQyxVQUFBLEdBQUFELENBQUEsS0FBQUUsT0FBQSxFQUFBRixDQUFBO0FBQUEsU0FBQUcsUUFBQUgsQ0FBQSxFQUFBSSxDQUFBLFFBQUFDLENBQUEsR0FBQUMsTUFBQSxDQUFBQyxJQUFBLENBQUFQLENBQUEsT0FBQU0sTUFBQSxDQUFBRSxxQkFBQSxRQUFBQyxDQUFBLEdBQUFILE1BQUEsQ0FBQUUscUJBQUEsQ0FBQVIsQ0FBQSxHQUFBSSxDQUFBLEtBQUFLLENBQUEsR0FBQUEsQ0FBQSxDQUFBQyxNQUFBLFdBQUFOLENBQUEsV0FBQUUsTUFBQSxDQUFBSyx3QkFBQSxDQUFBWCxDQUFBLEVBQUFJLENBQUEsRUFBQVEsVUFBQSxPQUFBUCxDQUFBLENBQUFRLElBQUEsQ0FBQUMsS0FBQSxDQUFBVCxDQUFBLEVBQUFJLENBQUEsWUFBQUosQ0FBQTtBQUFBLFNBQUFVLGNBQUFmLENBQUEsYUFBQUksQ0FBQSxNQUFBQSxDQUFBLEdBQUFZLFNBQUEsQ0FBQUMsTUFBQSxFQUFBYixDQUFBLFVBQUFDLENBQUEsV0FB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