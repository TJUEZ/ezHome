import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Hands, Results } from '@mediapipe/hands';
import '../styles/GestureWatchInterface.css';

interface SimpleGestureInterfaceProps {
  onClose?: () => void;
}

interface GestureBinding {
  id: string;
  gesture: string;
  command: string;
  description?: string;
}

const SimpleGestureInterface: React.FC<SimpleGestureInterfaceProps> = ({ onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentGesture, setCurrentGesture] = useState<string>('');
  const [showConfig, setShowConfig] = useState(false);
  const [bindings, setBindings] = useState<GestureBinding[]>([
    { id: '1', gesture: '握拳', command: '打开客厅灯', description: '紧握拳头' },
    { id: '2', gesture: '张开手掌', command: '关闭客厅灯', description: '完全张开手掌' },
    { id: '3', gesture: 'V字手势', command: '播放音乐', description: '食指和中指呈V字' },
    { id: '4', gesture: '竖拇指', command: '增大音量', description: '竖起拇指点赞' }
  ]);
  const [newGesture, setNewGesture] = useState('');
  const [newCommand, setNewCommand] = useState('');

  // 初始化摄像头
  const initializeCamera = useCallback(async () => {
    try {
      console.log('正在初始化摄像头...');
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await new Promise<void>((resolve) => {
          videoRef.current!.onloadedmetadata = () => {
            videoRef.current!.play();
            resolve();
          };
        });
        console.log('摄像头初始化成功');
      }
      
      return true;
    } catch (error) {
      console.error('摄像头初始化失败:', error);
      setError('无法访问摄像头，请检查权限设置');
      return false;
    }
  }, []);

  // 初始化MediaPipe
  const initializeMediaPipe = useCallback(async () => {
    try {
      console.log('正在初始化MediaPipe...');
      
      const hands = new Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/${file}`;
        }
      });
      
      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.5,
        staticImageMode: false
      });
      
      hands.onResults(onResults);
      handsRef.current = hands;
      
      console.log('MediaPipe初始化成功');
      return true;
    } catch (error) {
      console.error('MediaPipe初始化失败:', error);
      setError('手势识别引擎初始化失败');
      return false;
    }
  }, []);

  // 处理MediaPipe结果
  const onResults = useCallback((results: Results) => {
    if (!canvasRef.current || !videoRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    
    // 设置画布尺寸
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制手部关键点
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      for (const landmarks of results.multiHandLandmarks) {
        drawLandmarks(ctx, landmarks);
        drawConnections(ctx, landmarks);
        
        // 简单的手势识别
        const gesture = recognizeSimpleGesture(landmarks);
        if (gesture) {
          setCurrentGesture(gesture);
        }
      }
    } else {
      setCurrentGesture('');
    }
  }, []);

  // 绘制关键点
  const drawLandmarks = (ctx: CanvasRenderingContext2D, landmarks: any[]) => {
    landmarks.forEach((landmark, index) => {
      const x = landmark.x * ctx.canvas.width;
      const y = landmark.y * ctx.canvas.height;
      
      // 绘制外圈（白色边框）
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fill();
      
      // 绘制内圈（红色关键点）
      ctx.fillStyle = '#FF0000';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fill();
      
      // 为重要关键点添加标识
      if ([4, 8, 12, 16, 20].includes(index)) { // 手指尖
        ctx.fillStyle = '#00FF00';
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
  };

  // 绘制连接线
  const drawConnections = (ctx: CanvasRenderingContext2D, landmarks: any[]) => {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],  // 拇指
      [0, 5], [5, 6], [6, 7], [7, 8],  // 食指
      [0, 9], [9, 10], [10, 11], [11, 12],  // 中指
      [0, 13], [13, 14], [14, 15], [15, 16],  // 无名指
      [0, 17], [17, 18], [18, 19], [19, 20],  // 小指
      [5, 9], [9, 13], [13, 17]  // 手掌连接
    ];
    
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      if (startPoint && endPoint) {
        // 绘制外层线条（白色边框）
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(startPoint.x * ctx.canvas.width, startPoint.y * ctx.canvas.height);
        ctx.lineTo(endPoint.x * ctx.canvas.width, endPoint.y * ctx.canvas.height);
        ctx.stroke();
        
        // 绘制内层线条（绿色）
        ctx.strokeStyle = '#00FF00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startPoint.x * ctx.canvas.width, startPoint.y * ctx.canvas.height);
        ctx.lineTo(endPoint.x * ctx.canvas.width, endPoint.y * ctx.canvas.height);
        ctx.stroke();
      }
    });
  };

  // 简单的手势识别
  const recognizeSimpleGesture = (landmarks: any[]): string => {
    if (!landmarks || landmarks.length < 21) return '';
    
    // 计算手指是否伸直
    const isThumbUp = landmarks[4].y < landmarks[3].y;
    const isIndexUp = landmarks[8].y < landmarks[6].y;
    const isMiddleUp = landmarks[12].y < landmarks[10].y;
    const isRingUp = landmarks[16].y < landmarks[14].y;
    const isPinkyUp = landmarks[20].y < landmarks[18].y;
    
    const fingersUp = [isThumbUp, isIndexUp, isMiddleUp, isRingUp, isPinkyUp];
    const upCount = fingersUp.filter(Boolean).length;
    
    // 简单的手势判断
    if (upCount === 0) {
      return '握拳';
    } else if (upCount === 5) {
      return '张开手掌';
    } else if (isThumbUp && !isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp) {
      return '竖拇指';
    } else if (!isThumbUp && isIndexUp && isMiddleUp && !isRingUp && !isPinkyUp) {
      return 'V字手势';
    }
    
    return '';
  };

  // 处理视频帧
  const processFrame = useCallback(async () => {
    if (handsRef.current && videoRef.current && videoRef.current.readyState >= 2) {
      try {
        await handsRef.current.send({ image: videoRef.current });
      } catch (error) {
        console.error('处理视频帧失败:', error);
      }
    }
    
    if (isInitialized) {
      requestAnimationFrame(processFrame);
    }
  }, [isInitialized]);

  // 初始化系统
  const initializeSystem = useCallback(async () => {
    if (isInitialized) return; // 防止重复初始化
    
    setError(null);
    
    const cameraSuccess = await initializeCamera();
    if (!cameraSuccess) return;
    
    const mediaPipeSuccess = await initializeMediaPipe();
    if (!mediaPipeSuccess) return;
    
    setIsInitialized(true);
  }, [initializeCamera, initializeMediaPipe, isInitialized]);

  // 清理资源
  const cleanup = useCallback(() => {
    setIsInitialized(false);
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (handsRef.current) {
      handsRef.current.close();
      handsRef.current = null;
    }
  }, []);

  // 添加手势绑定
  const addBinding = () => {
    if (newGesture && newCommand) {
      const newBinding: GestureBinding = {
        id: Date.now().toString(),
        gesture: newGesture,
        command: newCommand
      };
      setBindings([...bindings, newBinding]);
      setNewGesture('');
      setNewCommand('');
    }
  };

  // 删除手势绑定
  const removeBinding = (id: string) => {
    setBindings(bindings.filter(b => b.id !== id));
  };

  // 组件挂载时初始化
  useEffect(() => {
    initializeSystem();
    return cleanup;
  }, []); // 移除依赖，只在组件挂载时执行一次

  // 单独处理视频帧循环
  useEffect(() => {
    if (isInitialized) {
      const frameLoop = () => {
        processFrame();
      };
      requestAnimationFrame(frameLoop);
    }
  }, [isInitialized, processFrame]);

  return (
    <div className="gesture-watch-interface">
      <div className="watch-container">

      {!showConfig && (
        <div className="main-view">
          {/* 状态栏 */}
          <div className="status-bar">
            <div className="status-item">
              <span className="status-label">摄像头:</span>
              <span className={`status-value ${isInitialized ? 'status-success' : 'status-error'}`}>
                {isInitialized ? '已连接' : '未连接'}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">当前手势:</span>
              <span className="status-value">
                {currentGesture || '无'}
              </span>
            </div>
          </div>

          {/* 错误信息 */}
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* 摄像头区域 */}
          <div className="camera-section">
            <div className="camera-container">
              <video
                ref={videoRef}
                className="gesture-video"
                autoPlay
                muted
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <canvas
                ref={canvasRef}
                className="gesture-canvas"
              />
            </div>
          </div>

          {/* 配置按钮 */}
          <button 
            className="config-button" 
            onClick={() => setShowConfig(true)}
          >
            ⚙️
          </button>

          {/* 关闭按钮 */}
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
      )}

      {/* --- 配置界面 --- */}
      {showConfig && (
        <div className="gesture-config">
          <div className="config-header">
            <button 
                className="config-back-button"
                onClick={() => setShowConfig(false)}
              >
                ← 返回
              </button>
            <h3>手势指令绑定</h3>
          </div>
          
          {/* 配置内容容器 */}
          <div className="config-content">
            {/* 现有绑定列表 */}
            <div className="bindings-list">
              {bindings.map((binding) => (
                <div key={binding.id} className="binding-item">
                  <div className="binding-info">
                    <span className="gesture-name">{binding.gesture}</span>
                    <span className="arrow">→</span>
                    <span className="command-name">{binding.command}</span>
                  </div>
                  <button 
                    className="remove-button"
                    onClick={() => removeBinding(binding.id)}
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>

            {/* 添加新绑定 */}
            <div className="add-binding">
              <h4>添加新绑定</h4>
              <div className="input-group">
                <select 
                  value={newGesture} 
                  onChange={(e) => setNewGesture(e.target.value)}
                  className="gesture-select"
                >
                  <option value="">选择手势</option>
                  <option value="握拳">握拳</option>
                  <option value="张开手掌">张开手掌</option>
                  <option value="竖拇指">竖拇指</option>
                  <option value="V字手势">V字手势</option>
                </select>
                
                <input
                  type="text"
                  value={newCommand}
                  onChange={(e) => setNewCommand(e.target.value)}
                  placeholder="输入指令（如：打开客厅灯）"
                  className="command-input"
                />
                
                <button 
                  onClick={addBinding}
                  disabled={!newGesture || !newCommand}
                  className="add-button"
                >
                  添加
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default SimpleGestureInterface;