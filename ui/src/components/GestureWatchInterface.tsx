import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import { GestureBindingManager, GestureBinding, GestureLearningSession } from '../services/GestureBindingManager';
import { SmartCommandManager } from '../services/SmartCommandManager';
import ErrorBoundary from './ErrorBoundary';
import PerformanceMonitor from './PerformanceMonitor';
import { useGestureRecognition } from '../hooks/useGestureRecognition';
import { useMediaPipe } from '../hooks/useMediaPipe';
import { useCameraMonitor } from '../hooks/useCameraMonitor';
import { useModelPreloader } from '../hooks/useModelPreloader';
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

// 手势识别置信度阈值
const CONFIDENCE_THRESHOLD = 0.7;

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
  const performanceMonitorRef = useRef<any>(null);
  
  // 使用自定义Hooks
  const {
    currentGesture,
    confidence,
    gestureHistory,
    processGestureResult,
    resetGestureState,
    getGestureStats
  } = useGestureRecognition(onGestureDetected);
  
  const {
    initialize: initializeCamera,
    start: startCamera,
    stop: stopCamera,
    restart: restartCamera,
    isInitialized: isCameraInitialized,
    isLoading: isCameraLoading,
    error: cameraError,
    stream: cameraStream,
    isHealthy: isCameraHealthy,
    attachVideoElement,
    cleanup: cleanupCamera
  } = useCameraMonitor();
  
  // 模型预下载Hook
  const {
    status: modelStatus,
    isLoading: isModelLoading,
    isLoaded: isModelLoaded,
    progress: modelProgress,
    error: modelError,
    startPreload,
    cancelPreload,
    getProgressText
  } = useModelPreloader();
  
  // 确保视频元素正确设置
  useEffect(() => {
    if (videoRef.current && isCameraInitialized) {
      const video = videoRef.current;
      console.log('视频元素状态:', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
        srcObject: !!video.srcObject
      });
    }
  }, [isCameraInitialized]);

  // 手势识别结果处理 - 需要在useMediaPipe之前定义
  const onHandsResults = useCallback((results: HandResults) => {
    if (!canvasRef.current || !videoRef.current) return;
    
    // 开始性能测量
    performanceMonitorRef.current?.startRenderMeasurement?.();
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      drawHandLandmarks(ctx, results.multiHandLandmarks);
      
      // 使用性能监控测量手势处理时间
      performanceMonitorRef.current?.measureGestureProcessing?.(() => {
        const gesture = recognizeGesture(results.multiHandLandmarks);
        if (gesture) {
          processGestureResult(gesture, results.multiHandLandmarks[0]);
        }
      });
    }
    
    updateFPS();
    
    // 结束性能测量
    performanceMonitorRef.current?.endRenderMeasurement?.();
  }, [processGestureResult]);
  
  const {
    isInitialized: isMediaPipeInitialized,
    isLoading: isMediaPipeLoading,
    error: mediaPipeError,
    initialize: initializeMediaPipe,
    processFrame: processMediaPipeFrame,
    cleanup: cleanupMediaPipe,
    updateConfig: updateMediaPipeConfig
  } = useMediaPipe(onHandsResults, onError);
  
  // 组件状态
  const [isInitialized, setIsInitialized] = useState(false);
  const [fps, setFps] = useState<number>(0);
  const [showPerformanceMonitor, setShowPerformanceMonitor] = useState(false);
  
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
  
  // 动画帧和FPS计算
  const animationFrameRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastProcessTimeRef = useRef<number>(0);
  const FRAME_INTERVAL = 1000 / 15; // 限制到15fps以减少内存压力
  
  // 手势识别状态（保留用于向后兼容）
  const previousLandmarksRef = useRef<HandLandmark[][]>([]);

  // 初始化整个系统
  const initializeSystem = useCallback(async () => {
    try {
      console.log('开始初始化整个系统...');
      setIsInitialized(false);
      
      // 重置手势识别状态
      resetGestureState();
      
      // 第一步：预下载模型（如果还没有下载）
      if (!isModelLoaded && !isModelLoading) {
        console.log('开始预下载AI模型...');
        const modelSuccess = await startPreload();
        if (!modelSuccess) {
          throw new Error('AI模型下载失败，请检查网络连接');
        }
        console.log('AI模型下载完成');
      } else if (isModelLoaded) {
        console.log('AI模型已经下载完成，跳过下载步骤');
      }
      
      // 第二步：初始化摄像头监控服务
      console.log('正在初始化摄像头监控服务...');
      const cameraSuccess = await initializeCamera({
        width: 640,
        height: 480,
        frameRate: 30,
        facingMode: 'user'
      });
      
      console.log('摄像头监控服务初始化结果:', cameraSuccess);
      if (!cameraSuccess) {
        throw new Error('摄像头监控服务初始化失败，请检查摄像头权限');
      }
      
      // 附加视频元素到摄像头监控服务
      if (videoRef.current) {
        attachVideoElement(videoRef.current);
        console.log('视频元素已附加到摄像头监控服务');
      }
      
      // 第三步：启动摄像头流
      console.log('正在启动摄像头流...');
      const streamSuccess = await startCamera();
      
      console.log('摄像头流启动结果:', streamSuccess);
      if (!streamSuccess) {
        throw new Error('摄像头流启动失败，请检查摄像头是否被其他应用占用');
      }
      
      // 等待视频元素准备就绪
      if (videoRef.current) {
        await new Promise<void>((resolve, reject) => {
          const video = videoRef.current!;
          const timeout = setTimeout(() => {
            reject(new Error('视频元素准备超时，请重试'));
          }, 10000); // 增加超时时间到10秒
          
          const checkReady = () => {
            if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
              clearTimeout(timeout);
              console.log('视频元素已准备就绪:', {
                width: video.videoWidth,
                height: video.videoHeight,
                readyState: video.readyState
              });
              resolve();
            } else {
              setTimeout(checkReady, 100);
            }
          };
          
          checkReady();
        });
      }
      
      // 第四步：初始化MediaPipe（模型已预下载，应该很快）
      console.log('正在初始化MediaPipe手势识别引擎...');
      const mediaPipeSuccess = await initializeMediaPipe({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.4,
        staticImageMode: false,
        smoothLandmarks: true
      });
      
      console.log('MediaPipe初始化结果:', mediaPipeSuccess);
      
      if (!mediaPipeSuccess) {
        throw new Error('手势识别引擎初始化失败');
      }
      
      setIsInitialized(true);
      console.log('手势识别系统初始化成功');
      return true;
    } catch (error) {
      console.error('系统初始化失败:', error);
      onError?.(error instanceof Error ? error.message : '系统初始化失败');
      return false;
    }
  }, [initializeCamera, attachVideoElement, startCamera, initializeMediaPipe, resetGestureState, onError, isModelLoaded, isModelLoading, startPreload]);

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
    if (!isActive || !isMediaPipeInitialized || !isCameraInitialized || !videoRef.current) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }
    
    const now = performance.now();
    
    // 帧率限制：只有当距离上次处理超过指定间隔时才处理
    if (now - lastProcessTimeRef.current < FRAME_INTERVAL) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }
    
    lastProcessTimeRef.current = now;
    
    try {
      await processMediaPipeFrame(videoRef.current);
    } catch (error) {
      console.error('处理视频帧失败:', error);
      
      // 记录错误到性能监控
      performanceMonitorRef.current?.recordError?.();
      
      // 如果是内存错误或其他严重错误，尝试重新初始化
      if (error instanceof Error && 
          (error.message.includes('memory access out of bounds') || 
           error.message.includes('MediaPipe实例无效'))) {
        console.warn('检测到严重错误，尝试重新初始化系统...');
        try {
          await initializeSystem();
        } catch (reinitError) {
          console.error('重新初始化系统失败:', reinitError);
          onError?.('手势识别系统出现错误，请刷新页面重试');
          return;
        }
      }
    }
    
    animationFrameRef.current = requestAnimationFrame(processFrame);
  }, [isActive, isMediaPipeInitialized, isCameraInitialized, processMediaPipeFrame, initializeSystem, onError, FRAME_INTERVAL]);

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

  // 组件挂载时自动预下载模型
  useEffect(() => {
    console.log('GestureWatchInterface 组件挂载');
    
    // 自动开始模型预下载（如果还没有下载）
    if (!isModelLoaded && !isModelLoading) {
      console.log('自动开始预下载AI模型...');
      startPreload().catch(error => {
        console.warn('自动预下载模型失败:', error);
      });
    }
    
    return () => {
      console.log('GestureWatchInterface 组件卸载，清理资源');
      cleanupMediaPipe();
      cleanupCamera();
      cancelPreload(); // 取消模型下载
    };
  }, [cleanupMediaPipe, cleanupCamera, isModelLoaded, isModelLoading, startPreload, cancelPreload]);

  // 初始化
  useEffect(() => {
    const initialize = async () => {
      if (!isActive) return;
      
      try {
        console.log('开始初始化手势识别系统...');
        
        // 确保TensorFlow.js准备就绪
        await tf.ready();
        console.log('TensorFlow.js 已准备就绪');
        
        // 初始化系统
        const success = await initializeSystem();
        console.log('系统初始化结果:', success);
        
        if (success) {
          console.log('开始处理视频帧...');
          processFrame();
        } else {
          console.error('系统初始化失败');
          onError?.('手势识别系统初始化失败，请检查摄像头权限');
        }
      } catch (error) {
        console.error('初始化失败:', error);
        onError?.(`手势识别初始化失败: ${error instanceof Error ? error.message : '未知错误'}`);
      }
    };
    
    if (isActive) {
      initialize();
      updateBindings();
    }
    
    return () => {
      console.log('清理手势识别资源...');
      
      // 清理动画帧
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = 0;
      }
      
      // 清理摄像头监控
      stopCamera();
      cleanupCamera();
      
      // 清理MediaPipe资源
      cleanupMediaPipe();
      
      // 清理状态
      setIsInitialized(false);
      
      // 清理缓冲区
      previousLandmarksRef.current = [];
      
      console.log('手势识别资源清理完成');
    };
  }, [isActive, initializeSystem, processFrame, cleanupCamera, cleanupMediaPipe]);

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
    <ErrorBoundary>
      <div className="gesture-watch-interface">
        <PerformanceMonitor ref={performanceMonitorRef} />
        
        {/* 返回按钮 */}
        <button className="back-btn" onClick={onClose}>
          ← 返回
        </button>
        
        {/* 关闭按钮 */}
        <button className="close-btn" onClick={onClose}>
          ×
        </button>
        
        {/* 模型下载进度覆盖层 */}
        {isModelLoading && (
          <div className="camera-permission-overlay">
            <div className="permission-content">
              <h3>🤖 正在下载AI模型</h3>
              <p>首次使用需要下载手势识别模型，请稍候...</p>
              <div className="progress-container">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${modelProgress.percentage}%` }}
                  ></div>
                </div>
                <div className="progress-text">
                  {getProgressText()}
                </div>
                <div className="progress-details">
                  <span>已下载: {(modelProgress.loaded / 1024 / 1024).toFixed(1)} MB</span>
                  {modelProgress.total > 0 && (
                    <span> / {(modelProgress.total / 1024 / 1024).toFixed(1)} MB</span>
                  )}
                </div>
              </div>
              <div className="permission-actions">
                <button 
                  onClick={cancelPreload}
                  className="cancel-btn"
                >
                  取消下载
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* 摄像头权限和错误提示 */}
        {(!isInitialized || cameraError || mediaPipeError) && !isModelLoading && (
          <div className="camera-permission-overlay">
            <div className="permission-content">
              <h3>📷 手势识别初始化</h3>
              
              {cameraError && (
                <div className="error-section">
                  <div className="error-icon">⚠️</div>
                  <div className="error-details">
                    <h4>摄像头访问问题</h4>
                    <p className="error-message">{cameraError}</p>
                    
                    <div className="solution-steps">
                      <h5>解决步骤：</h5>
                      <ol>
                        <li>点击浏览器地址栏左侧的 🔒 或 📷 图标</li>
                        <li>选择"允许"摄像头访问权限</li>
                        <li>如果没有看到权限选项，请刷新页面</li>
                        <li>确保摄像头设备已连接并正常工作</li>
                        <li>关闭其他可能占用摄像头的应用程序</li>
                      </ol>
                    </div>
                    
                    <div className="browser-help">
                      <h5>浏览器设置：</h5>
                      <p><strong>Chrome:</strong> 设置 → 隐私设置和安全性 → 网站设置 → 摄像头</p>
                      <p><strong>Firefox:</strong> 设置 → 隐私与安全 → 权限 → 摄像头</p>
                      <p><strong>Edge:</strong> 设置 → 网站权限 → 摄像头</p>
                    </div>
                  </div>
                </div>
              )}
              
              {mediaPipeError && (
                <div className="error-section">
                  <div className="error-icon">🤖</div>
                  <div className="error-details">
                    <h4>手势识别引擎问题</h4>
                    <p className="error-message">{mediaPipeError}</p>
                    
                    <div className="solution-steps">
                      <h5>解决步骤：</h5>
                      <ol>
                        <li>检查网络连接是否正常</li>
                        <li>确保浏览器支持WebGL</li>
                        <li>尝试刷新页面重新加载</li>
                        <li>如果问题持续，请尝试重启浏览器</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}
              
              {!cameraError && !mediaPipeError && (
                <div className="loading-section">
                  <div className="loading-spinner">⏳</div>
                  <div className="loading-details">
                    <h4>正在初始化手势识别系统</h4>
                    <p>首次加载需要下载AI模型，请稍候...</p>
                    <div className="loading-tips">
                      <p>💡 <strong>提示：</strong></p>
                      <ul>
                        <li>请确保网络连接稳定</li>
                        <li>首次使用可能需要1-2分钟</li>
                        <li>加载完成后会自动开始手势识别</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="action-buttons">
                <button 
                  className="permission-btn primary"
                  onClick={async () => {
                    try {
                      console.log('用户点击初始化系统按钮');
                      // 直接初始化系统，这会自动处理权限请求
                      const success = await initializeSystem();
                      if (success) {
                        console.log('系统初始化成功');
                      } else {
                        console.error('系统初始化失败');
                      }
                    } catch (error) {
                      console.error('系统初始化出错:', error);
                    }
                  }}
                >
                  📷 初始化摄像头
                </button>
                
                <button 
                  className="permission-btn secondary"
                  onClick={async () => {
                    try {
                      console.log('用户点击重新初始化按钮');
                      // 重新初始化系统
                      const success = await initializeSystem();
                      if (success) {
                        console.log('重新初始化成功');
                      } else {
                        console.error('重新初始化失败');
                      }
                    } catch (error) {
                      console.error('重新初始化出错:', error);
                    }
                  }}
                >
                  🔄 重新初始化
                </button>
                
                <button 
                  className="permission-btn tertiary"
                  onClick={() => {
                    // 打开浏览器摄像头设置页面
                    const userAgent = navigator.userAgent;
                    let settingsUrl = '';
                    
                    if (userAgent.includes('Chrome')) {
                      settingsUrl = 'chrome://settings/content/camera';
                    } else if (userAgent.includes('Firefox')) {
                      settingsUrl = 'about:preferences#privacy';
                    } else if (userAgent.includes('Edge')) {
                      settingsUrl = 'edge://settings/content/camera';
                    }
                    
                    if (settingsUrl) {
                      window.open(settingsUrl, '_blank');
                    } else {
                      alert('请手动打开浏览器设置，在隐私或权限部分找到摄像头设置');
                    }
                  }}
                >
                  ⚙️ 打开浏览器设置
                </button>
              </div>
              
              <div className="help-footer">
                <p>如果问题仍然存在，请尝试：</p>
                <ul>
                  <li>使用最新版本的Chrome、Firefox或Edge浏览器</li>
                  <li>确保网站使用HTTPS协议（安全连接）</li>
                  <li>重启浏览器或计算机</li>
                </ul>
              </div>
            </div>
          </div>
        )}
        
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
              <span className={`model-status ${
                isModelLoaded ? 'loaded' : 
                isModelLoading ? 'loading' : 'unloaded'
              }`}>
                AI模型: {isModelLoaded ? '已就绪' : 
                       isModelLoading ? `下载中 ${modelProgress.percentage.toFixed(0)}%` : '未下载'}
              </span>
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
        )}</div>
      </div>
    </ErrorBoundary>
  );
};

// 添加组件清理逻辑
export default GestureWatchInterface;