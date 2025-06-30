import { useRef, useCallback, useState, useEffect } from 'react';
import { MEDIAPIPE_CONFIG } from '../config/gestureConfig';
import { log, LOG_CATEGORIES, PerformanceLogger, ErrorLogger } from '../utils/logger';

// MediaPipe相关类型
interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

interface HandResults {
  multiHandLandmarks: HandLandmark[][];
  multiHandedness: Array<{ label: string; score: number }>;
}

interface MediaPipeConfig {
  maxNumHands?: number;
  modelComplexity?: number;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
  staticImageMode?: boolean;
  smoothLandmarks?: boolean;
}

interface UseMediaPipeReturn {
  // 状态
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  
  // 方法
  initialize: (config?: MediaPipeConfig) => Promise<boolean>;
  processFrame: (videoElement: HTMLVideoElement) => Promise<void>;
  cleanup: () => void;
  reinitialize: () => Promise<boolean>;
  
  // 配置
  updateConfig: (config: Partial<MediaPipeConfig>) => Promise<void>;
  getCurrentConfig: () => MediaPipeConfig;
}

/**
 * MediaPipe管理自定义Hook
 * 封装MediaPipe Hands的初始化、配置和生命周期管理
 */
export const useMediaPipe = (
  onResults: (results: HandResults) => void,
  onError?: (error: string) => void
): UseMediaPipeReturn => {
  // 状态
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // 引用
  const handsRef = useRef<any>(null);
  const configRef = useRef<MediaPipeConfig>({
    maxNumHands: 1,
    modelComplexity: 0,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.4,
    staticImageMode: false,
    smoothLandmarks: true
  });
  const initializationAttemptsRef = useRef(0);
  const maxInitializationAttempts = 3;

  // 清理MediaPipe实例
  const cleanup = useCallback(() => {
    if (handsRef.current) {
      try {
        if (typeof handsRef.current.close === 'function') {
          handsRef.current.close();
        }
        if (typeof handsRef.current.reset === 'function') {
          handsRef.current.reset();
        }
      } catch (e) {
        console.warn('清理MediaPipe实例时出错:', e);
      } finally {
        handsRef.current = null;
      }
    }
    setIsInitialized(false);
    setError(null);
  }, []);

  // 初始化MediaPipe
  const initialize = useCallback(async (config?: MediaPipeConfig): Promise<boolean> => {
    return await PerformanceLogger.measureAsync('MediaPipe初始化', async () => {
      if (isLoading) {
        log.warn(LOG_CATEGORIES.MEDIAPIPE, 'MediaPipe正在初始化中，请稍候...');
        return false;
      }

      setIsLoading(true);
      setError(null);
      initializationAttemptsRef.current++;

      try {
        log.info(LOG_CATEGORIES.MEDIAPIPE, '开始初始化MediaPipe');
        
        // 清理之前的实例
        cleanup();
        
        // 合并配置
        const finalConfig = {
          ...MEDIAPIPE_CONFIG,
          ...config
        }
        
        configRef.current = finalConfig;

        // 动态导入MediaPipe
        let Hands;
        try {
          const mediapipeModule = await import('@mediapipe/hands');
          Hands = mediapipeModule.Hands;
        } catch (importError) {
          throw new Error(`无法加载MediaPipe模块: ${importError instanceof Error ? importError.message : '未知错误'}`);
        }
        
        // 创建新实例并配置locateFile
        const hands = new Hands({
          locateFile: (file: string) => {
            // 使用CDN地址作为模型文件路径
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/${file}`;
          }
        });
        
        log.debug(LOG_CATEGORIES.MEDIAPIPE, '设置MediaPipe配置', finalConfig);
        // 设置配置
        hands.setOptions(finalConfig);
        
        // 设置结果回调
        hands.onResults((results: HandResults) => {
          try {
            onResults(results);
          } catch (error) {
            ErrorLogger.logError(LOG_CATEGORIES.MEDIAPIPE, error instanceof Error ? error : new Error('处理手势识别结果时出错'));
            setError('处理手势识别结果时出错');
          }
        });
        
        handsRef.current = hands;
        setIsInitialized(true);
        setError(null);
        initializationAttemptsRef.current = 0;
        
        log.info(LOG_CATEGORIES.MEDIAPIPE, 'MediaPipe Hands 初始化成功', finalConfig);
        return true;
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        ErrorLogger.logError(LOG_CATEGORIES.MEDIAPIPE, error instanceof Error ? error : new Error(errorMessage));
        
        setError(`MediaPipe初始化失败: ${errorMessage}`);
        setIsInitialized(false);
        onError?.(`MediaPipe初始化失败: ${errorMessage}`);
        
        // 如果初始化失败次数过多，停止重试
        if (initializationAttemptsRef.current >= maxInitializationAttempts) {
          const criticalError = 'MediaPipe初始化失败次数过多，请刷新页面重试';
          setError(criticalError);
          onError?.(criticalError);
        }
        
        return false;
      } finally {
        setIsLoading(false);
      }
    });
  }, [isLoading, cleanup, onResults, onError]);

  // 重新初始化
  const reinitialize = useCallback(async (): Promise<boolean> => {
    console.log('重新初始化MediaPipe...');
    return await initialize(configRef.current);
  }, [initialize]);

  // 处理视频帧
  const processFrame = useCallback(async (videoElement: HTMLVideoElement): Promise<void> => {
    return await PerformanceLogger.measureAsync('MediaPipe帧处理', async () => {
      if (!handsRef.current || !isInitialized) {
        throw new Error('MediaPipe未初始化');
      }

      // 检查视频元素状态
      if (!videoElement || 
          videoElement.readyState !== HTMLMediaElement.HAVE_ENOUGH_DATA ||
          videoElement.videoWidth === 0 || 
          videoElement.videoHeight === 0) {
        throw new Error('视频元素未准备就绪');
      }

      try {
        // 确保MediaPipe实例有效
        if (typeof handsRef.current.send !== 'function') {
          throw new Error('MediaPipe实例无效');
        }

        await handsRef.current.send({ image: videoElement });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        

        
        ErrorLogger.logError(LOG_CATEGORIES.MEDIAPIPE, error instanceof Error ? error : new Error(errorMessage));
        throw new Error(`处理视频帧失败: ${errorMessage}`);
      }
    });
  }, [isInitialized, reinitialize]);

  // 更新配置
  const updateConfig = useCallback(async (config: Partial<MediaPipeConfig>): Promise<void> => {
    configRef.current = { ...configRef.current, ...config };
    
    if (handsRef.current && isInitialized) {
      try {
        handsRef.current.setOptions(configRef.current);
        console.log('MediaPipe配置已更新:', configRef.current);
      } catch (error) {
        console.error('更新MediaPipe配置失败:', error);
        // 如果更新配置失败，尝试重新初始化
        await reinitialize();
      }
    }
  }, [isInitialized, reinitialize]);

  // 获取当前配置
  const getCurrentConfig = useCallback((): MediaPipeConfig => {
    return { ...configRef.current };
  }, []);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // 监听页面可见性变化
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isInitialized) {
        // 页面隐藏时暂停处理
        console.log('页面隐藏，暂停MediaPipe处理');
      } else if (!document.hidden && !isInitialized && !isLoading) {
        // 页面显示时恢复处理
        console.log('页面显示，恢复MediaPipe处理');
        initialize();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isInitialized, isLoading, initialize]);

  return {
    // 状态
    isInitialized,
    isLoading,
    error,
    
    // 方法
    initialize,
    processFrame,
    cleanup,
    reinitialize,
    updateConfig,
    getCurrentConfig
  };
};

export type { MediaPipeConfig, HandResults, HandLandmark, UseMediaPipeReturn };