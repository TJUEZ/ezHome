// 手势识别模块
// 使用 MediaPipe Hands 实现手势控制

// 全局变量
let gestureRecognition = null;
let gestureButton = null;
let gestureStatus = null;
let gestureCanvas = null;
let gestureCtx = null;

// 手势命令映射
const GESTURE_COMMANDS = {
  thumbs_up: () => executeGestureCommand("开灯"),
  thumbs_down: () => executeGestureCommand("关灯"),
  open_palm: () => executeGestureCommand("刷新"),
  peace: () => executeGestureCommand("状态"),
  fist: () => executeGestureCommand("停止"),
};

// 执行手势命令
function executeGestureCommand(command) {
  console.log(`执行手势命令: ${command}`);

  // 调用智能控制管理器的命令执行函数
  if (
    typeof window.smartControlManager !== "undefined" &&
    window.smartControlManager.executeVoiceCommand
  ) {
    window.smartControlManager.executeVoiceCommand(command);
  } else {
    // 备用方案：直接执行设备控制
    switch (command) {
      case "开灯":
        if (typeof toggleLED === "function") toggleLED(true);
        break;
      case "关灯":
        if (typeof toggleLED === "function") toggleLED(false);
        break;
      case "刷新":
        if (typeof fetchDeviceData === "function") fetchDeviceData();
        break;
      case "状态":
        console.log("显示设备状态");
        break;
      case "停止":
        if (gestureRecognition) gestureRecognition.stopGestureRecognition();
        break;
      default:
        console.log(`未知命令: ${command}`);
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
        throw new Error("MediaPipe Hands 库未加载");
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
          
          // 优先使用unpkg CDN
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

      // 先停止之前的资源
      await this.cleanupResources();

      // 初始化MediaPipe（如果还未初始化）
      if (!this.isInitialized) {
        const initSuccess = await this.initMediaPipeHands();
        if (!initSuccess) {
          throw new Error("MediaPipe初始化失败");
        }
      }

      // 检查摄像头是否被其他应用占用
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(
        (device) => device.kind === "videoinput"
      );

      if (videoDevices.length === 0) {
        throw new Error("未找到可用的摄像头设备");
      }

      // 获取摄像头权限，添加重试机制
      let stream = null;
      for (let i = 0; i < this.maxRetries; i++) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 640 },
              height: { ideal: 480 },
              facingMode: "user",
            },
          });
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

      this.currentStream = stream;

      if (this.video) {
        this.video.srcObject = stream;

        // 等待视频加载
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error("视频加载超时"));
          }, 5000);

          this.video.onloadedmetadata = () => {
            clearTimeout(timeout);
            resolve();
          };
        });

        await this.video.play();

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
      if (!this.canvas || !this.ctx) return;

      // 清除画布
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      // 绘制视频帧
      this.ctx.drawImage(
        results.image,
        0,
        0,
        this.canvas.width,
        this.canvas.height
      );

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
          // 绘制手部关键点
          this.drawLandmarks(landmarks);

          // 识别手势
          const gesture = this.recognizeGesture(landmarks);
          if (gesture) {
            this.processGestureResult(gesture.name, gesture.confidence);
          }
        }
      }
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

  // 手势识别算法
  recognizeGesture(landmarks) {
    try {
      // 按优先级检测手势，返回置信度最高的
      const gestures = [];

      // 拇指向上手势检测
      const thumbsUpConfidence = this.isThumbsUp(landmarks);
      if (thumbsUpConfidence > 0.7) {
        gestures.push({ name: "thumbs_up", confidence: thumbsUpConfidence });
      }

      // 拇指向下手势检测
      const thumbsDownConfidence = this.isThumbsDown(landmarks);
      if (thumbsDownConfidence > 0.7) {
        gestures.push({
          name: "thumbs_down",
          confidence: thumbsDownConfidence,
        });
      }

      // 胜利手势检测
      const peaceConfidence = this.isPeace(landmarks);
      if (peaceConfidence > 0.7) {
        gestures.push({ name: "peace", confidence: peaceConfidence });
      }

      // 握拳手势检测
      const fistConfidence = this.isFist(landmarks);
      if (fistConfidence > 0.7) {
        gestures.push({ name: "fist", confidence: fistConfidence });
      }

      // 张开手掌检测（优先级最低）
      const openPalmConfidence = this.isOpenPalm(landmarks);
      if (openPalmConfidence > 0.6) {
        gestures.push({ name: "open_palm", confidence: openPalmConfidence });
      }

      // 返回置信度最高的手势
      if (gestures.length > 0) {
        return gestures.reduce((prev, current) =>
          prev.confidence > current.confidence ? prev : current
        );
      }

      return null;
    } catch (error) {
      console.error("手势识别错误:", error);
      return null;
    }
  }

  // 检测拇指向上手势
  isThumbsUp(landmarks) {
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

    // 拇指向上伸展
    if (thumb_tip.y < thumb_ip.y && thumb_ip.y < thumb_mcp.y) {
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

  // 检测张开手掌
  isOpenPalm(landmarks) {
    const fingertips = [4, 8, 12, 16, 20]; // 五个指尖
    const fingerPips = [3, 6, 10, 14, 18]; // 对应的PIP关节点

    let extendedFingers = 0;
    let confidence = 0;

    for (let i = 0; i < fingertips.length; i++) {
      // 检查手指是否伸展
      if (landmarks[fingertips[i]].y < landmarks[fingerPips[i]].y) {
        extendedFingers++;
      }
    }

    // 计算置信度
    confidence = extendedFingers / 5;

    // 至少4个手指伸展才认为是张开手掌
    return extendedFingers >= 4 ? confidence : 0;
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

  // 处理手势识别结果
  processGestureResult(gesture, confidence) {
    const now = Date.now();

    // 添加到历史记录
    this.gestureHistory.push({ gesture, confidence, timestamp: now });
    if (this.gestureHistory.length > this.maxHistoryLength) {
      this.gestureHistory.shift();
    }

    // 检查手势稳定性（连续识别到相同手势）
    const recentGestures = this.gestureHistory.filter(
      (g) => now - g.timestamp < 300 && g.gesture === gesture
    );

    // 如果手势不够稳定，不执行命令
    if (recentGestures.length < 2) {
      return;
    }

    // 防抖处理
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

    // 更新状态显示
    const gestureNames = {
      thumbs_up: "👍 竖起大拇指",
      thumbs_down: "👎 向下大拇指",
      open_palm: "✋ 张开手掌",
      peace: "✌️ 胜利手势",
      fist: "✊ 握拳",
    };

    const gestureName = gestureNames[gesture] || gesture;
    updateGestureStatus(
      `执行: ${gestureName} (${(confidence * 100).toFixed(0)}%)`,
      "success"
    );

    // 执行对应的命令
    if (GESTURE_COMMANDS[gesture]) {
      GESTURE_COMMANDS[gesture]();

      // 在canvas上绘制手势提示
      this.drawGestureIndicator(gesture, confidence);

      // 显示执行反馈
      setTimeout(() => {
        updateGestureStatus("手势识别运行中...", "active");
      }, 1500);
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

  // 获取DOM元素
  gestureButton = document.getElementById("gestureButton");
  gestureStatus = document.getElementById("gestureStatus");
  gestureCanvas = document.getElementById("gestureCanvas");
  if (gestureCanvas) {
    gestureCtx = gestureCanvas.getContext("2d");
  }

  // 检查浏览器支持
  if (!GestureRecognition.isSupported()) {
    console.error("浏览器不支持摄像头访问");
    updateGestureStatus("浏览器不支持摄像头", "error");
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
  if (!gestureRecognition) {
    console.error("手势识别未初始化");
    return false;
  }
  return gestureRecognition.startGestureRecognition();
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
