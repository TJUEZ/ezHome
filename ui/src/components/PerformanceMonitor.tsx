import React, { useEffect, useRef, useState, useCallback } from 'react';

interface PerformanceMetrics {
  fps: number;
  memoryUsage: number;
  renderTime: number;
  gestureProcessingTime: number;
  errorCount: number;
}

interface PerformanceMonitorProps {
  isVisible?: boolean;
  onMetricsUpdate?: (metrics: PerformanceMetrics) => void;
  maxErrorCount?: number;
  onErrorThresholdExceeded?: () => void;
}

/**
 * 性能监控组件
 * 监控FPS、内存使用、渲染时间等关键性能指标
 */
const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  isVisible = false,
  onMetricsUpdate,
  maxErrorCount = 10,
  onErrorThresholdExceeded
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 0,
    memoryUsage: 0,
    renderTime: 0,
    gestureProcessingTime: 0,
    errorCount: 0
  });

  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());
  const renderStartTimeRef = useRef(0);
  const errorCountRef = useRef(0);
  const metricsIntervalRef = useRef<NodeJS.Timeout>();

  // 开始渲染时间测量
  const startRenderMeasurement = useCallback(() => {
    renderStartTimeRef.current = performance.now();
  }, []);

  // 结束渲染时间测量
  const endRenderMeasurement = useCallback(() => {
    const renderTime = performance.now() - renderStartTimeRef.current;
    setMetrics(prev => ({ ...prev, renderTime }));
  }, []);

  // 记录错误
  const recordError = useCallback(() => {
    errorCountRef.current += 1;
    setMetrics(prev => ({ ...prev, errorCount: errorCountRef.current }));
    
    if (errorCountRef.current >= maxErrorCount) {
      onErrorThresholdExceeded?.();
    }
  }, [maxErrorCount, onErrorThresholdExceeded]);

  // 重置错误计数
  const resetErrorCount = useCallback(() => {
    errorCountRef.current = 0;
    setMetrics(prev => ({ ...prev, errorCount: 0 }));
  }, []);

  // 更新性能指标
  const updateMetrics = useCallback(() => {
    const now = performance.now();
    const deltaTime = now - lastTimeRef.current;
    
    if (deltaTime >= 1000) {
      // 计算FPS
      const fps = Math.round((frameCountRef.current * 1000) / deltaTime);
      
      // 获取内存使用情况（如果支持）
      let memoryUsage = 0;
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        memoryUsage = Math.round(memory.usedJSHeapSize / 1024 / 1024); // MB
      }
      
      const newMetrics = {
        ...metrics,
        fps,
        memoryUsage
      };
      
      setMetrics(newMetrics);
      onMetricsUpdate?.(newMetrics);
      
      frameCountRef.current = 0;
      lastTimeRef.current = now;
    }
    
    frameCountRef.current++;
  }, [metrics, onMetricsUpdate]);

  // 性能监控循环
  useEffect(() => {
    const animate = () => {
      updateMetrics();
      requestAnimationFrame(animate);
    };
    
    const animationId = requestAnimationFrame(animate);
    
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [updateMetrics]);

  // 定期清理和重置
  useEffect(() => {
    metricsIntervalRef.current = setInterval(() => {
      // 每5分钟重置错误计数
      if (errorCountRef.current > 0) {
        errorCountRef.current = Math.max(0, errorCountRef.current - 1);
        setMetrics(prev => ({ ...prev, errorCount: errorCountRef.current }));
      }
    }, 5 * 60 * 1000);

    return () => {
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current);
      }
    };
  }, []);

  // 获取性能状态颜色
  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return '#27ae60';
    if (value >= thresholds.warning) return '#f39c12';
    return '#e74c3c';
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="performance-monitor">
      <div className="performance-header">
        <h3>🔍 性能监控</h3>
        <button 
          onClick={resetErrorCount}
          className="reset-button"
          title="重置错误计数"
        >
          重置
        </button>
      </div>
      
      <div className="metrics-grid">
        <div className="metric-item">
          <span className="metric-label">FPS</span>
          <span 
            className="metric-value"
            style={{ color: getStatusColor(metrics.fps, { good: 25, warning: 15 }) }}
          >
            {metrics.fps}
          </span>
        </div>
        
        <div className="metric-item">
          <span className="metric-label">内存 (MB)</span>
          <span 
            className="metric-value"
            style={{ color: getStatusColor(100 - metrics.memoryUsage, { good: 50, warning: 20 }) }}
          >
            {metrics.memoryUsage}
          </span>
        </div>
        
        <div className="metric-item">
          <span className="metric-label">渲染时间 (ms)</span>
          <span 
            className="metric-value"
            style={{ color: getStatusColor(50 - metrics.renderTime, { good: 30, warning: 10 }) }}
          >
            {metrics.renderTime.toFixed(1)}
          </span>
        </div>
        
        <div className="metric-item">
          <span className="metric-label">手势处理 (ms)</span>
          <span 
            className="metric-value"
            style={{ color: getStatusColor(100 - metrics.gestureProcessingTime, { good: 70, warning: 30 }) }}
          >
            {metrics.gestureProcessingTime.toFixed(1)}
          </span>
        </div>
        
        <div className="metric-item">
          <span className="metric-label">错误计数</span>
          <span 
            className="metric-value"
            style={{ color: getStatusColor(maxErrorCount - metrics.errorCount, { good: maxErrorCount * 0.7, warning: maxErrorCount * 0.3 }) }}
          >
            {metrics.errorCount}
          </span>
        </div>
      </div>
      
      {metrics.errorCount >= maxErrorCount && (
        <div className="warning-message">
          ⚠️ 错误计数过高，建议检查系统状态
        </div>
      )}
    </div>
  );
};

export default PerformanceMonitor;
export type { PerformanceMetrics };

// CSS样式
export const performanceMonitorStyles = `
.performance-monitor {
  position: fixed;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 15px;
  border-radius: 8px;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  z-index: 1000;
  min-width: 200px;
  backdrop-filter: blur(10px);
}

.performance-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  padding-bottom: 8px;
}

.performance-header h3 {
  margin: 0;
  font-size: 14px;
  color: #3498db;
}

.reset-button {
  background: #e74c3c;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 10px;
  transition: background 0.3s;
}

.reset-button:hover {
  background: #c0392b;
}

.metrics-grid {
  display: grid;
  gap: 8px;
}

.metric-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
}

.metric-label {
  color: #bdc3c7;
  font-size: 11px;
}

.metric-value {
  font-weight: bold;
  font-size: 13px;
  text-align: right;
}

.warning-message {
  margin-top: 10px;
  padding: 8px;
  background: rgba(231, 76, 60, 0.2);
  border: 1px solid #e74c3c;
  border-radius: 4px;
  font-size: 11px;
  text-align: center;
}

@media (max-width: 768px) {
  .performance-monitor {
    top: 10px;
    right: 10px;
    font-size: 10px;
    padding: 10px;
    min-width: 150px;
  }
  
  .metric-value {
    font-size: 11px;
  }
}
`;