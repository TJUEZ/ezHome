import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * 错误边界组件，用于捕获和处理React组件树中的JavaScript错误
 * 提供优雅的错误处理和用户友好的错误界面
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // 更新state以显示错误UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // 记录错误信息
    console.error('ErrorBoundary捕获到错误:', error, errorInfo);
    
    // 调用外部错误处理函数
    this.props.onError?.(error, errorInfo);
    
    // 可以在这里添加错误报告服务
    // 例如：reportErrorToService(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      // 如果提供了自定义fallback，使用它
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // 默认错误UI
      return (
        <div className="error-boundary">
          <div className="error-content">
            <h2>🚨 出现了一些问题</h2>
            <p>应用遇到了意外错误，但不用担心，您的数据是安全的。</p>
            
            <details className="error-details">
              <summary>错误详情</summary>
              <pre>{this.state.error?.message}</pre>
              <pre>{this.state.error?.stack}</pre>
            </details>
            
            <div className="error-actions">
              <button 
                onClick={this.handleRetry}
                className="retry-button"
              >
                重试
              </button>
              <button 
                onClick={() => window.location.reload()}
                className="reload-button"
              >
                刷新页面
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

// 错误边界的样式（可以移到单独的CSS文件中）
export const errorBoundaryStyles = `
.error-boundary {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  margin: 20px;
}

.error-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.1);
  text-align: center;
  max-width: 500px;
}

.error-content h2 {
  color: #e74c3c;
  margin-bottom: 15px;
  font-size: 24px;
}

.error-content p {
  color: #666;
  margin-bottom: 20px;
  line-height: 1.6;
}

.error-details {
  text-align: left;
  margin: 20px 0;
  background: #f8f9fa;
  border-radius: 4px;
  padding: 10px;
}

.error-details summary {
  cursor: pointer;
  font-weight: bold;
  color: #666;
  margin-bottom: 10px;
}

.error-details pre {
  background: #f1f3f4;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
  color: #333;
  margin: 5px 0;
}

.error-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-top: 20px;
}

.retry-button, .reload-button {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s ease;
}

.retry-button {
  background: #3498db;
  color: white;
}

.retry-button:hover {
  background: #2980b9;
  transform: translateY(-2px);
}

.reload-button {
  background: #95a5a6;
  color: white;
}

.reload-button:hover {
  background: #7f8c8d;
  transform: translateY(-2px);
}
`;