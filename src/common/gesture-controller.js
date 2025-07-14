/**
 * 手势控制模块  
 * 基于手环/手表传感器实现手势识别
 * 手势识别结果映射到语音命令，实现分层抽象
 * 参考项目：基于加速度计和陀螺仪的手势识别算法
 */

import VoiceController from './voice-controller.js'

class GestureController {
  constructor() {
    this.voiceController = new VoiceController()
    this.isGestureEnabled = false
    this.gestureCommands = this.initGestureCommands()
    
    // 传感器数据缓存
    this.sensorBuffer = []
    this.bufferSize = 50 // 缓存最近50个数据点
    
    // 手势识别参数
    this.gestureThreshold = {
      snap: { acceleration: 8.0, duration: 200 }, // 打响指
      shake: { acceleration: 6.0, count: 3 },     // 摇晃
      tap: { acceleration: 4.0, duration: 100 },  // 轻击
      twist: { rotation: 90, duration: 500 }      // 扭动
    }
    
    this.lastGestureTime = 0
    this.gestureDebounceTime = 1000 // 防抖时间1秒
  }

  /**
   * 初始化手势到语音命令的映射
   * 实现分层抽象：手势 -> 语音命令 -> 设备控制
   */
  initGestureCommands() {
    return {
      // 响指手势映射到语音命令
      'snap_single': '开灯',           // 单次响指 = "开灯"
      'snap_double': '关灯',           // 双次响指 = "关灯"
      
      // 摇晃手势
      'shake_light': '调亮一点',       // 轻摇 = "调亮一点"  
      'shake_heavy': '调暗一点',       // 重摇 = "调暗一点"
      
      // 轻击手势
      'tap_single': '开空调',          // 单击 = "开空调"
      'tap_double': '关空调',          // 双击 = "关空调"
      
      // 扭动手势  
      'twist_left': '打开窗帘',        // 左扭 = "打开窗帘"
      'twist_right': '关闭窗帘',       // 右扭 = "关闭窗帘"
      
      // 组合手势
      'lift_hand': '空调制冷',         // 抬手 = "空调制冷"
      'lower_hand': '空调制热'         // 压手 = "空调制热"
    }
  }

  /**
   * 启用手势识别
   * 实际实现中需要调用VELA的传感器API
   */
  enableGestureRecognition() {
    if (this.isGestureEnabled) {
      console.log('手势识别已启用')
      return false
    }

    this.isGestureEnabled = true
    console.log('启用手势识别功能')
    
    // 实际实现中需要调用类似以下的VELA传感器API：
    // @system.sensor.subscribeAccelerometer({
    //   interval: 'normal',
    //   success: this.onAccelerometerData.bind(this)
    // })
    // @system.sensor.subscribeGyroscope({
    //   interval: 'normal', 
    //   success: this.onGyroscopeData.bind(this)
    // })
    
    return true
  }

  /**
   * 禁用手势识别
   */
  disableGestureRecognition() {
    this.isGestureEnabled = false
    this.sensorBuffer = []
    console.log('禁用手势识别功能')
    
    // 实际实现中需要取消传感器订阅：
    // @system.sensor.unsubscribeAccelerometer()
    // @system.sensor.unsubscribeGyroscope()
  }

  /**
   * 处理加速度计数据
   * 基于三轴加速度识别手势模式
   */
  onAccelerometerData(data) {
    if (!this.isGestureEnabled) return

    // 添加时间戳
    const sensorData = {
      ...data,
      timestamp: Date.now(),
      type: 'accelerometer'
    }

    this.addToBuffer(sensorData)
    this.analyzeGesture()
  }

  /**
   * 处理陀螺仪数据  
   * 基于角速度识别旋转手势
   */
  onGyroscopeData(data) {
    if (!this.isGestureEnabled) return

    const sensorData = {
      ...data,
      timestamp: Date.now(),
      type: 'gyroscope'
    }

    this.addToBuffer(sensorData)
    this.analyzeGesture()
  }

  /**
   * 添加传感器数据到缓存
   */
  addToBuffer(data) {
    this.sensorBuffer.push(data)
    
    // 保持缓存大小
    if (this.sensorBuffer.length > this.bufferSize) {
      this.sensorBuffer.shift()
    }
  }

  /**
   * 分析手势模式
   * 基于传感器数据识别特定手势
   */
  analyzeGesture() {
    if (this.sensorBuffer.length < 10) return

    const now = Date.now()
    
    // 防抖处理
    if (now - this.lastGestureTime < this.gestureDebounceTime) {
      return
    }

    // 分析不同类型的手势
    const snapGesture = this.detectSnapGesture()
    const shakeGesture = this.detectShakeGesture() 
    const tapGesture = this.detectTapGesture()
    const twistGesture = this.detectTwistGesture()

    let detectedGesture = null

    if (snapGesture) {
      detectedGesture = snapGesture
    } else if (shakeGesture) {
      detectedGesture = shakeGesture
    } else if (tapGesture) {
      detectedGesture = tapGesture
    } else if (twistGesture) {
      detectedGesture = twistGesture
    }

    if (detectedGesture) {
      this.handleDetectedGesture(detectedGesture)
      this.lastGestureTime = now
    }
  }

  /**
   * 检测响指手势
   * 基于急剧的加速度变化
   */
  detectSnapGesture() {
    const recentData = this.getRecentData('accelerometer', 200)
    if (recentData.length < 5) return null

    // 计算加速度变化率
    let maxAcceleration = 0
    for (let i = 1; i < recentData.length; i++) {
      const current = recentData[i]
      const prev = recentData[i-1]
      
      const acceleration = Math.sqrt(
        Math.pow(current.x - prev.x, 2) +
        Math.pow(current.y - prev.y, 2) + 
        Math.pow(current.z - prev.z, 2)
      )
      
      maxAcceleration = Math.max(maxAcceleration, acceleration)
    }

    if (maxAcceleration > this.gestureThreshold.snap.acceleration) {
      // 检测单次或双次响指
      const snapCount = this.countRapidChanges(recentData, 500)
      return snapCount >= 2 ? 'snap_double' : 'snap_single'
    }

    return null
  }

  /**
   * 检测摇晃手势
   */
  detectShakeGesture() {
    const recentData = this.getRecentData('accelerometer', 1000)
    if (recentData.length < 10) return null

    const shakeCount = this.countRapidChanges(recentData, 1000)
    const avgAcceleration = this.calculateAverageAcceleration(recentData)

    if (shakeCount >= this.gestureThreshold.shake.count) {
      return avgAcceleration > 7.0 ? 'shake_heavy' : 'shake_light'
    }

    return null
  }

  /**
   * 检测轻击手势
   */
  detectTapGesture() {
    const recentData = this.getRecentData('accelerometer', 300)
    if (recentData.length < 3) return null

    const tapCount = this.countSharpPeaks(recentData)
    return tapCount >= 2 ? 'tap_double' : (tapCount === 1 ? 'tap_single' : null)
  }

  /**
   * 检测扭动手势
   * 基于陀螺仪数据
   */
  detectTwistGesture() {
    const recentData = this.getRecentData('gyroscope', 500)
    if (recentData.length < 5) return null

    let totalRotation = 0
    for (const data of recentData) {
      totalRotation += Math.abs(data.z || 0) // Z轴旋转
    }

    if (totalRotation > this.gestureThreshold.twist.rotation) {
      // 判断旋转方向
      const avgZ = recentData.reduce((sum, d) => sum + (d.z || 0), 0) / recentData.length
      return avgZ > 0 ? 'twist_right' : 'twist_left'
    }

    return null
  }

  /**
   * 处理检测到的手势
   * 将手势映射为语音命令并执行
   */
  handleDetectedGesture(gestureType) {
    const voiceCommand = this.gestureCommands[gestureType]
    
    if (voiceCommand) {
      console.log(`检测到手势: ${gestureType} -> 映射语音命令: "${voiceCommand}"`)
      
      // 通过语音控制器执行命令，实现分层抽象
      const result = this.voiceController.processVoiceCommand(voiceCommand)
      
      return {
        gesture: gestureType,
        voiceCommand: voiceCommand,
        result: result
      }
    } else {
      console.log(`未知手势: ${gestureType}`)
      return null
    }
  }

  /**
   * 模拟手势输入（用于测试）
   */
  simulateGesture(gestureType) {
    if (!this.isGestureEnabled) {
      console.log('手势识别未启用')
      return null
    }

    console.log(`模拟手势: ${gestureType}`)
    return this.handleDetectedGesture(gestureType)
  }

  /**
   * 辅助方法：获取指定时间范围内的传感器数据
   */
  getRecentData(type, timeWindow) {
    const now = Date.now()
    return this.sensorBuffer.filter(data => 
      data.type === type && (now - data.timestamp) <= timeWindow
    )
  }

  /**
   * 辅助方法：计算急剧变化次数
   */
  countRapidChanges(data, threshold) {
    let count = 0
    for (let i = 1; i < data.length; i++) {
      const change = Math.abs(data[i].x - data[i-1].x) + 
                    Math.abs(data[i].y - data[i-1].y) + 
                    Math.abs(data[i].z - data[i-1].z)
      if (change > threshold) count++
    }
    return count
  }

  /**
   * 辅助方法：计算平均加速度
   */
  calculateAverageAcceleration(data) {
    if (data.length === 0) return 0
    
    const sum = data.reduce((acc, d) => 
      acc + Math.sqrt(d.x*d.x + d.y*d.y + d.z*d.z), 0
    )
    return sum / data.length
  }

  /**
   * 辅助方法：计算尖锐峰值数量
   */
  countSharpPeaks(data) {
    let peaks = 0
    for (let i = 1; i < data.length - 1; i++) {
      const curr = Math.sqrt(data[i].x*data[i].x + data[i].y*data[i].y + data[i].z*data[i].z)
      const prev = Math.sqrt(data[i-1].x*data[i-1].x + data[i-1].y*data[i-1].y + data[i-1].z*data[i-1].z)
      const next = Math.sqrt(data[i+1].x*data[i+1].x + data[i+1].y*data[i+1].y + data[i+1].z*data[i+1].z)
      
      if (curr > prev && curr > next && curr > this.gestureThreshold.tap.acceleration) {
        peaks++
      }
    }
    return peaks
  }

  /**
   * 添加自定义手势命令
   */
  addCustomGesture(gestureType, voiceCommand) {
    this.gestureCommands[gestureType] = voiceCommand
    console.log(`添加自定义手势: ${gestureType} -> "${voiceCommand}"`)
  }

  /**
   * 获取所有支持的手势
   */
  getSupportedGestures() {
    return Object.keys(this.gestureCommands)
  }

  /**
   * 获取手势控制状态
   */
  getStatus() {
    return {
      isEnabled: this.isGestureEnabled,
      supportedGestures: this.getSupportedGestures().length,
      bufferSize: this.sensorBuffer.length,
      voiceControllerStatus: this.voiceController.getStatus()
    }
  }
}

export default GestureController