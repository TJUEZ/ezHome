import * as tf from '@tensorflow/tfjs';
import { MotionRecognitionResult } from '../types';

class MotionService {
  private model: tf.LayersModel | null = null;
  private isDetecting = false;
  private accelerometerData: number[][] = [];
  private readonly windowSize = 50; // 时间窗口大小
  private readonly sampleRate = 20; // 采样率 (Hz)
  private onResultCallback: ((result: MotionRecognitionResult) => void) | null = null;
  private threshold = 0.7; // 检测阈值
  
  // 动作标签
  private readonly actionLabels = [
    'idle',        // 静止
    'shake',       // 摇晃
    'tap',         // 轻敲
    'rotate',      // 旋转
    'wave',        // 挥手
    'flip'         // 翻转
  ];
  
  /**
   * 初始化动作识别
   */
  async initialize(): Promise<boolean> {
    try {
      // 检查设备运动API支持
      if (!this.checkDeviceMotionSupport()) {
        console.warn('设备不支持运动传感器');
        return false;
      }
      
      // 加载或创建LSTM模型
      await this.loadOrCreateModel();
      
      console.log('动作识别初始化成功');
      return true;
    } catch (error) {
      console.error('动作识别初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 检查设备运动API支持
   */
  private checkDeviceMotionSupport(): boolean {
    return 'DeviceMotionEvent' in window && typeof (DeviceMotionEvent as any).requestPermission === 'function';
  }
  
  /**
   * 加载或创建LSTM模型
   */
  private async loadOrCreateModel(): Promise<void> {
    try {
      // 尝试加载预训练模型
      // this.model = await tf.loadLayersModel('/models/motion_lstm.json');
      
      // 如果没有预训练模型，创建一个简单的LSTM模型
      this.model = this.createLSTMModel();
      
      console.log('LSTM模型加载成功');
    } catch (error) {
      console.warn('加载预训练模型失败，使用默认模型:', error);
      this.model = this.createLSTMModel();
    }
  }
  
  /**
   * 创建LSTM模型
   */
  private createLSTMModel(): tf.LayersModel {
    const model = tf.sequential({
      layers: [
        tf.layers.lstm({
          units: 64,
          returnSequences: true,
          inputShape: [this.windowSize, 3] // [时间步, 特征数(x,y,z)]
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.lstm({
          units: 32,
          returnSequences: false
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: this.actionLabels.length,
          activation: 'softmax'
        })
      ]
    });
    
    model.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });
    
    return model;
  }
  
  /**
   * 开始动作检测
   */
  async startDetection(): Promise<boolean> {
    try {
      if (this.isDetecting) {
        console.warn('动作检测已在运行');
        return false;
      }
      
      // 请求设备运动权限（iOS 13+）
      if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
        const permission = await (DeviceMotionEvent as any).requestPermission();
        if (permission !== 'granted') {
          console.error('设备运动权限被拒绝');
          return false;
        }
      }
      
      // 开始监听加速度数据
      window.addEventListener('devicemotion', this.handleDeviceMotion.bind(this));
      
      this.isDetecting = true;
      this.accelerometerData = [];
      
      console.log('开始动作检测');
      return true;
    } catch (error) {
      console.error('启动动作检测失败:', error);
      return false;
    }
  }
  
  /**
   * 停止动作检测
   */
  stopDetection(): void {
    try {
      this.isDetecting = false;
      window.removeEventListener('devicemotion', this.handleDeviceMotion.bind(this));
      this.accelerometerData = [];
      
      console.log('停止动作检测');
    } catch (error) {
      console.error('停止动作检测失败:', error);
    }
  }
  
  /**
   * 处理设备运动数据
   */
  private handleDeviceMotion(event: DeviceMotionEvent): void {
    if (!this.isDetecting || !event.accelerationIncludingGravity) {
      return;
    }
    
    const { x, y, z } = event.accelerationIncludingGravity;
    
    // 过滤无效数据
    if (x === null || y === null || z === null) {
      return;
    }
    
    // 添加到数据窗口
    this.accelerometerData.push([x, y, z]);
    
    // 保持窗口大小
    if (this.accelerometerData.length > this.windowSize) {
      this.accelerometerData.shift();
    }
    
    // 当窗口填满时进行预测
    if (this.accelerometerData.length === this.windowSize) {
      this.predictMotion();
    }
  }
  
  /**
   * 预测动作
   */
  private async predictMotion(): Promise<void> {
    if (!this.model || this.accelerometerData.length < this.windowSize) {
      return;
    }
    
    try {
      // 数据预处理
      const normalizedData = this.normalizeData(this.accelerometerData);
      
      // 转换为张量
      const inputTensor = tf.tensor3d([normalizedData], [1, this.windowSize, 3]);
      
      // 模型预测
      const prediction = this.model.predict(inputTensor) as tf.Tensor;
      const probabilities = await prediction.data();
      
      // 获取最高概率的动作
      const maxIndex = probabilities.indexOf(Math.max(...probabilities));
      const confidence = probabilities[maxIndex];
      const action = this.actionLabels[maxIndex];
      
      // 清理张量
      inputTensor.dispose();
      prediction.dispose();
      
      // 只有当置信度足够高时才触发回调
      if (confidence > 0.7 && action !== 'idle') {
        const result: MotionRecognitionResult = {
          action,
          confidence,
          accelerometer: {
            x: this.accelerometerData[this.accelerometerData.length - 1][0],
            y: this.accelerometerData[this.accelerometerData.length - 1][1],
            z: this.accelerometerData[this.accelerometerData.length - 1][2]
          }
        };
        
        if (this.onResultCallback) {
          this.onResultCallback(result);
        }
      }
    } catch (error) {
      console.error('动作预测失败:', error);
    }
  }
  
  /**
   * 数据归一化
   */
  private normalizeData(data: number[][]): number[][] {
    const normalized: number[][] = [];
    
    // 计算每个轴的均值和标准差
    const means = [0, 1, 2].map(axis => {
      const values = data.map(point => point[axis]);
      return values.reduce((sum, val) => sum + val, 0) / values.length;
    });
    
    const stds = [0, 1, 2].map(axis => {
      const values = data.map(point => point[axis]);
      const variance = values.reduce((sum, val) => sum + Math.pow(val - means[axis], 2), 0) / values.length;
      return Math.sqrt(variance);
    });
    
    // 标准化数据
    for (const point of data) {
      const normalizedPoint = point.map((value, axis) => {
        return stds[axis] > 0 ? (value - means[axis]) / stds[axis] : 0;
      });
      normalized.push(normalizedPoint);
    }
    
    return normalized;
  }
  
  /**
   * 设置结果回调
   */
  setResultCallback(callback: (result: MotionRecognitionResult) => void): void {
    this.onResultCallback = callback;
  }
  
  /**
   * 获取检测状态
   */
  getDetectionStatus(): boolean {
    return this.isDetecting;
  }
  
  /**
   * 获取当前加速度数据
   */
  getCurrentAcceleration(): { x: number; y: number; z: number } | null {
    if (this.accelerometerData.length === 0) {
      return null;
    }
    
    const latest = this.accelerometerData[this.accelerometerData.length - 1];
    return { x: latest[0], y: latest[1], z: latest[2] };
  }
  
  /**
   * 设置检测灵敏度
   */
  setSensitivity(sensitivity: number): void {
    this.threshold = sensitivity;
  }
}

// 导出单例实例
export const motionService = new MotionService();