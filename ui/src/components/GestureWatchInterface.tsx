import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import { GestureBindingManager, GestureBinding, GestureLearningSession } from '../services/GestureBindingManager';
import { SmartCommandManager } from '../services/SmartCommandManager';
import '../styles/GestureWatchInterface.css';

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

interface GestureWatchInterfaceProps {
  onGestureDetected: (gesture: string, confidence: number) => void;
  isActive: boolean;
  onError?: (error: string) => void;
  gestureBindingManager?: GestureBindingManager;
  smartCommandManager?: SmartCommandManager;
  onControlDevice?: (deviceId: string, action: string, value?: any) => Promise<void>;
  onClose?: () => void;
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

// 预定义手势类型
const PREDEFINED_GESTURES = [
  { type: 'snap', name: '响指', description: '快速弹响手指' },
  { type: 'wave', name: '挥手', description: '左右挥动手掌' },
  { type: 'fist', name: '握拳', description: '紧握拳头' },
  { type: 'open_palm', name: '张开手掌', description: '完全张开手掌' },
  { type: 'thumbs_up', name: '竖拇指', description: '竖起拇指点赞' },
  { type: 'peace', name: 'V字手势', description: '食指和中指呈V字' }
];

// 手势名称映射表（英文到中文）
const GESTURE_NAME_MAP: { [key: string]: string } = {
  'snap': '响指',
  'wave': '挥手', 
  'fist': '握拳',
  'open_palm': '张开手掌',
  'thumbs_up': '竖拇指',
  'peace': 'V字手势',
  'nod': '点头',
  'shake': '摇头'
};

// 将英文手势名称转换为中文显示
const getGestureDisplayName = (gestureName: string): string => {
  return GESTURE_NAME_MAP[gestureName] || gestureName;
};

// 常用指令模板
const COMMAND_TEMPLATES = [
  '打开客厅灯',
  '关闭客厅灯',
  '调亮客厅灯',
  '调暗客厅灯',
  '打开空调',
  '关闭空调',
  '调高温度',
  '调低温度',
  '播放音乐',
  '暂停音乐',
  '增大音量',
  '减小音量'
];

const GestureWatchInterface: React.FC<GestureWatchInterfaceProps> = ({
  onGestureDetected,
  isActive,
  onError,
  gestureBindingManager,
  smartCommandManager,
  onControlDevice,
  onClose
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentGesture, setCurrentGesture] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(0);
  const [fps, setFps] = useState<number>(0);
  const [gestureHistory, setGestureHistory] = useState<GestureResult[]>([]);
  
  // 配置界面状态
  const [showConfig, setShowConfig] = useState(false);
  const [bindings, setBindings] = useState<GestureBinding[]>([]);
  const [learningSession, setLearningSession] = useState<GestureLearningSession | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [selectedGestureType, setSelectedGestureType] = useState('');
  const [selectedCommand, setSelectedCommand] = useState('');
  const [customCommand, setCustomCommand] = useState('');
  const [customGestureName, setCustomGestureName] = useState('');
  const [showScrollHint, setShowScrollHint] = useState(true);
  
  // 配置面板引用
  const configContentRef = useRef<HTMLDivElement>(null);
  
  // MediaPipe Hands 实例
  const handsRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastProcessTimeRef = useRef<number>(0);
  const FRAME_INTERVAL = 1000 / 15; // 限制到15fps以减少内存压力
  
  // 手势识别状态
  const previousLandmarksRef = useRef<HandLandmark[][]>([]);
  const gestureBufferRef = useRef<GestureResult[]>([]);
  const GESTURE_BUFFER_SIZE = 7; // 增加缓冲区大小提高稳定性
  const CONFIDENCE_THRESHOLD = 0.6; // 降低阈值提高敏感度
  const GESTURE_COOLDOWN = 800; // 减少冷却时间提高响应性
  const lastGestureTimeRef = useRef<number>(0);
  const gestureStabilityRef = useRef<Map<string, number>>(new Map()); // 手势稳定性计数器

  // 初始化MediaPipe Hands
  const initializeMediaPipe = useCallback(async () => {
    try {
      // 清理之前的实例
      if (handsRef.current) {
        try {
          handsRef.current.close();
        } catch (e) {
          console.warn('清理之前的MediaPipe实例时出错:', e);
        }
        handsRef.current = null;
      }
      
      const { Hands } = await import('@mediapipe/hands');
      
      const hands = new Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
      });
      
      // 使用更保守的配置以减少内存使用
      hands.setOptions({
        maxNumHands: 1,           // 减少到1只手以降低内存使用
        modelComplexity: 0,      // 使用最简单的模型
        minDetectionConfidence: 0.6,  // 稍微降低检测阈值
        minTrackingConfidence: 0.4,   // 降低跟踪阈值
        staticImageMode: false,   // 确保使用视频模式
        smoothLandmarks: true     // 启用平滑处理
      });
      
      hands.onResults(onHandsResults);
      handsRef.current = hands;
      
      console.log('MediaPipe Hands 初始化成功');
      return true;
    } catch (error) {
      console.error('MediaPipe初始化失败:', error);
      onError?.('MediaPipe初始化失败');
      return false;
    }
  }, [onError, onHandsResults]);

  // 初始化摄像头
  const initializeCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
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
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      drawHandLandmarks(ctx, results.multiHandLandmarks);
      
      const gesture = recognizeGesture(results.multiHandLandmarks);
      if (gesture) {
        processGestureResult(gesture, results.multiHandLandmarks);
      }
    }
    
    updateFPS();
  }, []);

  // 绘制手部关键点
  const drawHandLandmarks = (ctx: CanvasRenderingContext2D, landmarks: HandLandmark[][]) => {
    landmarks.forEach((handLandmarks) => {
      ctx.fillStyle = '#FF0000';
      handLandmarks.forEach((landmark) => {
        const x = landmark.x * ctx.canvas.width;
        const y = landmark.y * ctx.canvas.height;
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, 2 * Math.PI);
        ctx.fill();
      });
      
      ctx.strokeStyle = '#00FF00';
      ctx.lineWidth = 1;
      drawHandConnections(ctx, handLandmarks);
    });
  };

  // 绘制手部连接线
  const drawHandConnections = (ctx: CanvasRenderingContext2D, landmarks: HandLandmark[]) => {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17]
    ];
    
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      if (startPoint && endPoint) {
        ctx.beginPath();
        ctx.moveTo(startPoint.x * ctx.canvas.width, startPoint.y * ctx.canvas.height);
        ctx.lineTo(endPoint.x * ctx.canvas.width, endPoint.y * ctx.canvas.height);
        ctx.stroke();
      }
    });
  };

  // 计算两点之间的距离
  const calculateDistance = (point1: HandLandmark, point2: HandLandmark): number => {
    const dx = point1.x - point2.x;
    const dy = point1.y - point2.y;
    const dz = point1.z - point2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };

  // 计算手指弯曲度
  const calculateFingerCurvature = (tip: HandLandmark, pip: HandLandmark, mcp: HandLandmark): number => {
    const tipToPip = calculateDistance(tip, pip);
    const pipToMcp = calculateDistance(pip, mcp);
    const tipToMcp = calculateDistance(tip, mcp);
    return (tipToPip + pipToMcp) / tipToMcp;
  };

  // 改进的手势识别逻辑
  const recognizeGesture = (landmarks: HandLandmark[][]): GestureResult | null => {
    if (!landmarks || landmarks.length === 0) return null;
    
    const handLandmarks = landmarks[0];
    if (!handLandmarks || handLandmarks.length < 21) return null;
    
    // 关键点定义
    const wrist = handLandmarks[0];
    const thumbTip = handLandmarks[4];
    const thumbIp = handLandmarks[3];
    const thumbMcp = handLandmarks[2];
    const indexTip = handLandmarks[8];
    const indexPip = handLandmarks[6];
    const indexMcp = handLandmarks[5];
    const middleTip = handLandmarks[12];
    const middlePip = handLandmarks[10];
    const middleMcp = handLandmarks[9];
    const ringTip = handLandmarks[16];
    const ringPip = handLandmarks[14];
    const ringMcp = handLandmarks[13];
    const pinkyTip = handLandmarks[20];
    const pinkyPip = handLandmarks[18];
    const pinkyMcp = handLandmarks[17];
    
    // 改进的手指伸展检测（考虑弯曲度）
    const thumbCurvature = calculateFingerCurvature(thumbTip, thumbIp, thumbMcp);
    const indexCurvature = calculateFingerCurvature(indexTip, indexPip, indexMcp);
    const middleCurvature = calculateFingerCurvature(middleTip, middlePip, middleMcp);
    const ringCurvature = calculateFingerCurvature(ringTip, ringPip, ringMcp);
    const pinkyCurvature = calculateFingerCurvature(pinkyTip, pinkyPip, pinkyMcp);
    
    // 基于Y坐标和弯曲度的综合判断
    const isThumbUp = thumbTip.y < thumbMcp.y && thumbCurvature > 1.1;
    const isIndexUp = indexTip.y < indexMcp.y && indexCurvature > 1.2;
    const isMiddleUp = middleTip.y < middleMcp.y && middleCurvature > 1.2;
    const isRingUp = ringTip.y < ringMcp.y && ringCurvature > 1.2;
    const isPinkyUp = pinkyTip.y < pinkyMcp.y && pinkyCurvature > 1.2;
    
    const upFingers = [isThumbUp, isIndexUp, isMiddleUp, isRingUp, isPinkyUp].filter(Boolean).length;
    
    // 计算手势置信度
    let confidence = 0.5;
    let gesture = '';
    
    // 握拳检测（所有手指都弯曲）
    if (upFingers === 0 && 
        thumbCurvature < 1.1 && indexCurvature < 1.1 && 
        middleCurvature < 1.1 && ringCurvature < 1.1 && pinkyCurvature < 1.1) {
      gesture = GESTURE_TYPES.FIST;
      confidence = 0.95;
    }
    // 张开手掌检测（所有手指都伸展）
    else if (upFingers === 5 && 
             indexCurvature > 1.3 && middleCurvature > 1.3 && 
             ringCurvature > 1.3 && pinkyCurvature > 1.3) {
      gesture = GESTURE_TYPES.OPEN_PALM;
      confidence = 0.95;
    }
    // 竖拇指检测
    else if (isThumbUp && !isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp &&
             thumbCurvature > 1.2) {
      gesture = GESTURE_TYPES.THUMBS_UP;
      confidence = 0.9;
    }
    // V字手势检测（食指和中指伸展，其他弯曲）
    else if (!isThumbUp && isIndexUp && isMiddleUp && !isRingUp && !isPinkyUp &&
             indexCurvature > 1.3 && middleCurvature > 1.3) {
      // 检查食指和中指是否分开
      const fingerDistance = calculateDistance(indexTip, middleTip);
      if (fingerDistance > 0.05) {
        gesture = GESTURE_TYPES.PEACE;
        confidence = 0.9;
      }
    }
    // 挥手检测（只有食指伸展）
    else if (!isThumbUp && isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp &&
             indexCurvature > 1.3) {
      gesture = GESTURE_TYPES.WAVE;
      confidence = 0.85;
    }
    // 响指检测（拇指和中指接近）
    else if (isThumbUp && !isIndexUp && isMiddleUp) {
      const snapDistance = calculateDistance(thumbTip, middleTip);
      if (snapDistance < 0.03) {
        gesture = GESTURE_TYPES.SNAP;
        confidence = 0.8;
      }
    }
    
    if (gesture && confidence >= CONFIDENCE_THRESHOLD) {
      return { gesture, confidence, timestamp: Date.now() };
    }
    
    return null;
  };

  // 处理手势识别结果
  const processGestureResult = (gesture: GestureResult, handLandmarks: HandLandmark[][]) => {
    const now = Date.now();
    
    if (now - lastGestureTimeRef.current < GESTURE_COOLDOWN) {
      return;
    }
    
    gestureBufferRef.current.push(gesture);
    
    // 保持缓冲区大小
    if (gestureBufferRef.current.length > GESTURE_BUFFER_SIZE) {
      gestureBufferRef.current.shift();
    }
    
    if (gestureBufferRef.current.length >= GESTURE_BUFFER_SIZE) {
      const gestureCount = new Map<string, number>();
      const gestureConfidences = new Map<string, number[]>();
      
      // 统计手势出现次数和置信度
      gestureBufferRef.current.forEach(g => {
        gestureCount.set(g.gesture, (gestureCount.get(g.gesture) || 0) + 1);
        if (!gestureConfidences.has(g.gesture)) {
          gestureConfidences.set(g.gesture, []);
        }
        gestureConfidences.get(g.gesture)!.push(g.confidence);
      });
      
      // 找到最频繁的手势
      const dominantGesture = Array.from(gestureCount.entries())
        .sort((a, b) => b[1] - a[1])[0];
      
      if (dominantGesture && dominantGesture[1] >= Math.ceil(GESTURE_BUFFER_SIZE * 0.6)) {
        const gestureConfidenceArray = gestureConfidences.get(dominantGesture[0]) || [];
        const avgConfidence = gestureConfidenceArray.reduce((sum, conf) => sum + conf, 0) / gestureConfidenceArray.length;
        
        // 计算手势稳定性
        const stabilityCount = gestureStabilityRef.current.get(dominantGesture[0]) || 0;
        gestureStabilityRef.current.set(dominantGesture[0], stabilityCount + 1);
        
        // 清除其他手势的稳定性计数
        for (const [gestureType, count] of gestureStabilityRef.current.entries()) {
          if (gestureType !== dominantGesture[0]) {
            gestureStabilityRef.current.set(gestureType, Math.max(0, count - 1));
          }
        }
        
        // 只有当手势稳定且置信度足够时才触发
        if (avgConfidence >= CONFIDENCE_THRESHOLD && 
            gestureStabilityRef.current.get(dominantGesture[0])! >= 2) {
          
          setCurrentGesture(dominantGesture[0]);
          setConfidence(avgConfidence);
          
          if (gestureBindingManager && !learningSession) {
            gestureBindingManager.handleDetectedGesture(
              dominantGesture[0] as GestureType,
              avgConfidence,
              handLandmarks ? { landmarks: handLandmarks, timestamp: now } : undefined,
              onControlDevice
            );
          }
          
          if (learningSession && gestureBindingManager) {
            gestureBindingManager.addGestureSample({
              landmarks: handLandmarks,
              gesture: dominantGesture[0],
              confidence: avgConfidence,
              timestamp: now
            });
          }
          
          onGestureDetected(dominantGesture[0], avgConfidence);
          lastGestureTimeRef.current = now;
          
          setGestureHistory(prev => [
            ...prev.slice(-9),
            { gesture: dominantGesture[0], confidence: avgConfidence, timestamp: now }
          ]);
          
          // 重置缓冲区和稳定性计数
          gestureBufferRef.current = [];
          gestureStabilityRef.current.clear();
        }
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
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }
    
    const now = performance.now();
    
    // 帧率限制：只有当距离上次处理超过指定间隔时才处理
    if (now - lastProcessTimeRef.current < FRAME_INTERVAL) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }
    
    // 检查视频元素状态
    if (videoRef.current.readyState !== HTMLMediaElement.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }
    
    // 检查视频尺寸
    if (videoRef.current.videoWidth === 0 || videoRef.current.videoHeight === 0) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }
    
    lastProcessTimeRef.current = now;
    
    try {
      // 确保MediaPipe实例有效
      if (handsRef.current && typeof handsRef.current.send === 'function') {
        await handsRef.current.send({ image: videoRef.current });
      }
    } catch (error) {
      console.error('处理视频帧失败:', error);
      // 如果是内存错误，尝试重新初始化MediaPipe
      if (error instanceof Error && error.message.includes('memory access out of bounds')) {
        console.warn('检测到内存访问错误，尝试重新初始化MediaPipe...');
        try {
          await initializeMediaPipe();
        } catch (reinitError) {
          console.error('重新初始化MediaPipe失败:', reinitError);
          onError?.('手势识别模块出现错误，请刷新页面重试');
          return;
        }
      }
    }
    
    animationFrameRef.current = requestAnimationFrame(processFrame);
  }, [isActive, initializeMediaPipe, onError, FRAME_INTERVAL]);

  // 绑定预定义手势
  const handleBindPredefinedGesture = () => {
    if (!gestureBindingManager || !selectedGestureType) return;
    
    const command = customCommand || selectedCommand;
    if (!command) return;
    
    const gestureInfo = PREDEFINED_GESTURES.find(g => g.type === selectedGestureType);
    if (!gestureInfo) return;
    
    gestureBindingManager.bindPredefinedGesture(
      selectedGestureType,
      gestureInfo.name,
      command
    );
    
    setSelectedGestureType('');
    setSelectedCommand('');
    setCustomCommand('');
    updateBindings();
  };

  // 开始自定义手势学习
  const handleStartCustomLearning = () => {
    if (!gestureBindingManager || !customGestureName) return;
    
    const command = customCommand || selectedCommand;
    if (!command) return;
    
    gestureBindingManager.startLearningSession(customGestureName, command);
    setCustomGestureName('');
    setSelectedCommand('');
    setCustomCommand('');
  };

  // 删除绑定
  const handleDeleteBinding = (bindingId: string) => {
    if (!gestureBindingManager) return;
    
    gestureBindingManager.deleteBinding(bindingId);
    updateBindings();
  };

  // 切换绑定状态
  const handleToggleBinding = (bindingId: string) => {
    if (!gestureBindingManager) return;
    
    gestureBindingManager.toggleBinding(bindingId);
    updateBindings();
  };

  // 更新绑定列表
  const updateBindings = () => {
    if (gestureBindingManager) {
      setBindings(gestureBindingManager.getAllBindings());
    }
  };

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
    if (gestureBindingManager && isActive && !learningSession) {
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
  }, [gestureBindingManager, isActive, learningSession]);

  // 初始化
  useEffect(() => {
    const initialize = async () => {
      if (!isActive) return;
      
      try {
        await tf.ready();
        
        const [mediaPipeSuccess, cameraSuccess] = await Promise.all([
          initializeMediaPipe(),
          initializeCamera()
        ]);
        
        if (mediaPipeSuccess && cameraSuccess) {
          setIsInitialized(true);
          processFrame();
        }
      } catch (error) {
        console.error('初始化失败:', error);
        onError?.('手势识别初始化失败');
      }
    };
    
    initialize();
    updateBindings();
    
    return () => {
      // 清理动画帧
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = 0;
      }
      
      // 清理摄像头流
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      
      // 清理MediaPipe实例
      if (handsRef.current) {
        try {
          handsRef.current.close();
        } catch (e) {
          console.warn('清理MediaPipe实例时出错:', e);
        }
        handsRef.current = null;
      }
      
      // 清理状态
      setIsInitialized(false);
      setCurrentGesture('');
      setConfidence(0);
      setFps(0);
      
      // 清理缓冲区
      gestureBufferRef.current = [];
      previousLandmarksRef.current = [];
      gestureStabilityRef.current.clear();
    };
  }, [isActive, initializeMediaPipe, initializeCamera, processFrame]);

  // 设置画布尺寸
  useEffect(() => {
    if (canvasRef.current && videoRef.current) {
      const canvas = canvasRef.current;
      canvas.width = 320;
      canvas.height = 240;
    }
  }, [isInitialized]);

  // 监听配置面板滚动事件
  useEffect(() => {
    const configContent = configContentRef.current;
    if (!configContent) return;

    const handleScroll = () => {
      if (configContent.scrollTop > 10) {
        setShowScrollHint(false);
      }
    };

    configContent.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      configContent.removeEventListener('scroll', handleScroll);
    };
  }, [showConfig]);

  // 重置滚动提示当配置面板打开时
  useEffect(() => {
    if (showConfig) {
      setShowScrollHint(true);
    }
  }, [showConfig]);

  if (!isActive) {
    return null;
  }

  return (
    <div className="gesture-watch-interface">
      {/* 返回按钮 */}
      <button className="back-btn" onClick={onClose}>
        ← 返回
      </button>
      
      {/* 关闭按钮 */}
      <button className="close-btn" onClick={onClose}>
        ×
      </button>
      
      {/* 主界面 */}
      <div className="watch-content">
        {/* 摄像头区域 */}
        <div className="camera-section">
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
            {learningSession && (
              <div className="learning-overlay">
                <div className="learning-info">
                  <h4>学习模式</h4>
                  <p>{learningSession.gestureName}</p>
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
          
          {/* 状态信息 */}
          <div className="status-bar">
            <div className="status-indicator">
              <span className={`status-dot ${isInitialized ? 'active' : 'inactive'}`} />
              <span className="status-text">
                {learningSession ? '学习模式' :
                 isMonitoring ? '监控中' :
                 isInitialized ? '识别中' : '初始化中...'}
              </span>
            </div>
            
            {currentGesture && (
              <div className="current-gesture">
                <span className="gesture-name">{getGestureDisplayName(currentGesture)}</span>
                <span className="gesture-confidence">{(confidence * 100).toFixed(1)}%</span>
              </div>
            )}
            
            <div className="performance-info">
              <span className="fps">FPS: {fps}</span>
              <span className="bindings-count">绑定: {bindings.filter(b => b.isActive).length}</span>
            </div>
          </div>
        </div>
        
        {/* 配置按钮 */}
        <div className="config-toggle">
          <button 
            className={`config-btn ${showConfig ? 'active' : ''}`}
            onClick={() => setShowConfig(!showConfig)}
          >
            ⚙️ 配置
          </button>
        </div>
        
        {/* 配置面板 */}
        {showConfig && (
          <div className="config-panel">
            <div className="config-content" ref={configContentRef}>
              <h3>手势配置</h3>
              {showScrollHint && (
                <div className="scroll-hint">👆 滑动查看更多选项</div>
              )}
              
              {/* 预定义手势绑定 */}
              <div className="config-section">
                <h4>预定义手势</h4>
                <div className="gesture-select">
                  <select 
                    value={selectedGestureType} 
                    onChange={(e) => setSelectedGestureType(e.target.value)}
                  >
                    <option value="">选择手势</option>
                    {PREDEFINED_GESTURES.map(gesture => (
                      <option key={gesture.type} value={gesture.type}>
                        {gesture.name} - {gesture.description}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="command-input">
                  <select 
                    value={selectedCommand} 
                    onChange={(e) => setSelectedCommand(e.target.value)}
                  >
                    <option value="">选择指令</option>
                    {COMMAND_TEMPLATES.map(cmd => (
                      <option key={cmd} value={cmd}>{cmd}</option>
                    ))}
                  </select>
                  
                  <input
                    type="text"
                    placeholder="或输入自定义指令"
                    value={customCommand}
                    onChange={(e) => setCustomCommand(e.target.value)}
                  />
                </div>
                
                <button 
                  className="bind-btn"
                  onClick={handleBindPredefinedGesture}
                  disabled={!selectedGestureType || (!selectedCommand && !customCommand)}
                >
                  绑定手势
                </button>
              </div>
              
              {/* 自定义手势学习 */}
              <div className="config-section">
                <h4>自定义手势</h4>
                <div className="custom-gesture-input">
                  <input
                    type="text"
                    placeholder="手势名称"
                    value={customGestureName}
                    onChange={(e) => setCustomGestureName(e.target.value)}
                  />
                  
                  <div className="command-input">
                    <select 
                      value={selectedCommand} 
                      onChange={(e) => setSelectedCommand(e.target.value)}
                    >
                      <option value="">选择指令</option>
                      {COMMAND_TEMPLATES.map(cmd => (
                        <option key={cmd} value={cmd}>{cmd}</option>
                      ))}
                    </select>
                    
                    <input
                      type="text"
                      placeholder="或输入自定义指令"
                      value={customCommand}
                      onChange={(e) => setCustomCommand(e.target.value)}
                    />
                  </div>
                </div>
                
                <button 
                  className="learn-btn"
                  onClick={handleStartCustomLearning}
                  disabled={!customGestureName || (!selectedCommand && !customCommand) || !!learningSession}
                >
                  {learningSession ? '学习中...' : '开始学习'}
                </button>
              </div>
              
              {/* 绑定列表 */}
              <div className="config-section">
                <h4>已绑定手势 {bindings.length > 0 && `(${bindings.length})`}</h4>
                {bindings.length === 0 ? (
                  <div className="empty-bindings">
                    <p>暂无绑定手势</p>
                    <p>请在上方添加手势绑定</p>
                  </div>
                ) : (
                  <div className="bindings-list">
                    {bindings.map(binding => (
                      <div key={binding.id} className={`binding-item ${binding.isActive ? 'active' : 'inactive'}`}>
                        <div className="binding-info">
                          <span className="gesture-name">{getGestureDisplayName(binding.gestureName)}</span>
                          <span className="gesture-command">{binding.command}</span>
                          <span className="gesture-type">{binding.gestureType}</span>
                        </div>
                        <div className="binding-actions">
                          <button 
                            className="toggle-btn"
                            onClick={() => handleToggleBinding(binding.id)}
                          >
                            {binding.isActive ? '禁用' : '启用'}
                          </button>
                          <button 
                            className="delete-btn"
                            onClick={() => handleDeleteBinding(binding.id)}
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GestureWatchInterface;