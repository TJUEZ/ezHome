import { useRef, useCallback, useState, useEffect } from 'react';
import { GESTURE_CONFIG, log, LOG_CATEGORIES, PerformanceLogger, ErrorLogger } from '../utils';

// 手势识别相关类型
interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

interface GestureResult {
  gesture: string;
  confidence: number;
  timestamp: number;
}

interface GestureRecognitionConfig {
  bufferSize?: number;
  confidenceThreshold?: number;
  cooldownTime?: number;
  frameInterval?: number;
  stabilityThreshold?: number;
}

interface UseGestureRecognitionReturn {
  // 状态
  currentGesture: string;
  confidence: number;
  isProcessing: boolean;
  gestureHistory: GestureResult[];
  
  // 方法
  processGestureResult: (gesture: GestureResult, landmarks?: HandLandmark[]) => void;
  resetGestureState: () => void;
  clearHistory: () => void;
  updateConfig: (config: Partial<GestureRecognitionConfig>) => void;
  cleanup: () => void;
  
  // 统计信息
  getGestureStats: () => {
    totalGestures: number;
    averageConfidence: number;
    mostFrequentGesture: string;
    gestureFrequency: Record<string, number>;
  };
}

/**
 * 手势识别自定义Hook
 * 提供手势识别的状态管理和处理逻辑
 */
export const useGestureRecognition = (
  onGestureDetected: (gesture: string, confidence: number) => void,
  initialConfig: GestureRecognitionConfig = {}
): UseGestureRecognitionReturn => {
  // 配置参数 - 使用新的配置系统
  const {
    bufferSize: GESTURE_BUFFER_SIZE,
    confidenceThreshold: CONFIDENCE_THRESHOLD,
    cooldownMs: GESTURE_COOLDOWN,
    stabilityThreshold: STABILITY_THRESHOLD
  } = GESTURE_CONFIG;

  const [config, setConfig] = useState<Required<GestureRecognitionConfig>>({
    bufferSize: GESTURE_BUFFER_SIZE || 7,
    confidenceThreshold: CONFIDENCE_THRESHOLD || 0.6,
    cooldownTime: GESTURE_COOLDOWN || 800,
    frameInterval: 1000 / 15,
    stabilityThreshold: STABILITY_THRESHOLD || 2,
    ...initialConfig
  });

  // 状态
  const [currentGesture, setCurrentGesture] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [gestureHistory, setGestureHistory] = useState<GestureResult[]>([]);

  // 引用
  const gestureBufferRef = useRef<GestureResult[]>([]);
  const gestureStabilityRef = useRef<Map<string, number>>(new Map());
  const lastGestureTimeRef = useRef<number>(0);
  const lastProcessTimeRef = useRef<number>(0);
  const gestureStatsRef = useRef<{
    totalCount: number;
    confidenceSum: number;
    frequency: Record<string, number>;
  }>({ totalCount: 0, confidenceSum: 0, frequency: {} });

  // 处理手势结果
  const processGestureResult = useCallback((gesture: GestureResult, landmarks?: HandLandmark[]) => {
    return PerformanceLogger.measure('手势识别处理', () => {
      const now = performance.now();
      
      // 帧率限制
      if (now - lastProcessTimeRef.current < config.frameInterval) {
        return;
      }
      lastProcessTimeRef.current = now;

      // 冷却时间检查
      if (now - lastGestureTimeRef.current < config.cooldownTime) {
        return;
      }

      setIsProcessing(true);

      try {
        // 添加到缓冲区
        gestureBufferRef.current.push(gesture);
        
        // 保持缓冲区大小
        if (gestureBufferRef.current.length > config.bufferSize) {
          gestureBufferRef.current.shift();
        }

        if (gestureBufferRef.current.length >= config.bufferSize) {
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
          
          if (dominantGesture && dominantGesture[1] >= Math.ceil(config.bufferSize * 0.6)) {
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
            if (avgConfidence >= config.confidenceThreshold && 
                gestureStabilityRef.current.get(dominantGesture[0])! >= config.stabilityThreshold) {
              
              setCurrentGesture(dominantGesture[0]);
              setConfidence(avgConfidence);
              
              // 更新统计信息
              gestureStatsRef.current.totalCount++;
              gestureStatsRef.current.confidenceSum += avgConfidence;
              gestureStatsRef.current.frequency[dominantGesture[0]] = 
                (gestureStatsRef.current.frequency[dominantGesture[0]] || 0) + 1;
              
              // 触发回调
              onGestureDetected(dominantGesture[0], avgConfidence);
              lastGestureTimeRef.current = now;
              
              // 更新历史记录
              setGestureHistory(prev => [
                ...prev.slice(-9),
                { gesture: dominantGesture[0], confidence: avgConfidence, timestamp: now }
              ]);
              
              log.info(LOG_CATEGORIES.GESTURE, '检测到手势', {
                name: dominantGesture[0],
                confidence: avgConfidence,
                bufferSize: gestureBufferRef.current.length
              });
              
              // 重置缓冲区和稳定性计数
              gestureBufferRef.current = [];
              gestureStabilityRef.current.clear();
            }
          }
        }
      } catch (error) {
        ErrorLogger.logError(LOG_CATEGORIES.GESTURE, error instanceof Error ? error : new Error('手势处理失败'));
      } finally {
        setIsProcessing(false);
      }
    });
  }, [config, onGestureDetected]);

  // 重置手势状态
  const resetGestureState = useCallback(() => {
    setCurrentGesture('');
    setConfidence(0);
    setIsProcessing(false);
    gestureBufferRef.current = [];
    gestureStabilityRef.current.clear();
    lastGestureTimeRef.current = 0;
    lastProcessTimeRef.current = 0;
  }, []);

  // 清理函数
  const cleanup = useCallback(() => {
    log.debug(LOG_CATEGORIES.GESTURE, '开始清理手势识别资源');
    
    gestureBufferRef.current = [];
    gestureStabilityRef.current.clear();
    setCurrentGesture('');
    setConfidence(0);
    setIsProcessing(false);
    setGestureHistory([]);
    
    // 重置统计信息
    gestureStatsRef.current = {
      totalCount: 0,
      confidenceSum: 0,
      frequency: {}
    };
    
    // 注意：不调用 memory.optimizeMemory() 以避免清理摄像头资源
    // 手势识别清理应该只清理自己的资源，不应该影响其他模块
    
    log.info(LOG_CATEGORIES.GESTURE, '手势识别资源已清理');
  }, []);

  // 清除历史记录
  const clearHistory = useCallback(() => {
    setGestureHistory([]);
    gestureStatsRef.current = { totalCount: 0, confidenceSum: 0, frequency: {} };
  }, []);

  // 更新配置
  const updateConfig = useCallback((newConfig: Partial<GestureRecognitionConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  // 获取手势统计信息
  const getGestureStats = useCallback(() => {
    const stats = gestureStatsRef.current;
    const mostFrequentGesture = Object.entries(stats.frequency)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    
    return {
      totalGestures: stats.totalCount,
      averageConfidence: stats.totalCount > 0 ? stats.confidenceSum / stats.totalCount : 0,
      mostFrequentGesture,
      gestureFrequency: { ...stats.frequency }
    };
  }, []);

  // 自动清理过期的历史记录
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      const maxAge = 5 * 60 * 1000; // 5分钟
      
      setGestureHistory(prev => 
        prev.filter(item => now - item.timestamp < maxAge)
      );
    }, 60 * 1000); // 每分钟清理一次

    return () => clearInterval(cleanupInterval);
  }, []);

  return {
    // 状态
    currentGesture,
    confidence,
    isProcessing,
    gestureHistory,
    
    // 方法
    processGestureResult,
    resetGestureState,
    clearHistory,
    updateConfig,
    getGestureStats,
    cleanup
  };
};

export type { GestureResult, GestureRecognitionConfig, UseGestureRecognitionReturn };