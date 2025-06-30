import { useState, useEffect, useRef, useCallback } from 'react';
import CameraMonitorService from '../services/CameraMonitorService';

interface CameraConfig {
  width?: number;
  height?: number;
  frameRate?: number;
  facingMode?: 'user' | 'environment';
  deviceId?: string;
}

interface UseCameraMonitorReturn {
  // 状态
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  stream: MediaStream | null;
  availableDevices: MediaDeviceInfo[];
  currentDevice: MediaDeviceInfo | null;
  isHealthy: boolean;
  performanceStats: {
    fps: number;
    frameDrops: number;
    avgProcessTime: number;
  };
  
  // 方法
  initialize: (config?: CameraConfig) => Promise<boolean>;
  start: () => Promise<boolean>;
  stop: () => void;
  restart: () => Promise<boolean>;
  switchCamera: (deviceId?: string) => Promise<boolean>;
  updateConfig: (config: Partial<CameraConfig>) => Promise<boolean>;
  attachVideoElement: (videoElement: HTMLVideoElement) => void;
  detachVideoElement: () => void;
  getVideoElement: () => HTMLVideoElement | null;
  takeSnapshot: () => string | null;
  cleanup: () => void;
}

/**
 * 摄像头持续监控Hook
 * 基于CameraMonitorService实现摄像头的持续运行和监控
 */
export const useCameraMonitor = (): UseCameraMonitorReturn => {
  // 状态管理
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [currentDevice, setCurrentDevice] = useState<MediaDeviceInfo | null>(null);
  const [isHealthy, setIsHealthy] = useState(false);
  const [performanceStats, setPerformanceStats] = useState({
    fps: 0,
    frameDrops: 0,
    avgProcessTime: 0
  });

  // 服务实例引用
  const serviceRef = useRef<CameraMonitorService | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  
  // 初始化服务
  const initializeService = useCallback(() => {
    if (!serviceRef.current) {
      serviceRef.current = CameraMonitorService.getInstance();
    }
    return serviceRef.current;
  }, []);
  
  // 初始化
  const initialize = useCallback(async (config?: CameraConfig): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);
      
      const service = initializeService();
      const success = await service.initialize(config || {});
      
      if (success) {
        setIsInitialized(true);
        const devices = await navigator.mediaDevices.enumerateDevices();
        setAvailableDevices(devices.filter(device => device.kind === 'videoinput'));
      }
      
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [initializeService]);
  
  // 开始监控
  const start = useCallback(async (): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);
      
      const service = serviceRef.current;
      if (!service) {
        throw new Error('服务未初始化');
      }
      
      const success = await service.startMonitoring(videoElementRef.current || undefined);
      
      if (success) {
        const mediaStream = service.getCurrentStream();
        
        if (mediaStream) {
          setStream(mediaStream);
          setIsHealthy(true);
          
          // 如果有视频元素，自动附加流
          if (videoElementRef.current) {
            videoElementRef.current.srcObject = mediaStream;
            await videoElementRef.current.play();
          }
          
          return true;
        }
      }
      
      return false;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // 停止监控
  const stop = useCallback(() => {
    try {
      const service = serviceRef.current;
      if (service) {
        service.stopMonitoring();
        setStream(null);
        setIsHealthy(false);
        
        // 清理视频元素
        if (videoElementRef.current) {
          videoElementRef.current.srcObject = null;
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
    }
  }, []);
  
  // 重启监控
  const restart = useCallback(async (): Promise<boolean> => {
    try {
      stop();
      return await start();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
      return false;
    }
  }, [stop, start]);
  
  // 切换摄像头
  const switchCamera = useCallback(async (deviceId?: string): Promise<boolean> => {
    try {
      const service = serviceRef.current;
      if (!service) {
        throw new Error('服务未初始化');
      }
      
      const success = await service.switchCamera(deviceId || '');
      
      if (success) {
        const newStream = service.getCurrentStream();
        if (newStream) {
          setStream(newStream);
          
          // 更新视频元素
          if (videoElementRef.current) {
            videoElementRef.current.srcObject = newStream;
          }
          
          // 更新当前设备
          const device = availableDevices.find(d => d.deviceId === deviceId);
          setCurrentDevice(device || null);
        }
      }
      
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
      return false;
    }
  }, [availableDevices]);
  
  // 更新配置
  const updateConfig = useCallback(async (config: Partial<CameraConfig>): Promise<boolean> => {
    try {
      const service = serviceRef.current;
      if (!service) {
        throw new Error('服务未初始化');
      }
      
      const success = await service.updateConfig(config);
      
      if (success) {
        // 重新启动以应用新配置
        return await restart();
      }
      
      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
      return false;
    }
  }, [restart]);
  
  // 附加视频元素
  const attachVideoElement = useCallback((videoElement: HTMLVideoElement) => {
    videoElementRef.current = videoElement;
    
    // 如果当前有流，立即附加
    if (stream) {
      videoElement.srcObject = stream;
      videoElement.play().catch(error => {
        setError(error.message);
      });
    }
  }, [stream]);
  
  // 分离视频元素
  const detachVideoElement = useCallback(() => {
    if (videoElementRef.current) {
      videoElementRef.current.srcObject = null;
      videoElementRef.current = null;
    }
  }, []);
  
  // 获取视频元素
  const getVideoElement = useCallback(() => {
    return videoElementRef.current;
  }, []);
  
  // 拍摄快照
  const takeSnapshot = useCallback((): string | null => {
    try {
      const videoElement = videoElementRef.current;
      if (!videoElement) {
        throw new Error('没有可用的视频元素');
      }
      
      const canvas = document.createElement('canvas');
      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('无法创建canvas上下文');
      }
      
      ctx.drawImage(videoElement, 0, 0);
      return canvas.toDataURL('image/jpeg', 0.8);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      setError(errorMessage);
      return null;
    }
  }, []);
  
  // 清理资源
  const cleanup = useCallback(() => {
    stop();
    detachVideoElement();
    setIsInitialized(false);
    setError(null);
    setAvailableDevices([]);
    setCurrentDevice(null);
    setIsHealthy(false);
    setPerformanceStats({ fps: 0, frameDrops: 0, avgProcessTime: 0 });
  }, [stop, detachVideoElement]);
  
  // 组件卸载时清理
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);
  
  return {
    // 状态
    isInitialized,
    isLoading,
    error,
    stream,
    availableDevices,
    currentDevice,
    isHealthy,
    performanceStats,
    
    // 方法
    initialize,
    start,
    stop,
    restart,
    switchCamera,
    updateConfig,
    attachVideoElement,
    detachVideoElement,
    getVideoElement,
    takeSnapshot,
    cleanup
  };
};

export default useCameraMonitor;
export type { UseCameraMonitorReturn };