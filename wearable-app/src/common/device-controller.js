/**
 * 设备控制核心模块
 * 提供基础的设备操作功能，支持MQTT通信
 */

import MQTTClient from "./mqtt-client.js"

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
    }

    // MQTT客户端
    this.mqttClient = new MQTTClient()
    this.mqttEnabled = false

    // 模拟设备连接状态
    this.connectionStatus = "connected"

    // 初始化MQTT连接
    this.initializeMQTT()
  }

  /**
   * 初始化MQTT连接
   */
  async initializeMQTT() {
    try {
      console.log("Initializing MQTT connection...")

      // 设置MQTT回调
      this.mqttClient.setCallback("onConnect", () => {
        console.log("MQTT connected successfully")
        this.mqttEnabled = true

        // 检查连接模式
        if (this.mqttClient.connectionMode === "local") {
          this.connectionStatus = "local_mode"
          console.log("Running in local mode")

          // 在本地模式下，同步本地设备状态
          this.syncWithLocalDevices()
        } else {
          this.connectionStatus = "mqtt_connected"
        }

        // 订阅所有设备状态更新
        this.mqttClient.subscribeAllDeviceStatus((topic, payload) => {
          this.handleDeviceStatusUpdate(topic, payload)
        })
      })

      this.mqttClient.setCallback("onDisconnect", () => {
        console.log("MQTT disconnected")
        this.mqttEnabled = false
        this.connectionStatus = "mqtt_disconnected"
      })

      this.mqttClient.setCallback("onError", (error) => {
        console.error("MQTT error:", error)
        this.mqttEnabled = false
        this.connectionStatus = "mqtt_error"
      })

      // 尝试连接
      const connected = await this.mqttClient.connect()
      if (connected) {
        console.log("MQTT connection established")
      } else {
        console.warn("MQTT connection failed, using local mode")
        this.connectionStatus = "local_only"
      }
    } catch (error) {
      console.error("Failed to initialize MQTT:", error)
      this.connectionStatus = "local_only"
    }
  }

  /**
   * 处理设备状态更新
   */
  handleDeviceStatusUpdate(topic, payload) {
    try {
      console.log("Received device status update:", topic, payload)

      // 解析主题获取设备信息
      const topicInfo = this.mqttClient.parseDeviceTopic(topic)
      if (!topicInfo || topicInfo.type !== "status") {
        return
      }

      // 解析状态数据
      let statusData
      try {
        statusData = JSON.parse(payload)
      } catch (e) {
        // 如果不是JSON，尝试解析简单格式
        statusData = this.parseSimpleStatus(payload)
      }

      // 更新本地设备状态
      this.updateLocalDeviceStatus(topicInfo.device_id, statusData)
    } catch (error) {
      console.error("Error handling device status update:", error)
    }
  }

  /**
   * 解析简单状态格式
   */
  parseSimpleStatus(payload) {
    if (payload === "ON" || payload === "OFF") {
      return {status: payload.toLowerCase()}
    } else if (payload.includes(":")) {
      const [status, value] = payload.split(":")
      return {
        status: status === "ON" ? "on" : "off",
        value: isNaN(value) ? value : parseFloat(value)
      }
    }
    return {raw: payload}
  }

  /**
   * 更新本地设备状态
   */
  updateLocalDeviceStatus(deviceId, statusData) {
    // 查找对应的本地设备
    let localDevice = null
    let deviceKey = null

    for (const [key, device] of Object.entries(this.devices)) {
      if (device.id === deviceId) {
        localDevice = device
        deviceKey = key
        break
      }
    }

    if (!localDevice) {
      console.warn("Unknown device ID:", deviceId)
      return
    }

    // 更新设备状态
    if (statusData.status) {
      localDevice.status = statusData.status
    }

    if (statusData.value !== undefined) {
      // 根据设备类型更新相应属性
      switch (localDevice.type) {
        case "light":
          if (statusData.brightness !== undefined) {
            localDevice.brightness = statusData.brightness
          } else if (statusData.value !== undefined) {
            localDevice.brightness = statusData.value
          }
          break
        case "airConditioner":
          if (statusData.temperature !== undefined) {
            localDevice.temperature = statusData.temperature
          } else if (statusData.value !== undefined) {
            localDevice.temperature = statusData.value
          }
          if (statusData.mode !== undefined) {
            localDevice.mode = statusData.mode
          }
          break
        case "curtain":
          if (statusData.position !== undefined) {
            localDevice.position = statusData.position
          } else if (statusData.value !== undefined) {
            localDevice.position = statusData.value
          }
          break
      }
    }

    console.log(`Updated local device ${deviceKey}:`, localDevice)
  }

  /**
   * 灯光控制
   */
  controlLight(action, params = {}) {
    const device = this.devices.light

    switch (action) {
      case "on":
        device.status = "on"
        console.log(`${device.name} 已开启`)
        this.sendMQTTCommand(device, "on")
        break
      case "off":
        device.status = "off"
        console.log(`${device.name} 已关闭`)
        this.sendMQTTCommand(device, "off")
        break
      case "setBrightness":
        if (params.brightness >= 0 && params.brightness <= 100) {
          device.brightness = params.brightness
          console.log(`${device.name} 亮度设置为 ${params.brightness}%`)
          this.sendMQTTCommand(device, "setBrightness", params.brightness)
        }
        break
    }

    return this.getDeviceStatus("light")
  }

  /**
   * 空调控制
   */
  controlAirConditioner(action, params = {}) {
    const device = this.devices.airConditioner

    switch (action) {
      case "on":
        device.status = "on"
        console.log(`${device.name} 已开启`)
        this.sendMQTTCommand(device, "on")
        break
      case "off":
        device.status = "off"
        console.log(`${device.name} 已关闭`)
        this.sendMQTTCommand(device, "off")
        break
      case "setTemperature":
        if (params.temperature >= 16 && params.temperature <= 30) {
          device.temperature = params.temperature
          console.log(`${device.name} 温度设置为 ${params.temperature}°C`)
          this.sendMQTTCommand(device, "setTemperature", params.temperature)
        }
        break
      case "setMode":
        if (["cool", "heat", "auto", "fan"].includes(params.mode)) {
          device.mode = params.mode
          console.log(`${device.name} 模式设置为 ${params.mode}`)
          this.sendMQTTCommand(device, "setMode", params.mode)
        }
        break
    }

    return this.getDeviceStatus("airConditioner")
  }

  /**
   * 窗帘控制
   */
  controlCurtain(action, params = {}) {
    const device = this.devices.curtain

    switch (action) {
      case "open":
        device.status = "open"
        device.position = 100
        console.log(`${device.name} 已打开`)
        this.sendMQTTCommand(device, "open")
        break
      case "close":
        device.status = "closed"
        device.position = 0
        console.log(`${device.name} 已关闭`)
        this.sendMQTTCommand(device, "close")
        break
      case "setPosition":
        if (params.position >= 0 && params.position <= 100) {
          device.position = params.position
          device.status = params.position > 50 ? "open" : "closed"
          console.log(`${device.name} 位置设置为 ${params.position}%`)
          this.sendMQTTCommand(device, "setPosition", params.position)
        }
        break
    }

    return this.getDeviceStatus("curtain")
  }

  /**
   * 通过MQTT发送设备控制命令
   */
  async sendMQTTCommand(device, action, value = null) {
    try {
      if (!this.mqttEnabled) {
        console.log("MQTT not enabled, command executed locally only")
        return false
      }

      const roomId = device.roomId || "living_room"
      const deviceId = device.id

      console.log(
        `Sending MQTT command: ${roomId}/${deviceId} -> ${action}${value ? ":" + value : ""}`
      )

      const success = await this.mqttClient.publishDeviceCommand(roomId, deviceId, action, value)

      if (success) {
        console.log("MQTT command sent successfully")
      } else {
        console.warn("Failed to send MQTT command")
      }

      return success
    } catch (error) {
      console.error("Error sending MQTT command:", error)
      return false
    }
  }

  /**
   * 获取设备状态
   */
  getDeviceStatus(deviceType) {
    return this.devices[deviceType] ? {...this.devices[deviceType]} : null
  }

  /**
   * 获取所有设备状态
   */
  getAllDevicesStatus() {
    return {
      connection: this.connectionStatus,
      devices: {...this.devices}
    }
  }

  /**
   * 获取所有设备状态（简化版本，用于首页）
   */
  getAllDeviceStates() {
    return {...this.devices}
  }

  /**
   * 切换灯光开关
   */
  toggleLight() {
    const device = this.devices.light
    const newStatus = device.status === 'on' ? 'off' : 'on'
    return this.controlLight(newStatus)
  }

  /**
   * 切换空调开关
   */
  toggleAirConditioner() {
    const device = this.devices.airConditioner
    const newStatus = device.status === 'on' ? 'off' : 'on'
    return this.controlAirConditioner(newStatus)
  }

  /**
   * 切换窗帘开关
   */
  toggleCurtain() {
    const device = this.devices.curtain
    const newStatus = device.status === 'open' ? 'close' : 'open'
    return this.controlCurtain(newStatus)
  }

  /**
   * 执行语音命令
   */
  executeVoiceCommand(command) {
    console.log('Executing voice command:', command)
    
    const lowerCommand = command.toLowerCase()
    
    // 灯光控制命令
    if (lowerCommand.includes('灯') || lowerCommand.includes('light')) {
      if (lowerCommand.includes('开') || lowerCommand.includes('打开') || lowerCommand.includes('on')) {
        return this.controlLight('on')
      } else if (lowerCommand.includes('关') || lowerCommand.includes('关闭') || lowerCommand.includes('off')) {
        return this.controlLight('off')
      }
    }
    
    // 空调控制命令
    if (lowerCommand.includes('空调') || lowerCommand.includes('air')) {
      if (lowerCommand.includes('开') || lowerCommand.includes('打开') || lowerCommand.includes('on')) {
        return this.controlAirConditioner('on')
      } else if (lowerCommand.includes('关') || lowerCommand.includes('关闭') || lowerCommand.includes('off')) {
        return this.controlAirConditioner('off')
      }
    }
    
    // 窗帘控制命令
    if (lowerCommand.includes('窗帘') || lowerCommand.includes('curtain')) {
      if (lowerCommand.includes('开') || lowerCommand.includes('打开') || lowerCommand.includes('open')) {
        return this.controlCurtain('open')
      } else if (lowerCommand.includes('关') || lowerCommand.includes('关闭') || lowerCommand.includes('close')) {
        return this.controlCurtain('close')
      }
    }
    
    console.log('Unknown voice command:', command)
    return null
  }

  /**
   * 执行手势命令
   */
  executeGestureCommand(gesture) {
    console.log('Executing gesture command:', gesture)
    
    switch (gesture) {
      case 'swipe_up':
        // 向上滑动 - 开灯
        return this.controlLight('on')
      case 'swipe_down':
        // 向下滑动 - 关灯
        return this.controlLight('off')
      case 'swipe_left':
        // 向左滑动 - 开空调
        return this.controlAirConditioner('on')
      case 'swipe_right':
        // 向右滑动 - 关空调
        return this.controlAirConditioner('off')
      case 'tap':
        // 点击 - 切换窗帘
        return this.toggleCurtain()
      case 'double_tap':
        // 双击 - 切换灯光
        return this.toggleLight()
      default:
        console.log('Unknown gesture:', gesture)
        return null
    }
  }

  /**
   * 通用设备控制接口
   */
  controlDevice(deviceType, action, params = {}) {
    switch (deviceType) {
      case "light":
        return this.controlLight(action, params)
      case "airConditioner":
        return this.controlAirConditioner(action, params)
      case "curtain":
        return this.controlCurtain(action, params)
      default:
        console.error("未知设备类型:", deviceType)
        return null
    }
  }

  /**
   * 与本地设备状态同步
   */
  syncWithLocalDevices() {
    try {
      console.log("Syncing with local devices...")

      // 获取MQTT客户端的本地设备状态
      const localDevices = this.mqttClient.getLocalDevices()

      if (!localDevices || Object.keys(localDevices).length === 0) {
        console.log("No local devices found in MQTT client")
        return
      }

      // 同步设备状态
      for (const [deviceId, localDevice] of Object.entries(localDevices)) {
        // 根据设备ID映射到本地设备
        let targetDevice = null
        let deviceKey = null

        // 简单的设备ID映射
        if (deviceId.includes("light")) {
          targetDevice = this.devices.light
          deviceKey = "light"
        } else if (deviceId.includes("ac")) {
          targetDevice = this.devices.airConditioner
          deviceKey = "airConditioner"
        } else if (deviceId.includes("curtain")) {
          targetDevice = this.devices.curtain
          deviceKey = "curtain"
        }

        if (targetDevice && localDevice) {
          // 同步基本状态
          if (localDevice.status !== undefined) {
            targetDevice.status = localDevice.status
          }

          // 同步特定属性
          if (localDevice.brightness !== undefined) {
            targetDevice.brightness = localDevice.brightness
          }
          if (localDevice.temperature !== undefined) {
            targetDevice.temperature = localDevice.temperature
          }
          if (localDevice.mode !== undefined) {
            targetDevice.mode = localDevice.mode
          }
          if (localDevice.position !== undefined) {
            targetDevice.position = localDevice.position
          }

          console.log(`Synced ${deviceKey} with local device:`, targetDevice)
        }
      }

      console.log("Local device sync completed")
    } catch (error) {
      console.error("Error syncing with local devices:", error)
    }
  }
}

// 创建单例实例
const deviceController = new DeviceController()

export default deviceController
