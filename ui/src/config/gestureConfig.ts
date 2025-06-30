// 手势识别配置文件

// MediaPipe 配置
export const MEDIAPIPE_CONFIG = {
  // 基础配置
  maxNumHands: 1,
  modelComplexity: 0, // 0: 轻量级, 1: 完整模型
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.4,
  staticImageMode: false,
  smoothLandmarks: true,
  
  // 性能优化配置
  enableSegmentation: false,
  smoothSegmentation: false,
  
  // 错误恢复配置
  maxRetryAttempts: 3,
  retryDelay: 1000, // 毫秒
  memoryErrorThreshold: 5, // 连续内存错误次数阈值
};

// 摄像头配置
export const CAMERA_CONFIG = {
  // 视频约束
  constraints: {
    width: { ideal: 640, min: 320, max: 1280 },
    height: { ideal: 480, min: 240, max: 720 },
    frameRate: { ideal: 30, min: 15, max: 60 },
    facingMode: 'user' as const,
  },
  
  // 性能优化配置
  lowPowerMode: {
    width: 320,
    height: 240,
    frameRate: 15,
  },
  
  // 错误恢复配置
  maxInitAttempts: 3,
  initRetryDelay: 2000,
};

// 手势识别配置
export const GESTURE_CONFIG = {
  // 缓冲区配置
  bufferSize: 5,
  stabilityThreshold: 3, // 需要连续识别多少次才认为稳定
  
  // 置信度配置
  minConfidence: 0.7,
  confidenceDecay: 0.1, // 置信度衰减率
  
  // 冷却时间配置
  cooldownTime: 1000, // 毫秒
  
  // 手势阈值配置
  curvatureThresholds: {
    thumb: 1.1,
    finger: 1.2,
  },
  
  // 距离阈值
  distanceThresholds: {
    fingerTip: 0.05,
    palmCenter: 0.1,
  },
};

// 性能监控配置
export const PERFORMANCE_CONFIG = {
  // FPS 监控
  targetFPS: 30,
  lowFPSThreshold: 15,
  
  // 内存监控
  memoryWarningThreshold: 100 * 1024 * 1024, // 100MB
  memoryCriticalThreshold: 200 * 1024 * 1024, // 200MB
  
  // 渲染时间监控
  maxRenderTime: 33, // 毫秒 (30fps)
  
  // 手势处理时间监控
  maxGestureProcessTime: 16, // 毫秒
  
  // 错误监控
  maxErrorsPerMinute: 10,
  errorResetInterval: 60000, // 1分钟
  
  // 统计更新间隔
  statsUpdateInterval: 1000, // 1秒
};

// 帧率限制配置
export const FRAME_RATE_CONFIG = {
  // 不同性能模式的帧率限制
  modes: {
    high: 30,
    medium: 20,
    low: 15,
    power_save: 10,
  },
  
  // 自动调节配置
  autoAdjust: {
    enabled: true,
    fpsThreshold: 20, // 低于此FPS时降级
    memoryThreshold: 150 * 1024 * 1024, // 150MB
    errorThreshold: 5, // 连续错误次数
  },
};

// UI 配置
export const UI_CONFIG = {
  // 画布配置
  canvas: {
    landmarkColor: '#FF0000',
    connectionColor: '#00FF00',
    landmarkRadius: 2,
    connectionWidth: 1,
  },
  
  // 状态显示配置
  statusUpdate: {
    interval: 100, // 毫秒
    smoothing: true,
  },
  
  // 错误显示配置
  errorDisplay: {
    timeout: 5000, // 5秒后自动隐藏
    maxLength: 200, // 最大错误消息长度
  },
};

// 调试配置
export const DEBUG_CONFIG = {
  // 日志级别
  logLevel: 'info' as 'debug' | 'info' | 'warn' | 'error',
  
  // 性能日志
  enablePerformanceLogging: false,
  performanceLogInterval: 5000, // 5秒
  
  // 手势识别调试
  enableGestureDebug: false,
  showLandmarkIndices: false,
  
  // 内存调试
  enableMemoryLogging: false,
  memoryLogInterval: 10000, // 10秒
};

// 导出所有配置的合并对象
export const APP_CONFIG = {
  mediaPipe: MEDIAPIPE_CONFIG,
  camera: CAMERA_CONFIG,
  gesture: GESTURE_CONFIG,
  performance: PERFORMANCE_CONFIG,
  frameRate: FRAME_RATE_CONFIG,
  ui: UI_CONFIG,
  debug: DEBUG_CONFIG,
};

// 配置验证函数
export const validateConfig = (config: typeof APP_CONFIG): boolean => {
  try {
    // 验证 MediaPipe 配置
    if (config.mediaPipe.maxNumHands < 1 || config.mediaPipe.maxNumHands > 2) {
      console.warn('MediaPipe maxNumHands 应该在 1-2 之间');
      return false;
    }
    
    if (config.mediaPipe.minDetectionConfidence < 0 || config.mediaPipe.minDetectionConfidence > 1) {
      console.warn('MediaPipe minDetectionConfidence 应该在 0-1 之间');
      return false;
    }
    
    // 验证手势配置
    if (config.gesture.bufferSize < 1 || config.gesture.bufferSize > 20) {
      console.warn('手势缓冲区大小应该在 1-20 之间');
      return false;
    }
    
    // 验证性能配置
    if (config.performance.targetFPS < 5 || config.performance.targetFPS > 60) {
      console.warn('目标FPS应该在 5-60 之间');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('配置验证失败:', error);
    return false;
  }
};

// 获取当前设备的推荐配置
export const getRecommendedConfig = (): typeof APP_CONFIG => {
  const config = { ...APP_CONFIG };
  
  // 检测设备性能
  const isLowEndDevice = navigator.hardwareConcurrency <= 2 || 
                        (navigator as any).deviceMemory <= 2;
  
  if (isLowEndDevice) {
    // 低端设备优化
    config.mediaPipe.modelComplexity = 0;
    config.mediaPipe.maxNumHands = 1;
    config.frameRate.modes.high = 20;
    config.frameRate.modes.medium = 15;
    config.frameRate.modes.low = 10;
    config.camera.constraints.width = { ideal: 320, min: 240, max: 640 };
    config.camera.constraints.height = { ideal: 240, min: 180, max: 480 };
  }
  
  return config;
};