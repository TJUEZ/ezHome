import { useState, useEffect, useCallback } from 'react';
import { modelPreloader, ModelPreloadStatus } from '../services/ModelPreloader';
import { log, LOG_CATEGORIES } from '../utils/logger';

/**
 * 模型预下载Hook
 * 提供模型预下载功能和状态管理
 */
export const useModelPreloader = () => {
  const [status, setStatus] = useState<ModelPreloadStatus>({
    isLoading: false,
    isLoaded: false,
    progress: 0,
    error: null
  });

  // 开始预下载
  const startPreload = useCallback(async (): Promise<boolean> => {
    try {
      log.info(LOG_CATEGORIES.MEDIAPIPE, '用户触发模型预下载');
      return await modelPreloader.preloadModels();
    } catch (error) {
      log.error(LOG_CATEGORIES.MEDIAPIPE, '模型预下载失败:', error);
      return false;
    }
  }, []);

  // 取消下载
  const cancelPreload = useCallback(() => {
    log.info(LOG_CATEGORIES.MEDIAPIPE, '用户取消模型下载');
    modelPreloader.cancelDownload();
  }, []);

  // 重置状态
  const resetPreload = useCallback(() => {
    log.info(LOG_CATEGORIES.MEDIAPIPE, '重置模型预下载状态');
    modelPreloader.reset();
  }, []);

  // 检查缓存
  const checkCache = useCallback(async (): Promise<boolean> => {
    return await modelPreloader.checkModelCache();
  }, []);

  // 格式化下载速度
  const formatSpeed = useCallback((bytesPerSecond: number): string => {
    if (bytesPerSecond < 1024) {
      return `${bytesPerSecond.toFixed(0)} B/s`;
    } else if (bytesPerSecond < 1024 * 1024) {
      return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
    } else {
      return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
    }
  }, []);

  // 格式化剩余时间
  const formatTimeRemaining = useCallback((milliseconds: number): string => {
    const seconds = Math.ceil(milliseconds / 1000);
    if (seconds < 60) {
      return `${seconds}秒`;
    } else {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes}分${remainingSeconds}秒`;
    }
  }, []);

  // 获取下载进度文本
  const getProgressText = useCallback((): string => {
    if (status.error) {
      return status.error;
    }
    
    if (status.isLoaded) {
      return '模型下载完成';
    }
    
    if (status.isLoading) {
      let text = `下载中... ${status.progress.toFixed(1)}%`;
      
      if (status.downloadSpeed) {
        text += ` (${formatSpeed(status.downloadSpeed)})`;
      }
      
      if (status.estimatedTimeRemaining && status.estimatedTimeRemaining > 1000) {
        text += ` 剩余: ${formatTimeRemaining(status.estimatedTimeRemaining)}`;
      }
      
      return text;
    }
    
    return '准备下载模型';
  }, [status, formatSpeed, formatTimeRemaining]);

  // 订阅状态更新
  useEffect(() => {
    const unsubscribe = modelPreloader.onStatusChange((newStatus) => {
      setStatus(newStatus);
    });

    // 组件挂载时检查缓存
    checkCache();

    return unsubscribe;
  }, [checkCache]);

  return {
    // 状态
    status,
    isLoading: status.isLoading,
    isLoaded: status.isLoaded,
    progress: status.progress,
    error: status.error,
    
    // 方法
    startPreload,
    cancelPreload,
    resetPreload,
    checkCache,
    
    // 格式化工具
    formatSpeed,
    formatTimeRemaining,
    getProgressText
  };
};

export type { ModelPreloadStatus };