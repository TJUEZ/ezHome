// 手势识别模块
// 使用 MediaPipe Hands 实现手势控制

// 全局变量
let gestureRecognition = null;
let gestureButton = null;
let gestureStatus = null;
let gestureCanvas = null;
let gestureCtx = null;

// 手势命令映射 - 借鉴语音功能的简洁设计
const GESTURE_COMMANDS = {
  thumbs_up: () => executeGestureCommand("thumbs_up"),
  thumbs_down: () => executeGestureCommand("thumbs_down"),
  open_palm: () => executeGestureCommand("open_palm"),
  peace: () => executeGestureCommand("peace"),
  fist: () => executeGestureCommand("fist"),
};

// 执行手势命令 - 直接调用main.js中的统一函数，借鉴语音功能的设计
function executeGestureCommand(gestureType) {
  console.log(`手势识别执行命令: ${gestureType}`);

  // 确保main.js已加载并且函数可用
  if (typeof window.executeGestureCommand === "function") {
    console.log(`调用全局executeGestureCommand函数: ${gestureType}`);
    window.executeGestureCommand(gestureType);
  } else {
    console.error("executeGestureCommand 函数未定义，尝试直接执行命令");
    
    // 备用方案：直接执行命令逻辑
    switch (gestureType) {
      case "thumbs_up":
        if (typeof window.toggleLED === "function" && !window.deviceState?.led) {
          window.toggleLED();
          console.log("备用方案: 执行开灯命令");
        }
        break;
      case "thumbs_down":
        if (typeof window.toggleLED === "function" && window.deviceState?.led) {
          window.toggleLED();
          console.log("备用方案: 执行关灯命令");
        }
        break;
      case "open_palm":
        if (typeof window.refreshData === "function") {
          window.refreshData();
          console.log("备用方案: 执行刷新命令");
        }
        break;
      default:
        console.log(`备用方案: 未知手势命令 ${gestureType}`);
    }
  }
}

class GestureRecognition {
  constructor() {
    this.isActive = false;
    this.hands = null;
    this.camera = null;
    this.video = null;
    this.canvas = null;
    this.ctx = null;
    this.lastGesture = null;
    this.gestureDebounceTime = 500; // 0.5秒防抖，提高响应速度
    this.lastGestureTime = 0;
    this.confidence = 0;
    this.gestureHistory = []; // 手势历史记录
    this.maxHistoryLength = 5; // 最大历史记录长度
    this.isInitialized = false;
    this.isStarting = false; // 防止重复启动
    this.currentStream = null; // 当前摄像头流
    this.retryCount = 0; // 重试计数
    this.maxRetries = 3; // 最大重试次数

    this.initElements();
  }

  initElements() {
    this.video = document.getElementById("gestureVideo");
    this.canvas = document.getElementById("gestureCanvas");
    if (this.canvas) {
      this.ctx = this.canvas.getContext("2d");
      // 设置canvas尺寸
      this.canvas.width = 640;
      this.canvas.height = 480;
    }
  }

  // 初始化 MediaPipe Hands
  async initMediaPipeHands() {
    try {
      if (this.isInitialized) {
        return true;
      }

      console.log("MediaPipe Hands 初始化中...");

      // 检查MediaPipe是否加载
      if (typeof Hands === "undefined") {
        console.error("MediaPipe Hands 库未加载，请检查script标签");
        throw new Error("MediaPipe Hands 库未加载");
      }

      // 确保视频元素存在
      if (!this.video) {
        this.video = document.getElementById("gestureVideo");
        if (!this.video) {
          throw new Error("视频元素未找到");
        }
      }

      // 初始化 MediaPipe Hands
      this.hands = new Hands({
        locateFile: (file) => {
          // 使用备用CDN，避免QUIC协议错误
          const cdnUrls = [
            `https://unpkg.com/@mediapipe/hands/${file}`,
            `https://cdn.skypack.dev/@mediapipe/hands/${file}`,
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
          ];
          
          console.log(`加载MediaPipe文件: ${file} 从 ${cdnUrls[0]}`);
          return cdnUrls[0];
        },
      });

      // 配置手势识别选项
      this.hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      // 设置结果处理回调
      this.hands.onResults(this.onResults.bind(this));

      // 等待MediaPipe完全初始化
      await new Promise((resolve) => setTimeout(resolve, 1000));

      this.isInitialized = true;
      console.log("MediaPipe Hands 初始化完成");
      return true;
    } catch (error) {
      console.error("MediaPipe Hands 初始化失败:", error);
      return false;
    }
  }

  // 获取摄像头权限和启动识别
  async startGestureRecognition() {
    try {
      if (this.isActive) {
        console.log("手势识别已在运行");
        return true;
      }

      if (this.isStarting) {
        console.log("手势识别正在启动中，请稍候...");
        return false;
      }

      this.isStarting = true;
      console.log("启动手势识别...");

      // 检查必要的DOM元素
      this.video = document.getElementById("gestureVideo");
      this.canvas = document.getElementById("gestureCanvas");
      
      if (!this.video || !this.canvas) {
        console.error("必要的DOM元素未找到", { gestureVideo: !!this.video, gestureCanvas: !!this.canvas });
        throw new Error("缺少必要的DOM元素: gestureVideo 或 gestureCanvas");
      }

      // 先停止之前的资源
      await this.cleanupResources();

      // 初始化MediaPipe（如果还未初始化）
      if (!this.isInitialized) {
        const initSuccess = await this.initMediaPipeHands();
        if (!initSuccess) {
          throw new Error("MediaPipe初始化失败");
        }
      }

      // 获取摄像头流
      const stream = await this.getCameraStream();
      this.currentStream = stream;

      // 初始化摄像头
      if (typeof Camera !== "undefined") {
        this.camera = new Camera(this.video, {
          onFrame: async () => {
            if (this.hands && this.isActive) {
              try {
                await this.hands.send({ image: this.video });
              } catch (frameError) {
                console.warn("处理视频帧失败:", frameError);
              }
            }
          },
          width: 640,
          height: 480,
        });
        this.camera.start();
      } else {
        // 备用方案：使用requestAnimationFrame
        this.startVideoProcessing();
      }

      this.isActive = true;
      this.retryCount = 0; // 重置重试计数

      updateGestureStatus("手势识别已启动", "success");
      updateGestureButton(true);

      console.log("手势识别启动成功");
      return true;
    } catch (error) {
      console.error("启动手势识别失败:", error);

      // 根据错误类型提供不同的提示
      let errorMessage = "启动失败";
      if (error.name === "NotAllowedError") {
        errorMessage = "摄像头权限被拒绝，请允许访问摄像头";
      } else if (error.name === "NotReadableError") {
        errorMessage = "摄像头被其他应用占用，请关闭其他使用摄像头的应用";
      } else if (error.name === "NotFoundError") {
        errorMessage = "未找到摄像头设备";
      } else {
        errorMessage = `启动失败: ${error.message}`;
      }

      updateGestureStatus(errorMessage, "error");

      // 清理资源
      await this.cleanupResources();

      return false;
    } finally {
      this.isStarting = false;
    }
  }

  // 获取摄像头流
  async getCameraStream() {
    try {
      if (this.currentStream) {
        console.log("使用现有摄像头流");
        return this.currentStream;
      }

      console.log("请求摄像头权限...");

      // 检查浏览器支持
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("浏览器不支持摄像头访问");
      }

      // 检查摄像头设备
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(
        (device) => device.kind === "videoinput"
      );

      if (videoDevices.length === 0) {
        throw new Error("未找到可用的摄像头设备");
      }

      const constraints = {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      };

      // 获取摄像头权限，添加重试机制
      let stream = null;
      for (let i = 0; i < this.maxRetries; i++) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (retryError) {
          console.warn(
            `摄像头访问重试 ${i + 1}/${this.maxRetries}:`,
            retryError.message
          );
          if (i === this.maxRetries - 1) {
            throw retryError;
          }
          // 等待一段时间后重试
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
      
      if (!this.video) {
        throw new Error("视频元素未找到");
      }
      
      this.video.srcObject = stream;

      // 等待视频加载
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("视频加载超时"));
        }, 5000);
        
        const onLoadedMetadata = () => {
          clearTimeout(timeout);
          this.video.removeEventListener('loadedmetadata', onLoadedMetadata);
          this.video.removeEventListener('error', onError);
          this.video.play().then(resolve).catch(reject);
        };
        
        const onError = () => {
          clearTimeout(timeout);
          this.video.removeEventListener('loadedmetadata', onLoadedMetadata);
          this.video.removeEventListener('error', onError);
          reject(new Error("视频加载失败"));
        };
        
        this.video.addEventListener('loadedmetadata', onLoadedMetadata);
        this.video.addEventListener('error', onError);
      });

      console.log("摄像头权限获取成功，视频尺寸:", this.video.videoWidth, "x", this.video.videoHeight);
      return stream;
    } catch (error) {
      console.error("获取摄像头权限失败:", error);
      throw error;
    }
  }

  // 清理所有资源
  async cleanupResources() {
    try {
      // 停止摄像头
      if (this.camera && this.camera.stop) {
        this.camera.stop();
        this.camera = null;
      }

      // 停止视频流
      if (this.currentStream) {
        const tracks = this.currentStream.getTracks();
        tracks.forEach((track) => {
          track.stop();
          console.log(`停止摄像头轨道: ${track.kind}`);
        });
        this.currentStream = null;
      }

      // 清理视频元素
      if (this.video && this.video.srcObject) {
        const tracks = this.video.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
        this.video.srcObject = null;
      }

      // 清理画布
      if (this.ctx) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }

      // 重置状态
      this.isActive = false;
      this.isStarting = false;
    } catch (error) {
      console.error("清理资源时出错:", error);
    }
  }

  // 停止手势识别
  async stopGestureRecognition() {
    console.log("停止手势识别...");

    await this.cleanupResources();

    updateGestureStatus("手势识别已停止", "info");
    updateGestureButton(false);

    console.log("手势识别已停止");
  }

  // 开始视频处理（备用方案）
  startVideoProcessing() {
    const processFrame = async () => {
      if (this.isActive && this.hands && this.video) {
        try {
          await this.hands.send({ image: this.video });
        } catch (error) {
          console.error("处理视频帧失败:", error);
          if (window.SmartControlManager) {
            window.SmartControlManager.handleRecognitionError("gesture", error);
          }
        }
      }
      if (this.isActive) {
        requestAnimationFrame(processFrame);
      }
    };
    processFrame();
  }

  // MediaPipe结果处理
  onResults(results) {
    try {
      // 确保Canvas和Context存在
      if (!this.canvas) {
        this.canvas = document.getElementById("gestureCanvas");
      }
      if (!this.canvas) {
        console.warn("Canvas元素未找到");
        return;
      }
      
      const ctx = this.canvas.getContext("2d");
      if (!ctx) {
        console.warn("无法获取Canvas 2D上下文");
        return;
      }

      // 设置Canvas尺寸
      if (results.image) {
        this.canvas.width = results.image.width || 640;
        this.canvas.height = results.image.height || 480;
      }

      // 清除画布并绘制视频帧
      ctx.save();
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      if (results.image) {
        ctx.drawImage(results.image, 0, 0, this.canvas.width, this.canvas.height);
      }

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        console.log("检测到手部，关键点数量:", results.multiHandLandmarks[0].length);
        
        for (const landmarks of results.multiHandLandmarks) {
          // 绘制手部关键点
          if (typeof drawConnectors !== "undefined" && typeof HAND_CONNECTIONS !== "undefined") {
            drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
              color: "#00FF00",
              lineWidth: 5
            });
          }
          if (typeof drawLandmarks !== "undefined") {
            drawLandmarks(ctx, landmarks, {
              color: "#FF0000",
              lineWidth: 2
            });
          }

          // 识别手势
          const gesture = this.recognizeGesture(landmarks);
          if (gesture && gesture.confidence > 0.7) {
            console.log("识别到手势:", gesture.name, "置信度:", gesture.confidence);
            this.processGestureResult(gesture.name, gesture.confidence);
          }
        }
      } else {
        // 未检测到手部时显示提示
        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.textAlign = "center";
        ctx.strokeStyle = "black";
        ctx.lineWidth = 2;
        const text = "请将手放在摄像头前";
        const x = this.canvas.width / 2;
        const y = this.canvas.height / 2;
        ctx.strokeText(text, x, y);
        ctx.fillText(text, x, y);
      }

      ctx.restore();
    } catch (error) {
      console.error("处理MediaPipe结果时出错:", error);
      if (window.SmartControlManager) {
        window.SmartControlManager.handleRecognitionError("gesture", error);
      }
    }
  }

  // 绘制手部关键点
  drawLandmarks(landmarks) {
    if (!this.ctx) return;

    // 绘制关键点
    this.ctx.fillStyle = "#FF0000";
    for (const landmark of landmarks) {
      const x = landmark.x * this.canvas.width;
      const y = landmark.y * this.canvas.height;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 3, 0, 2 * Math.PI);
      this.ctx.fill();
    }

    // 绘制连接线
    this.ctx.strokeStyle = "#00FF00";
    this.ctx.lineWidth = 2;
    this.drawConnections(landmarks);
  }

  // 绘制手部连接线
  drawConnections(landmarks) {
    const connections = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4], // 拇指
      [0, 5],
      [5, 6],
      [6, 7],
      [7, 8], // 食指
      [5, 9],
      [9, 10],
      [10, 11],
      [11, 12], // 中指
      [9, 13],
      [13, 14],
      [14, 15],
      [15, 16], // 无名指
      [13, 17],
      [17, 18],
      [18, 19],
      [19, 20], // 小指
      [0, 17], // 手腕到小指根部
    ];

    for (const [start, end] of connections) {
      if (landmarks[start] && landmarks[end]) {
        const startX = landmarks[start].x * this.canvas.width;
        const startY = landmarks[start].y * this.canvas.height;
        const endX = landmarks[end].x * this.canvas.width;
        const endY = landmarks[end].y * this.canvas.height;

        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.lineTo(endX, endY);
        this.ctx.stroke();
      }
    }
  }

  // 手势识别算法 - 根据手部关键点识别手势 - 优化版本
  recognizeGesture(landmarks) {
    try {
      // 首先尝试使用训练数据进行识别
      const trainedResult = this.recognizeWithTrainingData(landmarks);
      if (trainedResult) {
        return trainedResult;
      }

      // 如果没有训练数据，使用默认规则识别
      return this.recognizeWithRules(landmarks);
    } catch (error) {
      console.error("手势识别错误:", error);
      return null;
    }
  }

  // 使用训练数据进行识别
  recognizeWithTrainingData(landmarks) {
    try {
      const trainingData = JSON.parse(localStorage.getItem('gestureTrainingData') || '{}');
      
      if (Object.keys(trainingData).length === 0) {
        return null; // 没有训练数据
      }

      let bestMatch = null;
      let bestScore = 0;
      const threshold = 0.7; // 相似度阈值

      // 遍历所有训练的手势类型
      for (const [gestureType, samples] of Object.entries(trainingData)) {
        let totalScore = 0;
        let validSamples = 0;

        // 与该手势的所有样本进行比较
        for (const sample of samples) {
          const similarity = this.calculateSimilarity(landmarks, sample.landmarks);
          if (similarity > threshold) {
            totalScore += similarity;
            validSamples++;
          }
        }

        // 计算平均相似度
        if (validSamples > 0) {
          const avgScore = totalScore / validSamples;
          if (avgScore > bestScore) {
            bestScore = avgScore;
            bestMatch = {
              name: gestureType,
              confidence: avgScore,
              source: 'trained'
            };
          }
        }
      }

      return bestMatch;
    } catch (error) {
      console.error('训练数据识别失败:', error);
      return null;
    }
  }

  // 计算两个手势的相似度
  calculateSimilarity(landmarks1, landmarks2) {
    if (!landmarks1 || !landmarks2 || landmarks1.length !== landmarks2.length) {
      return 0;
    }

    let totalDistance = 0;
    const numPoints = landmarks1.length;

    // 计算所有关键点的欧几里得距离
    for (let i = 0; i < numPoints; i++) {
      const p1 = landmarks1[i];
      const p2 = landmarks2[i];
      
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const dz = (p1.z || 0) - (p2.z || 0);
      
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      totalDistance += distance;
    }

    // 计算平均距离并转换为相似度（0-1）
    const avgDistance = totalDistance / numPoints;
    const similarity = Math.max(0, 1 - avgDistance * 2); // 调整缩放因子
    
    return similarity;
  }

  // 使用规则进行识别（原有逻辑）
  recognizeWithRules(landmarks) {
    // 提高各手势的置信度阈值，避免误识别
    const thumbsUpConfidence = this.isThumbsUp(landmarks);
    const thumbsDownConfidence = this.isThumbsDown(landmarks);
    const peaceConfidence = this.isPeace(landmarks);
    const fistConfidence = this.isFist(landmarks);
    const openPalmConfidence = this.isOpenPalm(landmarks);

    console.log('手势置信度:', {
      thumbsUp: thumbsUpConfidence.toFixed(2),
      thumbsDown: thumbsDownConfidence.toFixed(2),
      peace: peaceConfidence.toFixed(2),
      fist: fistConfidence.toFixed(2),
      openPalm: openPalmConfidence.toFixed(2)
    });

    // 设置更严格的阈值，优先识别明确的手势
    if (thumbsUpConfidence > 0.75) {
      return { name: "thumbs_up", confidence: thumbsUpConfidence, source: 'rules' };
    }
    if (thumbsDownConfidence > 0.75) {
      return { name: "thumbs_down", confidence: thumbsDownConfidence, source: 'rules' };
    }
    if (peaceConfidence > 0.7) {
      return { name: "peace", confidence: peaceConfidence, source: 'rules' };
    }
    if (fistConfidence > 0.7) {
      return { name: "fist", confidence: fistConfidence, source: 'rules' };
    }
    // 只有在其他手势置信度都很低时才识别为张开手掌
    if (openPalmConfidence > 0.8 && thumbsUpConfidence < 0.3 && thumbsDownConfidence < 0.3 && peaceConfidence < 0.3 && fistConfidence < 0.3) {
      return { name: "open_palm", confidence: openPalmConfidence, source: 'rules' };
    }

    // 没有明确识别到任何手势
    return null;
  }

  // 更新模型（重新加载训练数据）
  updateModel() {
    try {
      const trainingData = JSON.parse(localStorage.getItem('gestureTrainingData') || '{}');
      const stats = {};
      
      for (const [gesture, samples] of Object.entries(trainingData)) {
        stats[gesture] = samples.length;
      }
      
      console.log('手势识别模型已更新，训练数据统计:', stats);
      
      // 更新手势状态显示
      updateGestureStatus('模型已更新，包含训练数据: ' + Object.keys(stats).join(', '));
      
      return true;
    } catch (error) {
      console.error('更新模型失败:', error);
      return false;
    }
  }

  // 检测拇指向上手势 - 优化版本
  isThumbsUp(landmarks) {
    try {
      const thumb_tip = landmarks[4];   // 拇指尖
      const thumb_ip = landmarks[3];    // 拇指指间关节
      const thumb_mcp = landmarks[2];   // 拇指掌指关节
      const thumb_cmc = landmarks[1];   // 拇指腕掌关节
      const wrist = landmarks[0];       // 手腕
      
      const index_tip = landmarks[8];   // 食指尖
      const index_pip = landmarks[6];   // 食指近指间关节
      const index_mcp = landmarks[5];   // 食指掌指关节
      
      const middle_tip = landmarks[12]; // 中指尖
      const middle_mcp = landmarks[9];  // 中指掌指关节
      
      const ring_tip = landmarks[16];   // 无名指尖
      const ring_mcp = landmarks[13];   // 无名指掌指关节
      
      const pinky_tip = landmarks[20];  // 小指尖
      const pinky_mcp = landmarks[17];  // 小指掌指关节

      let confidence = 0;
      
      // 1. 拇指必须明显向上伸直
      const thumbVertical = thumb_tip.y < thumb_ip.y && thumb_ip.y < thumb_mcp.y && thumb_mcp.y < thumb_cmc.y;
      if (thumbVertical) {
        confidence += 0.3;
      }
      
      // 2. 拇指尖应该在手腕上方相当距离
      const thumbHeight = wrist.y - thumb_tip.y;
      if (thumbHeight > 0.1) {
        confidence += 0.2;
      }
      
      // 3. 其他四指必须弯曲（指尖在掌指关节下方）
      const indexBent = index_tip.y > index_mcp.y;
      const middleBent = middle_tip.y > middle_mcp.y;
      const ringBent = ring_tip.y > ring_mcp.y;
      const pinkyBent = pinky_tip.y > pinky_mcp.y;
      
      const fingersBentCount = [indexBent, middleBent, ringBent, pinkyBent].filter(Boolean).length;
      confidence += (fingersBentCount / 4) * 0.3;
      
      // 4. 拇指应该相对独立，不与其他手指重叠
      const thumbSeparated = Math.abs(thumb_tip.x - index_tip.x) > 0.05;
      if (thumbSeparated) {
        confidence += 0.2;
      }
      
      console.log(`拇指向上检测: 垂直=${thumbVertical}, 高度=${thumbHeight.toFixed(3)}, 弯曲=${fingersBentCount}/4, 分离=${thumbSeparated}, 置信度=${confidence.toFixed(2)}`);
      
      return Math.min(confidence, 1.0);
    } catch (error) {
      console.error('拇指向上检测错误:', error);
      return 0.0;
    }
  }

  // 检测拇指向下手势
  isThumbsDown(landmarks) {
    const thumb_tip = landmarks[4];
    const thumb_ip = landmarks[3];
    const thumb_mcp = landmarks[2];
    const index_tip = landmarks[8];
    const index_pip = landmarks[6];
    const middle_tip = landmarks[12];
    const middle_pip = landmarks[10];
    const ring_tip = landmarks[16];
    const ring_pip = landmarks[14];
    const pinky_tip = landmarks[20];
    const pinky_pip = landmarks[18];

    let confidence = 0;

    // 拇指向下伸展
    if (thumb_tip.y > thumb_ip.y && thumb_ip.y > thumb_mcp.y) {
      confidence += 0.4;
    }

    // 其他手指弯曲
    let bentFingers = 0;
    if (index_tip.y > index_pip.y) bentFingers++;
    if (middle_tip.y > middle_pip.y) bentFingers++;
    if (ring_tip.y > ring_pip.y) bentFingers++;
    if (pinky_tip.y > pinky_pip.y) bentFingers++;

    confidence += (bentFingers / 4) * 0.6;

    return confidence;
  }

  // 检测张开手掌手势 - 优化版本
  isOpenPalm(landmarks) {
    try {
      const fingerTips = [8, 12, 16, 20]; // 食指、中指、无名指、小指尖
      const fingerPips = [6, 10, 14, 18]; // 对应的PIP关节
      const fingerMcps = [5, 9, 13, 17];  // 对应的MCP关节
      
      let extendedFingers = 0;
      let confidence = 0;
      
      // 检查每个手指是否完全伸展
      for (let i = 0; i < fingerTips.length; i++) {
        const tip = landmarks[fingerTips[i]];
        const pip = landmarks[fingerPips[i]];
        const mcp = landmarks[fingerMcps[i]];
        
        // 手指必须完全伸直：指尖在PIP上方，PIP在MCP上方
        const fullyExtended = tip.y < pip.y && pip.y < mcp.y;
        if (fullyExtended) {
          extendedFingers++;
        }
      }
      
      // 检查拇指是否伸展（拇指的检测稍有不同）
      const thumbTip = landmarks[4];
      const thumbIp = landmarks[3];
      const thumbMcp = landmarks[2];
      
      // 拇指伸展：拇指尖远离手掌中心
      const thumbExtended = Math.abs(thumbTip.x - thumbMcp.x) > 0.05;
      if (thumbExtended) {
        extendedFingers++;
      }
      
      // 计算置信度：需要所有5个手指都伸展
      if (extendedFingers >= 5) {
        confidence = 0.9;
        
        // 额外检查：手指应该分开，不能聚拢
        const fingerSpread = this.calculateFingerSpread(landmarks);
        if (fingerSpread > 0.1) {
          confidence += 0.1;
        }
      } else if (extendedFingers >= 4) {
        confidence = 0.6; // 降低部分伸展的置信度
      }
      
      console.log(`张开手掌检测: 伸展手指=${extendedFingers}/5, 置信度=${confidence.toFixed(2)}`);
      
      return Math.min(confidence, 1.0);
    } catch (error) {
      console.error('张开手掌检测错误:', error);
      return 0.0;
    }
  }
  
  // 计算手指分开程度
  calculateFingerSpread(landmarks) {
    try {
      const fingerTips = [landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
      let totalDistance = 0;
      
      for (let i = 0; i < fingerTips.length - 1; i++) {
        const distance = Math.abs(fingerTips[i].x - fingerTips[i + 1].x);
        totalDistance += distance;
      }
      
      return totalDistance / (fingerTips.length - 1);
    } catch (error) {
      return 0;
    }
  }

  // 检测胜利手势（V字手势）
  isPeace(landmarks) {
    const index_tip = landmarks[8];
    const index_pip = landmarks[6];
    const middle_tip = landmarks[12];
    const middle_pip = landmarks[10];
    const ring_tip = landmarks[16];
    const ring_pip = landmarks[14];
    const pinky_tip = landmarks[20];
    const pinky_pip = landmarks[18];
    const thumb_tip = landmarks[4];
    const thumb_pip = landmarks[3];

    let confidence = 0;

    // 食指和中指伸展
    if (index_tip.y < index_pip.y && middle_tip.y < middle_pip.y) {
      confidence += 0.5;
    }

    // 无名指和小指弯曲
    if (ring_tip.y > ring_pip.y && pinky_tip.y > pinky_pip.y) {
      confidence += 0.3;
    }

    // 拇指弯曲
    if (thumb_tip.y > thumb_pip.y) {
      confidence += 0.2;
    }

    return confidence;
  }

  // 检测握拳手势
  isFist(landmarks) {
    const fingertips = [4, 8, 12, 16, 20]; // 五个指尖
    const fingerPips = [3, 6, 10, 14, 18]; // 对应的PIP关节点

    let bentFingers = 0;

    for (let i = 0; i < fingertips.length; i++) {
      // 检查手指是否弯曲
      if (landmarks[fingertips[i]].y > landmarks[fingerPips[i]].y) {
        bentFingers++;
      }
    }

    // 所有手指都弯曲才是握拳
    return bentFingers === 5 ? 0.9 : 0;
  }

  // 处理手势识别结果 - 优化版本，借鉴语音功能的简洁处理
  processGestureResult(gesture, confidence) {
    const now = Date.now();

    // 添加到历史记录
    this.gestureHistory.push({ gesture, confidence, timestamp: now });

    // 保持历史记录长度
    if (this.gestureHistory.length > this.maxHistoryLength) {
      this.gestureHistory.shift();
    }

    // 简化稳定性检查：只需要单次高置信度识别即可执行
    if (confidence < 0.75) {
      return; // 置信度不够，不执行
    }

    // 防抖处理 - 借鉴语音功能的防抖机制
    if (now - this.lastGestureTime < this.gestureDebounceTime) {
      return;
    }

    // 检查是否与上次手势相同（避免重复执行）
    if (this.lastGesture === gesture && now - this.lastGestureTime < 2000) {
      return;
    }

    this.lastGesture = gesture;
    this.confidence = confidence;
    this.lastGestureTime = now;

    console.log(`执行手势命令: ${gesture}, 置信度: ${confidence.toFixed(2)}`);

    // 更新活动时间
    if (window.SmartControlManager) {
      window.SmartControlManager.updateActivity("gesture");
    }

    // 简化状态显示 - 借鉴语音功能的简洁反馈
    const gestureNames = {
      thumbs_up: "👍 竖起大拇指",
      thumbs_down: "👎 向下大拇指",
      open_palm: "✋ 张开手掌",
      peace: "✌️ 胜利手势",
      fist: "✊ 握拳",
    };

    const gestureName = gestureNames[gesture] || gesture;
    
    // 只在canvas上显示手势提示，不更新状态文本（减少频繁更新）
    this.drawGestureIndicator(gesture, confidence);

    // 执行对应的命令
    if (GESTURE_COMMANDS[gesture]) {
      console.log(`找到手势命令映射，执行: ${gesture}`);
      GESTURE_COMMANDS[gesture]();
    } else {
      console.log(`未找到手势命令映射: ${gesture}`);
    }
  }

  // 绘制手势指示
  drawGestureIndicator(gesture, confidence) {
    if (!this.ctx) return;

    // 绘制手势名称和置信度
    this.ctx.fillStyle = "#FFFFFF";
    this.ctx.fillRect(10, 10, 200, 60);

    this.ctx.fillStyle = "#000000";
    this.ctx.font = "16px Arial";
    const gestureNames = {
      thumbs_up: "👍 竖起大拇指",
      thumbs_down: "👎 向下大拇指",
      open_palm: "✋ 张开手掌",
      peace: "✌️ 胜利手势",
      fist: "✊ 握拳",
    };
    const gestureName = gestureNames[gesture] || gesture;
    this.ctx.fillText(`手势: ${gestureName}`, 20, 30);
    this.ctx.fillText(`置信度: ${(confidence * 100).toFixed(0)}%`, 20, 50);
  }

  // 获取当前手势
  getCurrentGesture() {
    return {
      gesture: this.lastGesture,
      confidence: this.confidence,
      timestamp: this.lastGestureTime,
    };
  }

  // 设置手势配置
  setGestureConfig(config) {
    if (config.debounceTime) {
      this.gestureDebounceTime = config.debounceTime;
    }
  }

  // 检查是否支持手势识别
  static isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
}

// 在canvas上绘制手势指示器
function drawGestureIndicator(gesture, confidence) {
  if (!gestureCtx || !gestureCanvas) return;

  const gestureEmojis = {
    thumbs_up: "👍",
    thumbs_down: "👎",
    open_palm: "✋",
    peace: "✌️",
    fist: "✊",
  };

  const emoji = gestureEmojis[gesture] || "❓";

  // 设置文字样式
  gestureCtx.font = "48px Arial";
  gestureCtx.fillStyle = "#00ff00";
  gestureCtx.strokeStyle = "#000000";
  gestureCtx.lineWidth = 2;

  // 绘制手势emoji
  const x = gestureCanvas.width - 80;
  const y = 60;

  gestureCtx.strokeText(emoji, x, y);
  gestureCtx.fillText(emoji, x, y);

  // 绘制置信度
  gestureCtx.font = "16px Arial";
  gestureCtx.fillStyle = "#ffffff";
  gestureCtx.fillText(`${(confidence * 100).toFixed(0)}%`, x, y + 25);

  // 2秒后清除指示器
  setTimeout(() => {
    if (gestureCtx && gestureCanvas) {
      gestureCtx.clearRect(x - 10, y - 50, 100, 80);
    }
  }, 2000);
}

// 更新手势识别按钮状态
function updateGestureButton(active) {
  if (!gestureButton) return;

  const icon = gestureButton.querySelector("i");
  const text = gestureButton.querySelector("span");

  if (active) {
    gestureButton.classList.add("active");
    if (icon) icon.className = "fas fa-video";
    if (text) text.textContent = "正在识别...";
  } else {
    gestureButton.classList.remove("active");
    if (icon) icon.className = "fas fa-video-slash";
    if (text) text.textContent = "开始手势识别";
  }
}

// 更新手势识别状态显示
function updateGestureStatus(message, type = "info") {
  if (!gestureStatus) return;

  gestureStatus.textContent = message;
  gestureStatus.className = `status-text ${type}`;

  // 根据类型设置不同的样式
  switch (type) {
    case "success":
      gestureStatus.style.color = "#27ae60";
      break;
    case "error":
      gestureStatus.style.color = "#e74c3c";
      break;
    case "warning":
      gestureStatus.style.color = "#f39c12";
      break;
    case "listening":
      gestureStatus.style.color = "#3498db";
      break;
    case "processing":
      gestureStatus.style.color = "#9b59b6";
      break;
    default:
      gestureStatus.style.color = "#7f8c8d";
  }
}

// 手势命令快捷方式
function gestureCommand(command) {
  if (typeof executeGestureCommand === "function") {
    executeGestureCommand(command);
  } else {
    console.error("executeGestureCommand 函数未定义");
  }
}

// 获取当前手势信息
function getCurrentGesture() {
  if (!gestureRecognition) {
    return null;
  }
  return gestureRecognition.getCurrentGesture();
}

// 设置手势识别参数
function setGestureConfig(config) {
  if (!gestureRecognition) {
    console.error("手势识别未初始化");
    return;
  }
  gestureRecognition.setGestureConfig(config);

  console.log("手势识别配置已更新:", config);
}

// 检查是否支持手势识别
function isGestureSupported() {
  return GestureRecognition.isSupported();
}

// 添加键盘快捷键支持
document.addEventListener("keydown", function (event) {
  // 按Ctrl+G切换手势识别
  if (event.code === "KeyG" && event.ctrlKey) {
    event.preventDefault();
    toggleGestureRecognition();
  }
});

// 页面卸载时清理资源
window.addEventListener("beforeunload", function () {
  if (gestureRecognition && gestureRecognition.isActive) {
    gestureRecognition.stopGestureRecognition();
  }
});

// 初始化手势识别
function initGestureRecognition() {
  console.log("初始化手势识别模块");

  try {
    // 获取DOM元素
    gestureButton = document.getElementById("gestureButton");
    gestureStatus = document.getElementById("gestureStatus");
    gestureCanvas = document.getElementById("gestureCanvas");
    
    if (!gestureCanvas) {
      console.error("未找到gestureCanvas元素");
      return false;
    }
    
    gestureCtx = gestureCanvas.getContext("2d");
    if (!gestureCtx) {
      console.error("无法获取Canvas 2D上下文");
      return false;
    }

    // 检查浏览器支持
    if (!GestureRecognition.isSupported()) {
      console.error("浏览器不支持摄像头访问");
      updateGestureStatus("浏览器不支持摄像头", "error");
      return false;
    }

    // 检查MediaPipe库是否加载
    if (typeof Hands === "undefined") {
      console.error("MediaPipe Hands库未加载");
      updateGestureStatus("MediaPipe库未加载", "error");
      return false;
    }

    // 创建手势识别实例
    gestureRecognition = new GestureRecognition();

    // 获取按钮元素并绑定事件
    if (gestureButton) {
      gestureButton.addEventListener("click", toggleGestureRecognition);
    }

    updateGestureStatus("手势识别已初始化", "ready");

    console.log("手势识别模块初始化完成");
    return true;
  } catch (error) {
    console.error("手势识别初始化失败:", error);
    updateGestureStatus("初始化失败: " + error.message, "error");
    return false;
  }
}

// 切换手势识别状态
function toggleGestureRecognition() {
  if (!gestureRecognition) {
    console.error("手势识别未初始化");
    return;
  }

  if (gestureRecognition.isActive) {
    gestureRecognition.stopGestureRecognition();
  } else {
    gestureRecognition.startGestureRecognition();
  }
}

// 开始手势识别（供外部调用）
function startGestureRecognition() {
  console.log("启动手势识别");
  
  try {
    if (!gestureRecognition) {
      console.error("手势识别未初始化，尝试重新初始化");
      if (!initGestureRecognition()) {
        return false;
      }
    }
    
    if (gestureRecognition.isActive) {
      console.log("手势识别已在运行");
      return true;
    }
    
    // 检查必要的DOM元素
    if (!gestureCanvas || !gestureCtx) {
      console.error("Canvas元素未准备好");
      updateGestureStatus("Canvas未准备好", "error");
      return false;
    }
    
    const result = gestureRecognition.startGestureRecognition();
    if (result) {
      updateGestureStatus("正在启动手势识别...", "starting");
    }
    return result;
  } catch (error) {
    console.error("启动手势识别失败:", error);
    updateGestureStatus("启动失败: " + error.message, "error");
    return false;
  }
}

// 停止手势识别（供外部调用）
function stopGestureRecognition() {
  if (!gestureRecognition) {
    console.error("手势识别未初始化");
    return;
  }
  gestureRecognition.stopGestureRecognition();
}

// 导出函数供其他模块使用
window.GestureRecognition = {
  init: initGestureRecognition,
  toggle: toggleGestureRecognition,
  start: startGestureRecognition,
  stop: stopGestureRecognition,
  command: gestureCommand,
  getCurrentGesture: getCurrentGesture,
  setConfig: setGestureConfig,
};

console.log("手势识别模块加载完成");
