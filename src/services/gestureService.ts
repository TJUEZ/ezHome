import { Hands, Results } from '@mediapipe/hands';
import { GestureRecognitionResult } from '../types';

class GestureService {
  private hands: Hands | null = null;
  private isDetecting = false;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private onResultCallback: ((result: GestureRecognitionResult) => void) | null = null;
  
  /**
   * 初始化手势识别
   */
  async initialize(): Promise<boolean> {
    try {
      // 初始化MediaPipe Hands
      this.hands = new Hands({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
      });
      
      // 配置手势识别参数
      this.hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });
      
      // 设置结果回调
      this.hands.onResults(this.onResults.bind(this));
      
      console.log('手势识别初始化成功');
      return true;
    } catch (error) {
      console.error('手势识别初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 开始手势检测
   */
  async startDetection(videoElement: HTMLVideoElement, canvasElement: HTMLCanvasElement): Promise<boolean> {
    try {
      if (this.isDetecting) {
        console.warn('手势检测已在运行');
        return false;
      }
      
      this.videoElement = videoElement;
      this.canvasElement = canvasElement;
      
      // 获取摄像头权限
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });
      
      this.videoElement.srcObject = stream;
      this.videoElement.play();
      
      this.isDetecting = true;
      this.detectGestures();
      
      console.log('开始手势检测');
      return true;
    } catch (error) {
      console.error('启动手势检测失败:', error);
      return false;
    }
  }
  
  /**
   * 停止手势检测
   */
  stopDetection(): void {
    try {
      this.isDetecting = false;
      
      if (this.videoElement && this.videoElement.srcObject) {
        const stream = this.videoElement.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        this.videoElement.srcObject = null;
      }
      
      console.log('停止手势检测');
    } catch (error) {
      console.error('停止手势检测失败:', error);
    }
  }
  
  /**
   * 检测手势循环
   */
  private async detectGestures(): Promise<void> {
    if (!this.isDetecting || !this.hands || !this.videoElement) {
      return;
    }
    
    try {
      await this.hands.send({ image: this.videoElement });
    } catch (error) {
      console.error('手势检测处理失败:', error);
    }
    
    if (this.isDetecting) {
      requestAnimationFrame(() => this.detectGestures());
    }
  }
  
  /**
   * 处理手势识别结果
   */
  private onResults(results: Results): void {
    if (!this.canvasElement) return;
    
    const canvasCtx = this.canvasElement.getContext('2d');
    if (!canvasCtx) return;
    
    // 清空画布
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    
    // 绘制视频帧
    if (this.videoElement) {
      canvasCtx.drawImage(this.videoElement, 0, 0, this.canvasElement.width, this.canvasElement.height);
    }
    
    // 处理手势数据
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      for (const landmarks of results.multiHandLandmarks) {
        // 绘制手部关键点
        this.drawLandmarks(canvasCtx, landmarks);
        
        // 识别手势
        const gesture = this.recognizeGesture(landmarks);
        if (gesture && this.onResultCallback) {
          this.onResultCallback(gesture);
        }
      }
    }
    
    canvasCtx.restore();
  }
  
  /**
   * 绘制手部关键点
   */
  private drawLandmarks(ctx: CanvasRenderingContext2D, landmarks: any[]): void {
    ctx.fillStyle = '#FF0000';
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;
    
    // 绘制关键点
    landmarks.forEach((landmark) => {
      const x = landmark.x * this.canvasElement!.width;
      const y = landmark.y * this.canvasElement!.height;
      
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fill();
    });
    
    // 绘制连接线（简化版本）
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], // 拇指
      [0, 5], [5, 6], [6, 7], [7, 8], // 食指
      [0, 9], [9, 10], [10, 11], [11, 12], // 中指
      [0, 13], [13, 14], [14, 15], [15, 16], // 无名指
      [0, 17], [17, 18], [18, 19], [19, 20] // 小指
    ];
    
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      if (startPoint && endPoint) {
        ctx.beginPath();
        ctx.moveTo(
          startPoint.x * this.canvasElement!.width,
          startPoint.y * this.canvasElement!.height
        );
        ctx.lineTo(
          endPoint.x * this.canvasElement!.width,
          endPoint.y * this.canvasElement!.height
        );
        ctx.stroke();
      }
    });
  }
  
  /**
   * 识别手势（简化版本）
   */
  private recognizeGesture(landmarks: any[]): GestureRecognitionResult | null {
    try {
      // 获取关键点坐标
      const thumb_tip = landmarks[4];
      const thumb_ip = landmarks[3];
      const index_tip = landmarks[8];
      const index_pip = landmarks[6];
      const middle_tip = landmarks[12];
      const middle_pip = landmarks[10];
      const ring_tip = landmarks[16];
      const ring_pip = landmarks[14];
      const pinky_tip = landmarks[20];
      const pinky_pip = landmarks[18];
      
      // 判断手指是否伸直
      const isThumbUp = thumb_tip.y < thumb_ip.y;
      const isIndexUp = index_tip.y < index_pip.y;
      const isMiddleUp = middle_tip.y < middle_pip.y;
      const isRingUp = ring_tip.y < ring_pip.y;
      const isPinkyUp = pinky_tip.y < pinky_pip.y;
      
      // 识别具体手势
      if (isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp) {
        return {
          gesture: 'point',
          confidence: 0.9,
          landmarks: landmarks.map(l => ({ x: l.x, y: l.y, z: l.z }))
        };
      }
      
      if (isIndexUp && isMiddleUp && !isRingUp && !isPinkyUp) {
        return {
          gesture: 'peace',
          confidence: 0.85,
          landmarks: landmarks.map(l => ({ x: l.x, y: l.y, z: l.z }))
        };
      }
      
      if (isThumbUp && !isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp) {
        return {
          gesture: 'thumbs_up',
          confidence: 0.9,
          landmarks: landmarks.map(l => ({ x: l.x, y: l.y, z: l.z }))
        };
      }
      
      if (isIndexUp && isMiddleUp && isRingUp && isPinkyUp && isThumbUp) {
        return {
          gesture: 'open_hand',
          confidence: 0.8,
          landmarks: landmarks.map(l => ({ x: l.x, y: l.y, z: l.z }))
        };
      }
      
      if (!isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp) {
        return {
          gesture: 'fist',
          confidence: 0.8,
          landmarks: landmarks.map(l => ({ x: l.x, y: l.y, z: l.z }))
        };
      }
      
      return null;
    } catch (error) {
      console.error('手势识别失败:', error);
      return null;
    }
  }
  
  /**
   * 设置结果回调
   */
  setResultCallback(callback: (result: GestureRecognitionResult) => void): void {
    this.onResultCallback = callback;
  }
  
  /**
   * 获取检测状态
   */
  getDetectionStatus(): boolean {
    return this.isDetecting;
  }
  
  /**
   * 设置检测灵敏度
   */
  setSensitivity(sensitivity: number): void {
    if (this.hands) {
      this.hands.setOptions({
        minDetectionConfidence: sensitivity,
        minTrackingConfidence: sensitivity
      });
    }
  }
}

// 导出单例实例
export const gestureService = new GestureService();