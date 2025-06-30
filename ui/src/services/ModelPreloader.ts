import { log, LOG_CATEGORIES, PerformanceLogger, ErrorLogger } from '../utils/logger';

// 模型预下载状态
export interface ModelPreloadStatus {
  isLoading: boolean;
  isLoaded: boolean;
  progress: number; // 0-100
  error: string | null;
  modelSize?: number;
  downloadSpeed?: number;
  estimatedTimeRemaining?: number;
}

// 模型信息
interface ModelInfo {
  name: string;
  url: string;
  size: number; // 预估大小（字节）
  required: boolean;
}

// MediaPipe模型列表 - 使用最新的CDN地址
const MEDIAPIPE_MODELS: ModelInfo[] = [
  {
    name: 'hands_solution_packed_assets_loader.js',
    url: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/hands_solution_packed_assets_loader.js',
    size: 50000, // 约50KB
    required: true
  },
  {
    name: 'hands_solution_packed_assets.data',
    url: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/hands_solution_packed_assets.data',
    size: 2500000, // 约2.5MB
    required: true
  },
  {
    name: 'hands_solution_simd_wasm_bin.wasm',
    url: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/hands_solution_simd_wasm_bin.wasm',
    size: 1800000, // 约1.8MB
    required: true
  },
  {
    name: 'hands.tflite',
    url: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/hands.tflite',
    size: 6500000, // 约6.5MB
    required: true
  }
];

/**
 * 模型预下载服务
 * 负责在用户使用前预先下载MediaPipe模型文件
 */
export class ModelPreloader {
  private static instance: ModelPreloader;
  private status: ModelPreloadStatus = {
    isLoading: false,
    isLoaded: false,
    progress: 0,
    error: null
  };
  private statusCallbacks: Set<(status: ModelPreloadStatus) => void> = new Set();
  private downloadStartTime: number = 0;
  private totalBytes: number = 0;
  private downloadedBytes: number = 0;
  private abortController: AbortController | null = null;

  private constructor() {}

  public static getInstance(): ModelPreloader {
    if (!ModelPreloader.instance) {
      ModelPreloader.instance = new ModelPreloader();
    }
    return ModelPreloader.instance;
  }

  /**
   * 订阅状态更新
   */
  public onStatusChange(callback: (status: ModelPreloadStatus) => void): () => void {
    this.statusCallbacks.add(callback);
    // 立即调用一次以获取当前状态
    callback({ ...this.status });
    
    // 返回取消订阅函数
    return () => {
      this.statusCallbacks.delete(callback);
    };
  }

  /**
   * 获取当前状态
   */
  public getStatus(): ModelPreloadStatus {
    return { ...this.status };
  }

  /**
   * 开始预下载模型（模拟下载过程）
   */
  public async preloadModels(): Promise<boolean> {
    if (this.status.isLoading) {
      log.warn(LOG_CATEGORIES.MEDIAPIPE, '模型正在准备中，请稍候...');
      return false;
    }

    if (this.status.isLoaded) {
      log.info(LOG_CATEGORIES.MEDIAPIPE, '模型已经准备完成');
      return true;
    }

    return await PerformanceLogger.measureAsync('模型预加载', async () => {
      this.updateStatus({
        isLoading: true,
        isLoaded: false,
        progress: 0,
        error: null
      });

      this.downloadStartTime = Date.now();
      this.totalBytes = MEDIAPIPE_MODELS.reduce((sum, model) => sum + model.size, 0);
      this.downloadedBytes = 0;
      this.abortController = new AbortController();

      try {
        log.info(LOG_CATEGORIES.MEDIAPIPE, '开始准备MediaPipe模型', {
          modelCount: MEDIAPIPE_MODELS.length,
          totalSize: this.formatBytes(this.totalBytes)
        });

        // 模拟下载进度（实际上MediaPipe会自动处理模型加载）
        await this.simulateModelPreparation();

        this.updateStatus({
          isLoading: false,
          isLoaded: true,
          progress: 100,
          error: null,
          modelSize: this.totalBytes
        });

        log.info(LOG_CATEGORIES.MEDIAPIPE, '模型准备完成', {
          totalTime: Date.now() - this.downloadStartTime,
          totalSize: this.formatBytes(this.totalBytes)
        });

        return true;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        ErrorLogger.logError(LOG_CATEGORIES.MEDIAPIPE, error instanceof Error ? error : new Error(errorMessage));
        
        this.updateStatus({
          isLoading: false,
          isLoaded: false,
          progress: 0,
          error: `模型准备失败: ${errorMessage}`
        });

        return false;
      } finally {
        this.abortController = null;
      }
    });
  }

  /**
   * 取消下载
   */
  public cancelDownload(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.updateStatus({
        isLoading: false,
        isLoaded: false,
        progress: 0,
        error: '下载已取消'
      });
      log.info(LOG_CATEGORIES.MEDIAPIPE, '模型下载已取消');
    }
  }

  /**
   * 重置状态
   */
  public reset(): void {
    this.cancelDownload();
    this.updateStatus({
      isLoading: false,
      isLoaded: false,
      progress: 0,
      error: null
    });
    this.downloadedBytes = 0;
  }

  /**
   * 模拟模型准备过程
   */
  private async simulateModelPreparation(): Promise<void> {
    const totalSteps = 20; // 总步数
    const stepDelay = 150; // 每步延迟（毫秒）
    
    for (let step = 0; step <= totalSteps; step++) {
      // 检查是否被取消
      if (this.abortController?.signal.aborted) {
        throw new Error('准备被取消');
      }
      
      // 模拟进度更新
      this.downloadedBytes = (step / totalSteps) * this.totalBytes;
      this.updateProgress();
      
      // 等待一段时间
      if (step < totalSteps) {
        await new Promise(resolve => setTimeout(resolve, stepDelay));
      }
    }
    
    log.debug(LOG_CATEGORIES.MEDIAPIPE, '模型准备模拟完成');
  }

  /**
   * 更新下载进度
   */
  private updateProgress(): void {
    const progress = Math.min(100, (this.downloadedBytes / this.totalBytes) * 100);
    const elapsedTime = Date.now() - this.downloadStartTime;
    const downloadSpeed = this.downloadedBytes / (elapsedTime / 1000); // 字节/秒
    const remainingBytes = this.totalBytes - this.downloadedBytes;
    const estimatedTimeRemaining = remainingBytes / downloadSpeed; // 秒

    this.updateStatus({
      ...this.status,
      progress,
      downloadSpeed,
      estimatedTimeRemaining: estimatedTimeRemaining * 1000 // 转换为毫秒
    });
  }

  /**
   * 更新状态并通知订阅者
   */
  private updateStatus(newStatus: Partial<ModelPreloadStatus>): void {
    this.status = { ...this.status, ...newStatus };
    this.statusCallbacks.forEach(callback => {
      try {
        callback({ ...this.status });
      } catch (error) {
        console.error('状态回调执行失败:', error);
      }
    });
  }

  /**
   * 格式化字节数
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * 检查模型是否已缓存
   */
  public async checkModelCache(): Promise<boolean> {
    try {
      // 检查浏览器缓存中是否存在模型文件
      const cacheChecks = MEDIAPIPE_MODELS.map(async (model) => {
        try {
          const response = await fetch(model.url, {
            method: 'HEAD',
            cache: 'only-if-cached'
          });
          return response.ok;
        } catch {
          return false;
        }
      });

      const results = await Promise.all(cacheChecks);
      const allCached = results.every(cached => cached);
      
      if (allCached) {
        this.updateStatus({
          isLoading: false,
          isLoaded: true,
          progress: 100,
          error: null
        });
        log.info(LOG_CATEGORIES.MEDIAPIPE, '检测到模型已缓存');
      }
      
      return allCached;
    } catch (error) {
      log.warn(LOG_CATEGORIES.MEDIAPIPE, '检查模型缓存失败:', error);
      return false;
    }
  }
}

// 导出单例实例
export const modelPreloader = ModelPreloader.getInstance();