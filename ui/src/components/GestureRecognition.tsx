import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import { GestureBindingManager, GestureBinding, GestureLearningSession } from '../services/GestureBindingManager';

// MediaPipe Hands 类型定义
interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

interface HandResults {
  multiHandLandmarks: HandLandmark[][];
  multiHandedness: Array<{ label: string; score: number }>;
}

interface GestureResult {
  gesture: string;
  confidence: number;
  timestamp: number;
}

interface GestureRecognitionProps {
  onGestureDetected: (gesture: string, confidence: number) => void;
  isActive: boolean;
  onError?: (error: string) => void;
  gestureBindingManager?: GestureBindingManager;
  onControlDevice?: (deviceId: string, action: string, value?: any) => Promise<void>;
  isLearningMode?: boolean;
  onLearningComplete?: () => void;
}

// 手势类型定义
const GESTURE_TYPES = {
  SNAP: 'snap',        // 响指
  NOD: 'nod',          // 点头 (通过手部上下移动模拟)
  SHAKE: 'shake',      // 摇头 (通过手部左右移动模拟)
  WAVE: 'wave',        // 挥手
  FIST: 'fist',        // 握拳
  OPEN_PALM: 'open_palm', // 张开手掌
  THUMBS_UP: 'thumbs_up', // 竖拇指
  PEACE: 'peace'       // V字手势
} as const;

type GestureType = typeof GESTURE_TYPES[keyof typeof GESTURE_TYPES];

const GestureRecognition: React.FC<GestureRecognitionProps> = ({
  onGestureDetected,
  isActive,
  onError,
  gestureBindingManager,
  onControlDevice,
  isLearningMode = false,
  onLearningComplete
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentGesture, setCurrentGesture] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(0);
  const [fps, setFps] = useState<number>(0);
  const [gestureHistory, setGestureHistory] = useState<GestureResult[]>([]);
  const [learningSession, setLearningSession] = useState<GestureLearningSession | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  
  // MediaPipe Hands 实例
  const handsRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  
  // 手势识别状态
  const previousLandmarksRef = useRef<HandLandmark[][]>([]);
  const gestureBufferRef = useRef<GestureResult[]>([]);
  const GESTURE_BUFFER_SIZE = 5; // 用于平滑手势识别
  const CONFIDENCE_THRESHOLD = 0.7; // 置信度阈值
  const GESTURE_COOLDOWN = 1000; // 手势识别冷却时间(ms)
  const lastGestureTimeRef = useRef<number>(0);

  // 初始化MediaPipe Hands
  const initializeMediaPipe = useCallback(async () => {
    try {
      // 动态导入MediaPipe
      const { Hands } = await import('@mediapipe/hands');
      
      const hands = new Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
      });
      
      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1, // 0-2, 1为平衡性能和准确性
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.5
      });
      
      hands.onResults(onHandsResults);
      handsRef.current = hands;
      
      return true;
    } catch (error) {
      console.error('MediaPipe初始化失败:', error);
      onError?.('MediaPipe初始化失败');
      return false;
    }
  }, [onError]);

  // 初始化摄像头
  const initializeCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
          facingMode: 'user'
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        
        return new Promise<boolean>((resolve) => {
          videoRef.current!.onloadedmetadata = () => {
            videoRef.current!.play();
            resolve(true);
          };
        });
      }
      return false;
    } catch (error) {
      console.error('摄像头初始化失败:', error);
      onError?.('摄像头访问失败，请检查权限设置');
      return false;
    }
  }, [onError]);

  // 手势识别结果处理
  const onHandsResults = useCallback((results: HandResults) => {
    if (!canvasRef.current || !videoRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    
    // 清空画布（保持透明）
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      // 绘制手部关键点
      drawHandLandmarks(ctx, results.multiHandLandmarks);
      
      // 识别手势
      const gesture = recognizeGesture(results.multiHandLandmarks);
      if (gesture) {
        processGestureResult(gesture, results.multiHandLandmarks);
      }
    }
    
    // 更新FPS
    updateFPS();
  }, []);

  // 绘制手部关键点
  const drawHandLandmarks = (ctx: CanvasRenderingContext2D, landmarks: HandLandmark[][]) => {
    landmarks.forEach((handLandmarks) => {
      // 绘制关键点
      ctx.fillStyle = '#FF0000';
      handLandmarks.forEach((landmark) => {
        const x = landmark.x * ctx.canvas.width;
        const y = landmark.y * ctx.canvas.height;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fill();
      });
      
      // 绘制连接线
      ctx.strokeStyle = '#00FF00';
      ctx.lineWidth = 2;
      drawHandConnections(ctx, handLandmarks);
    });
  };

  // 绘制手部连接线
  const drawHandConnections = (ctx: CanvasRenderingContext2D, landmarks: HandLandmark[]) => {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], // 拇指
      [0, 5], [5, 6], [6, 7], [7, 8], // 食指
      [0, 9], [9, 10], [10, 11], [11, 12], // 中指
      [0, 13], [13, 14], [14, 15], [15, 16], // 无名指
      [0, 17], [17, 18], [18, 19], [19, 20], // 小指
      [5, 9], [9, 13], [13, 17] // 手掌连接
    ];
    
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      ctx.beginPath();
      ctx.moveTo(startPoint.x * ctx.canvas.width, startPoint.y * ctx.canvas.height);
      ctx.lineTo(endPoint.x * ctx.canvas.width, endPoint.y * ctx.canvas.height);
      ctx.stroke();
    });
  };

  // 手势识别算法
  const recognizeGesture = (landmarks: HandLandmark[][]): GestureResult | null => {
    if (landmarks.length === 0) return null;
    
    const handLandmarks = landmarks[0]; // 使用第一只手
    
    // 计算各种手势特征
    const fingerStates = getFingerStates(handLandmarks);
    const handMovement = getHandMovement(handLandmarks);
    
    let gesture: GestureType | null = null;
    let confidence = 0;
    
    // 识别不同手势
    if (isOpenPalm(fingerStates)) {
      gesture = GESTURE_TYPES.OPEN_PALM;
      confidence = 0.9;
    } else if (isFist(fingerStates)) {
      gesture = GESTURE_TYPES.FIST;
      confidence = 0.85;
    } else if (isThumbsUp(fingerStates)) {
      gesture = GESTURE_TYPES.THUMBS_UP;
      confidence = 0.8;
    } else if (isPeaceSign(fingerStates)) {
      gesture = GESTURE_TYPES.PEACE;
      confidence = 0.8;
    } else if (isSnapGesture(fingerStates, handMovement)) {
      gesture = GESTURE_TYPES.SNAP;
      confidence = 0.75;
    } else if (isWaveGesture(handMovement)) {
      gesture = GESTURE_TYPES.WAVE;
      confidence = 0.7;
    }
    
    if (gesture && confidence >= CONFIDENCE_THRESHOLD) {
      return {
        gesture,
        confidence,
        timestamp: Date.now()
      };
    }
    
    return null;
  };

  // 获取手指状态（伸展/弯曲）
  const getFingerStates = (landmarks: HandLandmark[]) => {
    const fingerTips = [4, 8, 12, 16, 20]; // 拇指、食指、中指、无名指、小指尖
    const fingerPips = [3, 6, 10, 14, 18]; // 对应的PIP关节
    
    return fingerTips.map((tip, index) => {
      const tipY = landmarks[tip].y;
      const pipY = landmarks[fingerPips[index]].y;
      
      // 拇指特殊处理（横向比较）
      if (index === 0) {
        return landmarks[tip].x > landmarks[fingerPips[index]].x;
      }
      
      // 其他手指纵向比较
      return tipY < pipY;
    });
  };

  // 获取手部移动信息
  const getHandMovement = (landmarks: HandLandmark[]) => {
    const currentWrist = landmarks[0];
    const previousLandmarks = previousLandmarksRef.current;
    
    if (previousLandmarks.length === 0) {
      previousLandmarksRef.current = [landmarks];
      return { dx: 0, dy: 0, speed: 0 };
    }
    
    const previousWrist = previousLandmarks[previousLandmarks.length - 1][0];
    const dx = currentWrist.x - previousWrist.x;
    const dy = currentWrist.y - previousWrist.y;
    const speed = Math.sqrt(dx * dx + dy * dy);
    
    // 保持最近几帧的数据
    previousLandmarksRef.current.push(landmarks);
    if (previousLandmarksRef.current.length > 10) {
      previousLandmarksRef.current.shift();
    }
    
    return { dx, dy, speed };
  };

  // 手势识别函数
  const isOpenPalm = (fingerStates: boolean[]) => {
    return fingerStates.every(state => state); // 所有手指都伸展
  };

  const isFist = (fingerStates: boolean[]) => {
    return fingerStates.slice(1).every(state => !state); // 除拇指外都弯曲
  };

  const isThumbsUp = (fingerStates: boolean[]) => {
    return fingerStates[0] && fingerStates.slice(1).every(state => !state);
  };

  const isPeaceSign = (fingerStates: boolean[]) => {
    return !fingerStates[0] && fingerStates[1] && fingerStates[2] && !fingerStates[3] && !fingerStates[4];
  };

  const isSnapGesture = (fingerStates: boolean[], movement: any) => {
    // 简化的响指检测：拇指和中指接近且有快速移动
    return !fingerStates[0] && !fingerStates[2] && movement.speed > 0.05;
  };

  const isWaveGesture = (movement: any) => {
    // 挥手检测：左右快速移动
    return Math.abs(movement.dx) > 0.03 && movement.speed > 0.02;
  };

  // 处理手势识别结果
  const processGestureResult = async (gestureResult: GestureResult, handLandmarks?: HandLandmark[][]) => {
    const now = Date.now();
    
    // 检查冷却时间
    if (now - lastGestureTimeRef.current < GESTURE_COOLDOWN) {
      return;
    }
    
    // 添加到缓冲区
    gestureBufferRef.current.push(gestureResult);
    if (gestureBufferRef.current.length > GESTURE_BUFFER_SIZE) {
      gestureBufferRef.current.shift();
    }
    
    // 分析缓冲区中的手势
    const recentGestures = gestureBufferRef.current.filter(
      g => now - g.timestamp < 500 // 最近500ms的手势
    );
    
    if (recentGestures.length >= 3) {
      const gestureCount = recentGestures.reduce((acc, g) => {
        acc[g.gesture] = (acc[g.gesture] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const dominantGesture = Object.entries(gestureCount)
        .sort(([,a], [,b]) => b - a)[0];
      
      if (dominantGesture && dominantGesture[1] >= 2) {
        const avgConfidence = recentGestures
          .filter(g => g.gesture === dominantGesture[0])
          .reduce((sum, g) => sum + g.confidence, 0) / dominantGesture[1];
        
        setCurrentGesture(dominantGesture[0]);
        setConfidence(avgConfidence);
        
        // 如果是学习模式，添加样本到学习会话
        if (isLearningMode && learningSession && gestureBindingManager) {
          const gestureData = {
            type: dominantGesture[0] as GestureType,
            confidence: avgConfidence,
            landmarks: handLandmarks,
            timestamp: now
          };
          
          const success = gestureBindingManager.addGestureSample(gestureData);
          if (success && onLearningComplete) {
            // 检查学习是否完成
            const session = gestureBindingManager.getCurrentLearningSession();
            if (!session) {
              onLearningComplete();
            }
          }
        }
        
        // 如果是监控模式，处理手势绑定
        if (isMonitoring && gestureBindingManager && onControlDevice) {
          await gestureBindingManager.handleDetectedGesture(
            dominantGesture[0] as GestureType,
            avgConfidence,
            handLandmarks ? { landmarks: handLandmarks, timestamp: now } : undefined,
            onControlDevice
          );
        }
        
        // 触发回调
        onGestureDetected(dominantGesture[0], avgConfidence);
        lastGestureTimeRef.current = now;
        
        // 更新历史记录
        setGestureHistory(prev => [
          ...prev.slice(-9), // 保持最近10个
          { gesture: dominantGesture[0], confidence: avgConfidence, timestamp: now }
        ]);
        
        // 清空缓冲区
        gestureBufferRef.current = [];
      }
    }
  };

  // 更新FPS
  const updateFPS = () => {
    const now = performance.now();
    frameCountRef.current++;
    
    if (now - lastFrameTimeRef.current >= 1000) {
      setFps(Math.round((frameCountRef.current * 1000) / (now - lastFrameTimeRef.current)));
      frameCountRef.current = 0;
      lastFrameTimeRef.current = now;
    }
  };

  // 处理视频帧
  const processFrame = useCallback(async () => {
    if (!isActive || !handsRef.current || !videoRef.current) {
      return;
    }
    
    try {
      await handsRef.current.send({ image: videoRef.current });
    } catch (error) {
      console.error('处理视频帧失败:', error);
    }
    
    animationFrameRef.current = requestAnimationFrame(processFrame);
  }, [isActive]);

  // 监听学习会话状态
  useEffect(() => {
    if (gestureBindingManager) {
      const checkLearningSession = () => {
        const session = gestureBindingManager.getCurrentLearningSession();
        setLearningSession(session);
      };
      
      const interval = setInterval(checkLearningSession, 500);
      return () => clearInterval(interval);
    }
  }, [gestureBindingManager]);

  // 监听监控状态
  useEffect(() => {
    if (gestureBindingManager && isActive && !isLearningMode) {
      gestureBindingManager.startMonitoring(
        (gesture, binding) => {
          console.log('手势检测到:', gesture, binding);
        },
        (command, success) => {
          console.log('指令执行:', command, success ? '成功' : '失败');
        }
      );
      setIsMonitoring(true);
    } else if (gestureBindingManager) {
      gestureBindingManager.stopMonitoring();
      setIsMonitoring(false);
    }
  }, [gestureBindingManager, isActive, isLearningMode]);

  // 初始化
  useEffect(() => {
    const initialize = async () => {
      if (!isActive) return;
      
      try {
        // 初始化TensorFlow.js
        await tf.ready();
        
        // 初始化MediaPipe和摄像头
        const [mediaPipeSuccess, cameraSuccess] = await Promise.all([
          initializeMediaPipe(),
          initializeCamera()
        ]);
        
        if (mediaPipeSuccess && cameraSuccess) {
          setIsInitialized(true);
          // 开始处理视频帧
          processFrame();
        }
      } catch (error) {
        console.error('初始化失败:', error);
        onError?.('手势识别初始化失败');
      }
    };
    
    initialize();
    
    return () => {
      // 清理资源
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      setIsInitialized(false);
    };
  }, [isActive, initializeMediaPipe, initializeCamera, processFrame]);

  // 设置画布尺寸
  useEffect(() => {
    if (canvasRef.current && videoRef.current) {
      const canvas = canvasRef.current;
      canvas.width = 320; // 手环适配的小尺寸
      canvas.height = 240;
    }
  }, [isInitialized]);

  if (!isActive) {
    return null;
  }

  return (
    <div className="gesture-recognition">
      <div className="camera-container">
        <video
          ref={videoRef}
          className="gesture-video"
          playsInline
          muted
          autoPlay
        />
        <canvas
          ref={canvasRef}
          className="gesture-canvas"
        />
        
        {/* 学习模式覆盖层 */}
        {isLearningMode && learningSession && (
          <div className="learning-overlay">
            <div className="learning-info">
              <h4>学习模式</h4>
              <p>手势: {learningSession.gestureName}</p>
              <p>样本: {learningSession.samples.length}/3</p>
              <div className="learning-progress">
                <div 
                  className="progress-fill"
                  style={{ width: `${(learningSession.samples.length / 3) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className="gesture-info">
        <div className="status-indicator">
          <span className={`status-dot ${isInitialized ? 'active' : 'inactive'}`} />
          <span className="status-text">
            {isLearningMode ? '学习模式' :
             isMonitoring ? '监控中' :
             isInitialized ? '识别中' : '初始化中...'}
          </span>
        </div>
        
        {currentGesture && (
          <div className="current-gesture">
            <span className="gesture-name">{currentGesture}</span>
            <span className="gesture-confidence">{(confidence * 100).toFixed(1)}%</span>
          </div>
        )}
        
        <div className="performance-info">
          <span className="fps">FPS: {fps}</span>
          {gestureBindingManager && (
            <span className="bindings-count">
              绑定: {gestureBindingManager.getActiveBindings().length}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default GestureRecognition;