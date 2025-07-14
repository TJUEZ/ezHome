/**
 * 设备控制核心模块
 * 提供基础的设备操作功能
 */

class DeviceController {
  constructor() {
    // 设备状态管理
    this.devices = {
      light: {
        id: 'light_001',
        name: '客厅灯',
        type: 'light',
        status: 'off',
        brightness: 50
      },
      airConditioner: {
        id: 'ac_001', 
        name: '客厅空调',
        type: 'airConditioner',
        status: 'off',
        temperature: 26,
        mode: 'cool'
      },
      curtain: {
        id: 'curtain_001',
        name: '客厅窗帘', 
        type: 'curtain',
        status: 'closed',
        position: 0
      }
    }
    
    // 模拟设备连接状态
    this.connectionStatus = 'connected'
  }

  /**
   * 灯光控制
   */
  controlLight(action, params = {}) {
    const device = this.devices.light
    
    switch(action) {
      case 'on':
        device.status = 'on'
        console.log(`${device.name} 已开启`)
        break
      case 'off':
        device.status = 'off'  
        console.log(`${device.name} 已关闭`)
        break
      case 'setBrightness':
        if (params.brightness >= 0 && params.brightness <= 100) {
          device.brightness = params.brightness
          console.log(`${device.name} 亮度设置为 ${params.brightness}%`)
        }
        break
    }
    
    return this.getDeviceStatus('light')
  }

  /**
   * 空调控制
   */
  controlAirConditioner(action, params = {}) {
    const device = this.devices.airConditioner
    
    switch(action) {
      case 'on':
        device.status = 'on'
        console.log(`${device.name} 已开启`)
        break
      case 'off':
        device.status = 'off'
        console.log(`${device.name} 已关闭`)
        break
      case 'setTemperature':
        if (params.temperature >= 16 && params.temperature <= 30) {
          device.temperature = params.temperature
          console.log(`${device.name} 温度设置为 ${params.temperature}°C`)
        }
        break
      case 'setMode':
        if (['cool', 'heat', 'auto', 'fan'].includes(params.mode)) {
          device.mode = params.mode
          console.log(`${device.name} 模式设置为 ${params.mode}`)
        }
        break
    }
    
    return this.getDeviceStatus('airConditioner')
  }

  /**
   * 窗帘控制
   */
  controlCurtain(action, params = {}) {
    const device = this.devices.curtain
    
    switch(action) {
      case 'open':
        device.status = 'open'
        device.position = 100
        console.log(`${device.name} 已打开`)
        break
      case 'close':
        device.status = 'closed'
        device.position = 0
        console.log(`${device.name} 已关闭`)
        break
      case 'setPosition':
        if (params.position >= 0 && params.position <= 100) {
          device.position = params.position
          device.status = params.position > 50 ? 'open' : 'closed'
          console.log(`${device.name} 位置设置为 ${params.position}%`)
        }
        break
    }
    
    return this.getDeviceStatus('curtain')
  }

  /**
   * 获取设备状态
   */
  getDeviceStatus(deviceType) {
    return this.devices[deviceType] ? { ...this.devices[deviceType] } : null
  }

  /**
   * 获取所有设备状态
   */
  getAllDevicesStatus() {
    return {
      connection: this.connectionStatus,
      devices: { ...this.devices }
    }
  }

  /**
   * 通用设备控制接口
   */
  controlDevice(deviceType, action, params = {}) {
    switch(deviceType) {
      case 'light':
        return this.controlLight(action, params)
      case 'airConditioner':
        return this.controlAirConditioner(action, params)
      case 'curtain':
        return this.controlCurtain(action, params)
      default:
        console.error('未知设备类型:', deviceType)
        return null
    }
  }
}

export default DeviceController