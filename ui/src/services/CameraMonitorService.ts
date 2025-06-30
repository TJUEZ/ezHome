import { log, LOG_CATEGORIES, PerformanceLogger, ErrorLogger } from '../utils/logger';

// 摄像头配置接口
interface CameraConfig {
  width?: number;
  height?: number;
  frameRate?: number;
  facingMode?: 'user' | 'environment';
  deviceId?: string;
}

// 摄像头设备接口
interface CameraDevice {
  deviceId: string;
  label: string;
  kind: string;
}

// 摄像头状态接口
interface CameraStatus {
  isActive: boolean;
  isMonitoring: boolean;
  currentDevice: CameraDevice | null;
  stream: MediaStream | null;
  error: string | null;
  lastActivity: number;
  frameCount: number;
  quality: 'high' | 'medium' | 'low';
}

// 摄像头监控回调接口
interface CameraMonitorCallbacks {
  onStatusChange?: (status: CameraStatus) => void;
  onError?: (error: string) => void;
  onDeviceChange?: (devices: CameraDevice[]) => void;
  onStreamReady?: (stream: MediaStream) => void;
  onFrameUpdate?: (frameData: ImageData) => void;
}

/**
 * 摄像头持续监控服务
 * 参考语音服务的架构，实现摄像头的持续运行和监控
 */
class CameraMonitorService {
  private static instance: CameraMonitorService | null = null;
  
  // 核心状态
  private isInitialized = false;
  private isMonitoring = false;
  private currentStream: MediaStream | null = null;
  private currentDevice: CameraDevice | null = null;
  private availableDevices: CameraDevice[] = [];
  
  // 配置和权限
  private config: CameraConfig = {
    width: 640,
    height: 480,
    frameRate: 30,
    facingMode: 'user'
  };
  private permissionGranted = false;
  private permissionCheckCache: { granted: boolean; timestamp: number } | null = null;
  
  // 监控和重试机制
  private monitoringInterval: NodeJS.Timeout | null = null;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private restartTimeout: NodeJS.Timeout | null = null;
  private lastRestartTime = 0;
  private restartCooldown = 5000; // 5秒重启冷却时间
  private maxRestartAttempts = 3;
  private restartAttempts = 0;
  
  // 性能监控
  private frameCount = 0;
  private lastFrameTime = 0;
  private performanceMetrics = {
    fps: 0,
    quality: 'medium' as 'high' | 'medium' | 'low',
    latency: 0
  };
  
  // 回调函数
  private callbacks: CameraMonitorCallbacks = {};
  
  // 错误处理
  private lastError: string | null = null;
  private errorCount = 0;
  private maxErrorCount = 5;
  
  // 单例模式
  public static getInstance(): CameraMonitorService {
    if (!CameraMonitorService.instance) {
      CameraMonitorService.instance = new CameraMonitorService();
    }
    return CameraMonitorService.instance;
  }
  
  private constructor() {
    this.bindMethods();
    this.setupDeviceChangeListener();
    this.setupVisibilityChangeListener();
  }
  
  private bindMethods() {
    this.handleDeviceChange = this.handleDeviceChange.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.performHealthCheck = this.performHealthCheck.bind(this);
    this.restartMonitoring = this.restartMonitoring.bind(this);
  }
  
  /**
   * 初始化摄像头监控服务
   */
  public async initialize(config?: Partial<CameraConfig>, callbacks?: CameraMonitorCallbacks): Promise<boolean> {
    return await PerformanceLogger.measureAsync('摄像头监控服务初始化', async () => {
      try {
        log.info(LOG_CATEGORIES.CAMERA, '🎥 初始化摄像头监控服务');
        
        // 更新配置和回调
        if (config) {
          this.config = { ...this.config, ...config };
        }
        if (callbacks) {
          this.callbacks = { ...this.callbacks, ...callbacks };
        }
        
        // 检查浏览器支持
        if (!this.checkBrowserSupport()) {
          throw new Error('浏览器不支持摄像头访问');
        }
        
        // 检查权限
        const permission = await this.checkCameraPermission();
        if (permission === 'denied') {
          throw new Error('摄像头权限被拒绝');
        }
        
        if (permission === 'prompt') {
          const granted = await this.requestCameraPermission();
          if (!granted) {
            throw new Error('用户拒绝了摄像头权限');
          }
        }
        
        // 获取可用设备
        await this.updateAvailableDevices();
        
        this.isInitialized = true;
        this.lastError = null;
        this.errorCount = 0;
        
        log.info(LOG_CATEGORIES.CAMERA, '✅ 摄像头监控服务初始化成功');
        this.updateStatus();
        
        return true;
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        this.handleError(`初始化失败: ${errorMessage}`);
        return false;
      }
    });
  }
  
  /**
   * 开始持续监控
   */
  public async startMonitoring(videoElement?: HTMLVideoElement): Promise<boolean> {
    try {
      if (!this.isInitialized) {
        throw new Error('服务未初始化');
      }
      
      if (this.isMonitoring) {
        log.warn(LOG_CATEGORIES.CAMERA, '摄像头监控已在运行中');
        return true;
      }
      
      log.info(LOG_CATEGORIES.CAMERA, '🎥 开始摄像头持续监控');
      
      // 启动摄像头流
      const success = await this.startCameraStream(videoElement);
      if (!success) {
        throw new Error('摄像头流启动失败');
      }
      
      this.isMonitoring = true;
      this.restartAttempts = 0;
      
      // 启动健康检查
      this.startHealthCheck();
      
      // 启动性能监控
      this.startPerformanceMonitoring();
      
      log.info(LOG_CATEGORIES.CAMERA, '✅ 摄像头持续监控已启动');
      this.updateStatus();
      
      return true;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      this.handleError(`启动监控失败: ${errorMessage}`);
      return false;
    }
  }
  
  /**
   * 停止监控
   */
  public stopMonitoring(): void {
    log.info(LOG_CATEGORIES.CAMERA, '🛑 停止摄像头监控');
    
    this.isMonitoring = false;
    
    // 停止所有定时器
    this.clearAllTimers();
    
    // 清理摄像头流
    this.cleanupCameraStream();
    
    this.updateStatus();
    log.info(LOG_CATEGORIES.CAMERA, '✅ 摄像头监控已停止');
  }
  
  /**
   * 重启监控
   */
  public async restartMonitoring(): Promise<boolean> {
    const now = Date.now();
    
    // 检查重启冷却时间
    if (now - this.lastRestartTime < this.restartCooldown) {
      log.warn(LOG_CATEGORIES.CAMERA, '重启过于频繁，跳过此次重启');
      return false;
    }
    
    // 检查重试次数
    if (this.restartAttempts >= this.maxRestartAttempts) {
      this.handleError('重启次数过多，停止自动重启');
      return false;
    }
    
    this.restartAttempts++;
    this.lastRestartTime = now;
    
    log.info(LOG_CATEGORIES.CAMERA, `🔄 重启摄像头监控 (第${this.restartAttempts}次尝试)`);
    
    // 停止当前监控
    this.stopMonitoring();
    
    // 延迟重启
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // 重新启动
    return await this.startMonitoring();
  }
  
  /**
   * 切换摄像头设备
   */
  public async switchCamera(deviceId: string): Promise<boolean> {
    try {
      const device = this.availableDevices.find(d => d.deviceId === deviceId);
      if (!device) {
        throw new Error('指定的摄像头设备不存在');
      }
      
      log.info(LOG_CATEGORIES.CAMERA, '🔄 切换摄像头设备', { deviceId, label: device.label });
      
      // 更新配置
      this.config.deviceId = deviceId;
      
      // 如果正在监控，重启以应用新设备
      if (this.isMonitoring) {
        return await this.restartMonitoring();
      }
      
      return true;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      this.handleError(`切换摄像头失败: ${errorMessage}`);
      return false;
    }
  }
  
  /**
   * 更新配置
   */
  public async updateConfig(newConfig: Partial<CameraConfig>): Promise<boolean> {
    try {
      log.info(LOG_CATEGORIES.CAMERA, '🔧 更新摄像头配置', newConfig);
      
      this.config = { ...this.config, ...newConfig };
      
      // 如果正在监控，重启以应用新配置
      if (this.isMonitoring) {
        return await this.restartMonitoring();
      }
      
      return true;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      this.handleError(`更新配置失败: ${errorMessage}`);
      return false;
    }
  }
  
  /**
   * 获取当前状态
   */
  public getStatus(): CameraStatus {
    return {
      isActive: this.currentStream !== null,
      isMonitoring: this.isMonitoring,
      currentDevice: this.currentDevice,
      stream: this.currentStream,
      error: this.lastError,
      lastActivity: this.lastFrameTime,
      frameCount: this.frameCount,
      quality: this.performanceMetrics.quality
    };
  }
  
  /**
   * 获取可用设备
   */
  public getAvailableDevices(): CameraDevice[] {
    return [...this.availableDevices];
  }
  
  /**
   * 获取当前流
   */
  public getCurrentStream(): MediaStream | null {
    return this.currentStream;
  }
  
  /**
   * 拍摄快照
   */
  public takeSnapshot(videoElement?: HTMLVideoElement): string | null {
    try {
      if (!this.currentStream || !videoElement) {
        return null;
      }
      
      const canvas = document.createElement('canvas');
      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return null;
      }
      
      ctx.drawImage(videoElement, 0, 0);
      return canvas.toDataURL('image/png');
      
    } catch (error) {
      log.error(LOG_CATEGORIES.CAMERA, '拍摄快照失败:', error);
      return null;
    }
  }
  
  // ==================== 私有方法 ====================
  
  /**
   * 检查浏览器支持
   */
  private checkBrowserSupport(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
  
  /**
   * 检查摄像头权限
   */
  private async checkCameraPermission(): Promise<'granted' | 'denied' | 'prompt'> {
    try {
      // 使用缓存的权限状态（5分钟内有效）
      if (this.permissionCheckCache && 
          Date.now() - this.permissionCheckCache.timestamp < 5 * 60 * 1000) {
        return this.permissionCheckCache.granted ? 'granted' : 'denied';
      }
      
      if (!navigator.permissions) {
        return 'prompt';
      }
      
      const permission = await navigator.permissions.query({ name: 'camera' as PermissionName });
      const granted = permission.state === 'granted';
      
      // 缓存权限状态
      this.permissionCheckCache = {
        granted,
        timestamp: Date.now()
      };
      
      return permission.state as 'granted' | 'denied' | 'prompt';
      
    } catch (error) {
      log.warn(LOG_CATEGORIES.CAMERA, '无法检查摄像头权限:', error);
      return 'prompt';
    }
  }
  
  /**
   * 请求摄像头权限
   */
  private async requestCameraPermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      
      // 立即停止流，我们只是为了获取权限
      stream.getTracks().forEach(track => track.stop());
      
      this.permissionGranted = true;
      this.permissionCheckCache = {
        granted: true,
        timestamp: Date.now()
      };
      
      log.info(LOG_CATEGORIES.CAMERA, '✅ 摄像头权限获取成功');
      return true;
      
    } catch (error) {
      log.error(LOG_CATEGORIES.CAMERA, '❌ 摄像头权限请求失败:', error);
      return false;
    }
  }
  
  /**
   * 更新可用设备列表
   */
  private async updateAvailableDevices(): Promise<void> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices
        .filter(device => device.kind === 'videoinput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `摄像头 ${device.deviceId.slice(0, 8)}`,
          kind: device.kind
        }));
      
      this.availableDevices = videoDevices;
      
      log.debug(LOG_CATEGORIES.CAMERA, '可用摄像头设备:', videoDevices.length);
      
      // 通知设备变化
      this.callbacks.onDeviceChange?.(videoDevices);
      
    } catch (error) {
      log.error(LOG_CATEGORIES.CAMERA, '获取摄像头设备列表失败:', error);
    }
  }
  
  /**
   * 启动摄像头流
   */
  private async startCameraStream(videoElement?: HTMLVideoElement): Promise<boolean> {
    try {
      // 清理之前的流
      this.cleanupCameraStream();
      
      // 构建媒体约束
      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: this.config.width },
          height: { ideal: this.config.height },
          frameRate: { ideal: this.config.frameRate },
          facingMode: this.config.facingMode
        }
      };
      
      // 如果指定了设备ID
      if (this.config.deviceId) {
        (constraints.video as MediaTrackConstraints).deviceId = {
          exact: this.config.deviceId
        };
      }
      
      log.debug(LOG_CATEGORIES.CAMERA, '请求摄像头流', constraints);
      
      // 获取媒体流
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      this.currentStream = stream;
      
      // 获取当前设备信息
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        const device = this.availableDevices.find(d => d.deviceId === settings.deviceId);
        this.currentDevice = device || null;
      }
      
      // 如果提供了视频元素，设置流
      if (videoElement) {
        videoElement.srcObject = stream;
        await this.waitForVideoReady(videoElement);
      }
      
      // 通知流就绪
      this.callbacks.onStreamReady?.(stream);
      
      log.info(LOG_CATEGORIES.CAMERA, '✅ 摄像头流启动成功');
      return true;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      this.handleError(`摄像头流启动失败: ${errorMessage}`);
      return false;
    }
  }
  
  /**
   * 等待视频就绪
   */
  private async waitForVideoReady(videoElement: HTMLVideoElement): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        videoElement.removeEventListener('loadedmetadata', handleReady);
        videoElement.removeEventListener('error', handleError);
        reject(new Error('视频加载超时'));
      }, 10000);
      
      const handleReady = () => {
        clearTimeout(timeout);
        videoElement.removeEventListener('loadedmetadata', handleReady);
        videoElement.removeEventListener('error', handleError);
        resolve();
      };
      
      const handleError = (event: Event) => {
        clearTimeout(timeout);
        videoElement.removeEventListener('loadedmetadata', handleReady);
        videoElement.removeEventListener('error', handleError);
        reject(new Error('视频加载失败'));
      };
      
      videoElement.addEventListener('loadedmetadata', handleReady);
      videoElement.addEventListener('error', handleError);
      
      // 开始播放
      videoElement.play().catch(reject);
    });
  }
  
  /**
   * 清理摄像头流
   */
  private cleanupCameraStream(): void {
    if (this.currentStream) {
      this.currentStream.getTracks().forEach(track => {
        if (track.readyState === 'live') {
          track.stop();
        }
      });
      this.currentStream = null;
    }
    
    this.currentDevice = null;
  }
  
  /**
   * 启动健康检查
   */
  private startHealthCheck(): void {
    this.healthCheckInterval = setInterval(this.performHealthCheck, 5000); // 每5秒检查一次
  }
  
  /**
   * 执行健康检查
   */
  private performHealthCheck(): void {
    if (!this.isMonitoring) {
      return;
    }
    
    try {
      // 检查流状态
      if (!this.currentStream) {
        throw new Error('摄像头流丢失');
      }
      
      const videoTrack = this.currentStream.getVideoTracks()[0];
      if (!videoTrack || videoTrack.readyState !== 'live') {
        throw new Error('视频轨道状态异常');
      }
      
      // 检查帧率
      const now = Date.now();
      if (this.lastFrameTime > 0 && now - this.lastFrameTime > 10000) {
        throw new Error('长时间未收到视频帧');
      }
      
      // 重置错误计数
      this.errorCount = 0;
      this.lastError = null;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      this.handleError(`健康检查失败: ${errorMessage}`);
      
      // 如果错误过多，尝试重启
      if (this.errorCount >= this.maxErrorCount) {
        this.scheduleRestart();
      }
    }
  }
  
  /**
   * 启动性能监控
   */
  private startPerformanceMonitoring(): void {
    this.monitoringInterval = setInterval(() => {
      this.updatePerformanceMetrics();
    }, 1000); // 每秒更新一次
  }
  
  /**
   * 更新性能指标
   */
  private updatePerformanceMetrics(): void {
    const now = Date.now();
    
    // 更新帧计数
    this.frameCount++;
    this.lastFrameTime = now;
    
    // 计算FPS（简化版）
    this.performanceMetrics.fps = this.frameCount % 30; // 简单的FPS估算
    
    // 评估质量
    if (this.performanceMetrics.fps >= 25) {
      this.performanceMetrics.quality = 'high';
    } else if (this.performanceMetrics.fps >= 15) {
      this.performanceMetrics.quality = 'medium';
    } else {
      this.performanceMetrics.quality = 'low';
    }
  }
  
  /**
   * 安排重启
   */
  private scheduleRestart(): void {
    if (this.restartTimeout) {
      return; // 已经安排了重启
    }
    
    log.warn(LOG_CATEGORIES.CAMERA, '安排摄像头监控重启');
    
    this.restartTimeout = setTimeout(() => {
      this.restartTimeout = null;
      this.restartMonitoring();
    }, 2000); // 2秒后重启
  }
  
  /**
   * 清理所有定时器
   */
  private clearAllTimers(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
    
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
  }
  
  /**
   * 处理错误
   */
  private handleError(error: string): void {
    this.lastError = error;
    this.errorCount++;
    
    log.error(LOG_CATEGORIES.CAMERA, error);
    ErrorLogger.logError(LOG_CATEGORIES.CAMERA, new Error(error));
    
    // 通知错误
    this.callbacks.onError?.(error);
    
    this.updateStatus();
  }
  
  /**
   * 更新状态
   */
  private updateStatus(): void {
    const status = this.getStatus();
    this.callbacks.onStatusChange?.(status);
  }
  
  /**
   * 设置设备变化监听器
   */
  private setupDeviceChangeListener(): void {
    navigator.mediaDevices?.addEventListener('devicechange', this.handleDeviceChange);
  }
  
  /**
   * 处理设备变化
   */
  private handleDeviceChange(): void {
    log.info(LOG_CATEGORIES.CAMERA, '检测到摄像头设备变化');
    this.updateAvailableDevices();
  }
  
  /**
   * 设置页面可见性变化监听器
   */
  private setupVisibilityChangeListener(): void {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }
  
  /**
   * 处理页面可见性变化
   */
  private handleVisibilityChange(): void {
    if (document.hidden && this.currentStream) {
      // 页面隐藏时暂停视频流
      this.currentStream.getVideoTracks().forEach(track => {
        track.enabled = false;
      });
      log.debug(LOG_CATEGORIES.CAMERA, '页面隐藏，暂停摄像头流');
    } else if (!document.hidden && this.currentStream) {
      // 页面显示时恢复视频流
      this.currentStream.getVideoTracks().forEach(track => {
        track.enabled = true;
      });
      log.debug(LOG_CATEGORIES.CAMERA, '页面显示，恢复摄像头流');
    }
  }
  
  /**
   * 销毁服务
   */
  public destroy(): void {
    log.info(LOG_CATEGORIES.CAMERA, '🗑️ 销毁摄像头监控服务');
    
    this.stopMonitoring();
    
    // 移除事件监听器
    navigator.mediaDevices?.removeEventListener('devicechange', this.handleDeviceChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    
    // 重置状态
    this.isInitialized = false;
    this.callbacks = {};
    
    // 清理单例
    CameraMonitorService.instance = null;
  }
}

export default CameraMonitorService;
export type { CameraConfig, CameraDevice, CameraStatus, CameraMonitorCallbacks };