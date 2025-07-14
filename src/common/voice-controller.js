/**
 * 语音控制模块
 * 基于小米手环/手表的语音识别能力
 * 参考项目：基于VELA快应用框架的语音控制实现
 */

import DeviceController from './device-controller.js'

class VoiceController {
  constructor() {
    this.deviceController = new DeviceController()
    this.isListening = false
    this.voiceCommands = this.initVoiceCommands()
    
    // 模拟语音识别状态
    this.recognitionStatus = 'ready' // ready, listening, processing, error
  }

  /**
   * 初始化语音命令映射表
   * 基于中文语音识别常用指令
   */
  initVoiceCommands() {
    return {
      // 灯光控制指令
      '开灯': { device: 'light', action: 'on' },
      '关灯': { device: 'light', action: 'off' },
      '打开灯': { device: 'light', action: 'on' },
      '关闭灯': { device: 'light', action: 'off' },
      '调亮一点': { device: 'light', action: 'setBrightness', params: { brightness: 80 } },
      '调暗一点': { device: 'light', action: 'setBrightness', params: { brightness: 30 } },
      
      // 空调控制指令  
      '开空调': { device: 'airConditioner', action: 'on' },
      '关空调': { device: 'airConditioner', action: 'off' },
      '空调制冷': { device: 'airConditioner', action: 'setMode', params: { mode: 'cool' } },
      '空调制热': { device: 'airConditioner', action: 'setMode', params: { mode: 'heat' } },
      '调高温度': { device: 'airConditioner', action: 'setTemperature', params: { temperature: 28 } },
      '调低温度': { device: 'airConditioner', action: 'setTemperature', params: { temperature: 24 } },
      
      // 窗帘控制指令
      '打开窗帘': { device: 'curtain', action: 'open' },
      '关闭窗帘': { device: 'curtain', action: 'close' },
      '窗帘开一半': { device: 'curtain', action: 'setPosition', params: { position: 50 } }
    }
  }

  /**
   * 开始语音监听
   * 注意：实际项目中需要调用VELA的语音识别API
   */
  startListening() {
    if (this.isListening) {
      console.log('语音识别已在进行中...')
      return false
    }

    this.isListening = true
    this.recognitionStatus = 'listening'
    console.log('开始语音识别...')
    
    // 模拟语音识别过程
    // 实际实现时需要调用类似以下的VELA API：
    // @system.speech.startRecognition({
    //   success: this.onRecognitionSuccess.bind(this),
    //   fail: this.onRecognitionError.bind(this)
    // })
    
    return true
  }

  /**
   * 停止语音监听
   */
  stopListening() {
    this.isListening = false
    this.recognitionStatus = 'ready'
    console.log('停止语音识别')
  }

  /**
   * 处理语音识别结果
   */
  processVoiceCommand(recognizedText) {
    this.recognitionStatus = 'processing'
    console.log('识别到语音:', recognizedText)

    // 查找匹配的命令
    const command = this.findMatchingCommand(recognizedText)
    
    if (command) {
      console.log('执行命令:', command)
      const result = this.deviceController.controlDevice(
        command.device, 
        command.action, 
        command.params || {}
      )
      
      this.recognitionStatus = 'ready'
      return {
        success: true,
        command: recognizedText,
        device: command.device,
        action: command.action,
        result: result
      }
    } else {
      console.log('未识别的语音指令:', recognizedText)
      this.recognitionStatus = 'ready'
      return {
        success: false,
        command: recognizedText,
        error: '未识别的语音指令'
      }
    }
  }

  /**
   * 查找匹配的语音命令
   */
  findMatchingCommand(text) {
    // 精确匹配
    if (this.voiceCommands[text]) {
      return this.voiceCommands[text]
    }

    // 模糊匹配（包含关键词）
    for (const [command, action] of Object.entries(this.voiceCommands)) {
      if (text.includes(command) || command.includes(text)) {
        return action
      }
    }

    // 处理带参数的指令（如"把温度调到25度"）
    return this.parseParameterizedCommand(text)
  }

  /**
   * 解析带参数的语音指令
   */
  parseParameterizedCommand(text) {
    // 温度设置
    const tempMatch = text.match(/(?:温度|调到|设置)\s*(\d+)\s*度?/)
    if (tempMatch) {
      const temperature = parseInt(tempMatch[1])
      if (temperature >= 16 && temperature <= 30) {
        return {
          device: 'airConditioner',
          action: 'setTemperature',
          params: { temperature }
        }
      }
    }

    // 亮度设置
    const brightnessMatch = text.match(/(?:亮度|调到)\s*(\d+)\s*%?/)
    if (brightnessMatch) {
      const brightness = parseInt(brightnessMatch[1])
      if (brightness >= 0 && brightness <= 100) {
        return {
          device: 'light',
          action: 'setBrightness',
          params: { brightness }
        }
      }
    }

    return null
  }

  /**
   * 模拟语音识别成功回调
   */
  simulateVoiceRecognition(mockText) {
    if (!this.isListening) {
      console.log('语音识别未启动')
      return
    }

    console.log('模拟语音识别结果:', mockText)
    const result = this.processVoiceCommand(mockText)
    this.stopListening()
    return result
  }

  /**
   * 获取所有支持的语音命令
   */
  getSupportedCommands() {
    return Object.keys(this.voiceCommands)
  }

  /**
   * 添加自定义语音命令
   */
  addCustomCommand(voiceText, deviceType, action, params = {}) {
    this.voiceCommands[voiceText] = {
      device: deviceType,
      action: action,
      params: params
    }
    console.log(`添加自定义语音命令: "${voiceText}"`)
  }

  /**
   * 获取语音识别状态
   */
  getStatus() {
    return {
      isListening: this.isListening,
      recognitionStatus: this.recognitionStatus,
      supportedCommands: this.getSupportedCommands().length
    }
  }
}

export default VoiceController