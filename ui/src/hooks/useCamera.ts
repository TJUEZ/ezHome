import { useState, useCallback, useRef, useEffect } from 'react';
import { log, LOG_CATEGORIES, PerformanceLogger, ErrorLogger } from '../utils/logger';

interface CameraConfig {
  width?: number;
  height?: number;
  frameRate?: number;
  facingMode?: 'user' | 'environment';
  deviceId?: string;
}

interface CameraDevice {
  deviceId: string;
  label: string;
  kind: string;
}

interface UseCameraReturn {
  // 状态
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  stream: MediaStream | null;
  availableDevices: CameraDevice[];
  currentDevice: CameraDevice | null;
  
  // 方法
  initialize: (config?: CameraConfig) => Promise<boolean>;
  switchCamera: (deviceId: string) => Promise<boolean>;
  cleanup: () => void;
  restart: () => Promise<boolean>;
  updateConfig: (config: Partial<CameraConfig>) => Promise<boolean>;
  requestPermission: () => Promise<boolean>;
  
  // 工具方法
  getVideoElement: () => HTMLVideoElement | null;
  takeSnapshot: () => string | null;
  getStreamStats: () => {
    width: number;
    height: number;
    frameRate: number;
    isActive: boolean;
  } | null;
}

/**
 * 摄像头管理自定义Hook
 * 封装摄像头的初始化、配置和生命周期管理
 */
export const useCamera = (
  videoRef: React.RefObject<HTMLVideoElement>,
  onError?: (error: string) => void
): UseCameraReturn => {
  // 状态
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [availableDevices, setAvailableDevices] = useState<CameraDevice[]>([]);
  const [currentDevice, setCurrentDevice] = useState<CameraDevice | null>(null);
  
  // 引用
  const configRef = useRef<CameraConfig>({
    width: 320,
    height: 240,
    frameRate: 30,
    facingMode: 'user'
  });
  const initializationAttemptsRef = useRef(0);
  const maxInitializationAttempts = 3;

  // 获取可用的摄像头设备
  const getAvailableDevices = useCallback(async (): Promise<CameraDevice[]> => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices
        .filter(device => device.kind === 'videoinput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `摄像头 ${device.deviceId.slice(0, 8)}`,
          kind: device.kind
        }));
      
      setAvailableDevices(videoDevices);
      return videoDevices;
    } catch (error) {
      console.error('获取摄像头设备列表失败:', error);
      return [];
    }
  }, []);

  // 清理摄像头资源
  const cleanup = useCallback(() => {
    log.debug(LOG_CATEGORIES.CAMERA, '开始清理摄像头资源');
    
    if (stream) {
      stream.getTracks().forEach(track => {
        if (track.readyState === 'live') {
          track.stop();
          log.debug(LOG_CATEGORIES.CAMERA, '停止摄像头轨道', { label: track.label, kind: track.kind });
        }
      });
      setStream(null);
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsInitialized(false);
    setCurrentDevice(null);
    setError(null);
    
    log.info(LOG_CATEGORIES.CAMERA, '摄像头资源已清理');
  }, [stream, videoRef]);

  // 检查摄像头权限状态
  const checkCameraPermission = useCallback(async (): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> => {
    try {
      if (!navigator.permissions) {
        return 'unsupported';
      }
      
      const permission = await navigator.permissions.query({ name: 'camera' as PermissionName });
      return permission.state;
    } catch (error) {
      log.warn(LOG_CATEGORIES.CAMERA, '无法检查摄像头权限状态:', error);
      return 'unsupported';
    }
  }, []);



  // 初始化摄像头
  const initialize = useCallback(async (config?: CameraConfig): Promise<boolean> => {
    return await PerformanceLogger.measureAsync('摄像头初始化', async () => {
      if (isLoading) {
        log.warn(LOG_CATEGORIES.CAMERA, '摄像头正在初始化中，请稍候...');
        return false;
      }

      setIsLoading(true);
      setError(null);
      initializationAttemptsRef.current++;

      try {
        log.info(LOG_CATEGORIES.CAMERA, '开始初始化摄像头');
        
        // 检查浏览器支持
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          const errorMsg = '浏览器不支持摄像头访问。请使用现代浏览器（Chrome、Firefox、Safari等）。';
          setError(errorMsg);
          onError?.(errorMsg);
          return false;
        }
        
        // 只有在已经初始化的情况下才清理之前的资源
        if (isInitialized || stream) {
          log.debug(LOG_CATEGORIES.CAMERA, '清理之前的摄像头资源');
          cleanup();
        }
        
        // 合并配置
        const finalConfig = {
          width: 320,
          height: 240,
          frameRate: 30,
          facingMode: 'user' as const,
          ...config
        };
        
        configRef.current = finalConfig;

        // 获取可用设备
        const devices = await getAvailableDevices();
        log.debug(LOG_CATEGORIES.CAMERA, '可用摄像头设备数量:', devices.length);
        
        if (devices.length === 0) {
          throw new Error('未找到可用的摄像头设备。请确保摄像头已连接。');
        }

        // 构建媒体约束
        const constraints: MediaStreamConstraints = {
          video: {
            width: { ideal: configRef.current.width },
            height: { ideal: configRef.current.height },
            frameRate: { ideal: configRef.current.frameRate },
            facingMode: configRef.current.facingMode
          }
        };

        // 如果指定了设备ID，使用它
        if (configRef.current.deviceId) {
          (constraints.video as MediaTrackConstraints).deviceId = {
            exact: configRef.current.deviceId
          };
        }

        log.debug(LOG_CATEGORIES.CAMERA, '请求摄像头流', constraints);
        
        // 直接请求摄像头访问，这会自动处理权限请求
        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        log.debug(LOG_CATEGORIES.CAMERA, '摄像头权限获取成功，视频轨道数:', mediaStream.getVideoTracks().length);
        
        if (!videoRef.current) {
          throw new Error('视频元素引用无效');
        }

        // 设置视频流
        log.debug(LOG_CATEGORIES.CAMERA, '设置视频流到视频元素...');
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
        
        // 等待视频元数据加载
        await new Promise<void>((resolve, reject) => {
          const video = videoRef.current!;
          
          const timeout = setTimeout(() => {
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
            video.removeEventListener('error', handleError);
            reject(new Error('视频加载超时'));
          }, 10000); // 10秒超时
          
          const handleLoadedMetadata = () => {
            clearTimeout(timeout);
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
            video.removeEventListener('error', handleError);
            log.debug(LOG_CATEGORIES.CAMERA, '视频元数据加载完成，尺寸:', video.videoWidth, 'x', video.videoHeight);
            resolve();
          };
          
          const handleError = (event: Event) => {
            clearTimeout(timeout);
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
            video.removeEventListener('error', handleError);
            log.error(LOG_CATEGORIES.CAMERA, '视频加载错误:', event);
            reject(new Error('视频加载失败'));
          };
          
          video.addEventListener('loadedmetadata', handleLoadedMetadata);
          video.addEventListener('error', handleError);
          
          // 开始播放
          log.debug(LOG_CATEGORIES.CAMERA, '开始播放视频...');
          video.play().catch((playError) => {
            log.error(LOG_CATEGORIES.CAMERA, '视频播放失败:', playError);
            reject(playError);
          });
        });

        // 获取当前设备信息
        const videoTrack = mediaStream.getVideoTracks()[0];
        if (videoTrack) {
          const settings = videoTrack.getSettings();
          const devices = await getAvailableDevices();
          const device = devices.find(d => d.deviceId === settings.deviceId);
          setCurrentDevice(device || null);
        }

        setIsInitialized(true);
        setError(null);
        initializationAttemptsRef.current = 0;
        
        log.info(LOG_CATEGORIES.CAMERA, '摄像头初始化成功', {
          config: configRef.current,
          settings: videoTrack?.getSettings()
        });
        
        return true;
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        ErrorLogger.logError(LOG_CATEGORIES.CAMERA, error instanceof Error ? error : new Error(errorMessage));
        
        setError(`摄像头初始化失败: ${errorMessage}`);
        setIsInitialized(false);
        onError?.(`摄像头初始化失败: ${errorMessage}`);
        
        // 如果初始化失败次数过多，停止重试
        if (initializationAttemptsRef.current >= maxInitializationAttempts) {
          const criticalError = '摄像头初始化失败次数过多，请检查权限设置';
          setError(criticalError);
          onError?.(criticalError);
        }
        
        return false;
      } finally {
        setIsLoading(false);
      }
    });
  }, [isLoading, cleanup, videoRef, getAvailableDevices, onError]);

  // 切换摄像头
  const switchCamera = useCallback(async (deviceId: string): Promise<boolean> => {
    const newConfig = { ...configRef.current, deviceId };
    return await initialize(newConfig);
  }, [initialize]);

  // 重启摄像头
  const restart = useCallback(async (): Promise<boolean> => {
    console.log('重启摄像头...');
    return await initialize(configRef.current);
  }, [initialize]);

  // 更新配置
  const updateConfig = useCallback(async (config: Partial<CameraConfig>): Promise<boolean> => {
    configRef.current = { ...configRef.current, ...config };
    
    if (isInitialized) {
      // 如果摄像头已初始化，重新初始化以应用新配置
      return await restart();
    }
    
    return true;
  }, [isInitialized, restart]);

  // 获取视频元素
  const getVideoElement = useCallback((): HTMLVideoElement | null => {
    return videoRef.current;
  }, [videoRef]);

  // 拍摄快照
  const takeSnapshot = useCallback((): string | null => {
    if (!videoRef.current || !isInitialized) {
      return null;
    }

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return null;
      }
      
      ctx.drawImage(video, 0, 0);
      return canvas.toDataURL('image/png');
    } catch (error) {
      console.error('拍摄快照失败:', error);
      return null;
    }
  }, [videoRef, isInitialized]);

  // 获取流统计信息
  const getStreamStats = useCallback(() => {
    if (!stream || !videoRef.current) {
      return null;
    }

    const video = videoRef.current;
    const videoTrack = stream.getVideoTracks()[0];
    
    if (!videoTrack) {
      return null;
    }

    const settings = videoTrack.getSettings();
    
    return {
      width: video.videoWidth || settings.width || 0,
      height: video.videoHeight || settings.height || 0,
      frameRate: settings.frameRate || 0,
      isActive: videoTrack.readyState === 'live'
    };
  }, [stream, videoRef]);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  // 监听设备变化
  useEffect(() => {
    const handleDeviceChange = () => {
      getAvailableDevices();
    };

    navigator.mediaDevices?.addEventListener('devicechange', handleDeviceChange);
    
    return () => {
      navigator.mediaDevices?.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [getAvailableDevices]);

  // 监听页面可见性变化
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && stream) {
        // 页面隐藏时暂停视频流
        stream.getVideoTracks().forEach(track => {
          track.enabled = false;
        });
      } else if (!document.hidden && stream) {
        // 页面显示时恢复视频流
        stream.getVideoTracks().forEach(track => {
          track.enabled = true;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [stream]);

  // 权限请求函数（保留用于向后兼容）
  const requestPermission = useCallback(async (): Promise<boolean> => {
    // 现在权限请求已集成到initialize函数中
    // 这个函数保留用于向后兼容，直接调用initialize
    return await initialize();
  }, [initialize]);

  return {
    // 状态
    isInitialized,
    isLoading,
    error,
    stream,
    availableDevices,
    currentDevice,
    
    // 方法
    initialize,
    switchCamera,
    cleanup,
    restart,
    updateConfig,
    getVideoElement,
    takeSnapshot,
    getStreamStats,
    requestPermission
  };
};

export type { CameraConfig, CameraDevice, UseCameraReturn };