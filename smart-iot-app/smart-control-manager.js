// 智能控制管理器
// 统一管理语音、手势、动作识别，防止冲突并实现优先级控制

class SmartControlManager {
  constructor() {
    this.initialized = false;
    this.active = {
      voice: false,
      gesture: false,
      motion: false,
    };

    // 优先级设置：语音 > 手势 > 动作
    this.priority = ["voice", "gesture", "motion"];

    // 识别实例
    this.recognizers = {
      voice: null,
      gesture: null,
      motion: null,
    };

    // 状态回调
    this.statusCallbacks = {};

    // 自动重启配置
    this.autoRestart = {
      voice: true,
      gesture: true,
      motion: true,
    };

    // 防抖配置
    this.debounceTimers = {};
    this.debounceDelay = 1000; // 1秒防抖

    // 错误恢复机制
    this.errorCounts = {
      voice: 0,
      gesture: 0,
      motion: 0,
    };

    this.maxErrors = {
      voice: 5,
      gesture: 3,
      motion: 3,
    };

    this.restartDelays = {
      voice: 2000,
      gesture: 3000,
      motion: 2000,
    };

    this.healthCheckInterval = null;
    this.lastActivity = {
      voice: Date.now(),
      gesture: Date.now(),
      motion: Date.now(),
    };

    this.stabilityMonitor = {
      enabled: true,
      checkInterval: 30000, // 30秒检查一次
      inactivityThreshold: 120000, // 2分钟无活动则重启
    };

    console.log("智能控制管理器初始化");
  }

  // 初始化所有识别功能
  async init() {
    if (this.initialized) {
      console.log("SmartControlManager 已经初始化");
      this.updateSmartControlStatus("智能控制系统已就绪", "✅");
      return;
    }

    console.log("开始初始化 SmartControlManager...");
    this.updateSmartControlStatus("正在初始化智能控制系统...", "🔄");

    try {
      // 并行初始化所有识别功能
      this.updateSmartControlStatus("正在初始化语音识别...", "🎤");
      const voiceInit = this.initVoiceRecognition();

      this.updateSmartControlStatus("正在初始化手势识别...", "👋");
      const gestureInit = this.initGestureRecognition();

      this.updateSmartControlStatus("正在初始化动作识别...", "📱");
      const motionInit = this.initMotionRecognition();

      const initPromises = [voiceInit, gestureInit, motionInit];

      // 等待所有初始化完成
      await Promise.allSettled(initPromises);

      this.initialized = true;
      console.log("SmartControlManager 初始化完成");
      this.updateSmartControlStatus("正在启动所有识别功能...", "🚀");

      // 启动健康检查
      this.startHealthCheck();

      // 自动启动所有识别功能
      this.startAllRecognitions();

      // 最终状态更新
      setTimeout(() => {
        this.updateSmartControlStatus("智能控制系统已就绪", "✅");
      }, 2000);
    } catch (error) {
      console.error("SmartControlManager 初始化失败:", error);
      this.updateSmartControlStatus("初始化失败", "❌");
      this.updateGlobalStatus("初始化失败: " + error.message, "error");
      // 尝试恢复
      setTimeout(() => this.attemptRecovery(), 5000);
    }
  }

  // 初始化语音识别
  async initVoiceRecognition() {
    try {
      // 检查浏览器支持
      if (
        !("webkitSpeechRecognition" in window) &&
        !("SpeechRecognition" in window)
      ) {
        throw new Error("浏览器不支持语音识别");
      }

      // 检查HTTPS协议
      if (
        location.protocol !== "https:" &&
        location.hostname !== "localhost" &&
        location.hostname !== "127.0.0.1"
      ) {
        throw new Error("语音识别需要HTTPS协议或本地环境");
      }

      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognizers.voice = new SpeechRecognition();

      // 配置语音识别
      this.recognizers.voice.continuous = true; // 连续识别
      this.recognizers.voice.interimResults = false;
      this.recognizers.voice.lang = "zh-CN";
      this.recognizers.voice.maxAlternatives = 1;

      // 绑定事件
      this.setupVoiceEvents();

      console.log("语音识别初始化成功");
    } catch (error) {
      console.error("语音识别初始化失败:", error);
      throw error;
    }
  }

  // 设置语音识别事件
  setupVoiceEvents() {
    const recognition = this.recognizers.voice;
    if (!recognition) return;

    recognition.onstart = () => {
      console.log("语音识别已启动 - 智能管理器模式");
      this.active.voice = true;
      this.updateStatus("正在监听语音命令...", "listening");

      // 更新UI
      if (window.updateVoiceStatus) {
        window.updateVoiceStatus("正在监听...", "listening");
      }
    };

    recognition.onresult = (event) => {
      // 获取最新的识别结果
      const lastResultIndex = event.results.length - 1;
      const result = event.results[lastResultIndex][0].transcript.trim();
      const confidence = event.results[lastResultIndex][0].confidence;

      console.log("语音识别结果:", result, "置信度:", confidence);

      // 只处理最终结果，实现自动截断
      if (event.results[lastResultIndex].isFinal) {
        this.updateActivity("voice");
        this.handleVoiceCommand(result);
      }
    };

    recognition.onerror = (event) => {
      console.error("语音识别错误:", event.error);
      this.active.voice = false;

      const errorMsg = this.getVoiceErrorMessage(event.error);
      
      // no-speech错误不显示为错误状态，也不计入错误计数
      if (event.error === "no-speech") {
        this.updateStatus(errorMsg, "info");
        if (window.updateVoiceStatus) {
          window.updateVoiceStatus(errorMsg, "listening");
        }
        // no-speech错误不计入错误计数，直接重启
        return;
      }
      
      this.updateStatus(errorMsg, "error");

      // 更新UI
      if (window.updateVoiceStatus) {
        window.updateVoiceStatus(errorMsg, "error");
      }

      // 使用统一的错误处理机制
      this.handleRecognitionError("voice", new Error(event.error));
    };

    recognition.onend = () => {
      console.log("语音识别已结束");
      this.active.voice = false;

      // 更新UI
      if (window.updateVoiceStatus) {
        window.updateVoiceStatus("语音识别已停止", "idle");
      }

      // 智能自动重启
      if (this.autoRestart.voice) {
        console.log("自动重启语音识别中...");
        setTimeout(() => {
          this.restartVoiceRecognition();
        }, 1000);
      }
    };
  }

  // 处理语音命令 - 自动截断和指令处理
  handleVoiceCommand(command) {
    console.log("语音命令识别完成，开始自动处理:", command);

    // 立即停止语音识别，实现自动截断
    if (this.recognizers.voice && this.active.voice) {
      this.recognizers.voice.stop();
      console.log("语音识别已自动截断");
    }

    // 防抖处理
    if (this.debounceTimers.voice) {
      clearTimeout(this.debounceTimers.voice);
    }

    this.debounceTimers.voice = setTimeout(() => {
      this.updateVoiceStatus(`识别到: "${command}"`, "processing");

      // 暂停其他识别以避免冲突
      this.pauseOtherRecognitions("voice");

      console.log("执行语音指令:", command);

      // 执行命令
      if (typeof executeVoiceCommand === "function") {
        executeVoiceCommand(command);
        this.updateStatus(`语音指令已执行: ${command}`, "success");
      } else {
        console.warn("executeVoiceCommand函数未找到");
        this.updateStatus("语音指令执行失败", "error");
      }

      // 语音反馈
      this.speakText(`收到命令: ${command}`);

      // 延迟重启语音识别和恢复其他识别
      setTimeout(() => {
        // 自动重启语音识别
        if (this.autoRestart.voice) {
          this.restartVoiceRecognition();
          console.log("语音识别已自动重启，等待下一次指令");
        }

        // 恢复其他识别
        this.resumeOtherRecognitions("voice");
        this.updateVoiceStatus("继续监听语音命令...", "listening");
        this.updateStatus("语音控制就绪，等待下一次指令", "info");
      }, 1500);
    }, 200); // 减少防抖时间，提高响应速度
  }

  // 获取语音错误信息
  getVoiceErrorMessage(error) {
    const errorMessages = {
      "no-speech": "等待语音输入...", // 改为更友好的提示
      "audio-capture": "无法访问麦克风，请检查设备",
      "not-allowed": "麦克风权限被拒绝，请允许权限",
      network: "网络错误，请检查连接",
      "service-not-allowed": "语音服务不可用",
      aborted: "语音识别被中断",
    };

    return errorMessages[error] || `语音识别错误: ${error}`;
  }

  // 重启语音识别
  restartVoiceRecognition() {
    if (!this.recognizers || !this.recognizers.voice) {
      console.warn("语音识别器未初始化，无法重启");
      this.handleRecognitionError("voice", new Error("语音识别器未初始化"));
      return;
    }

    try {
      // 确保先停止
      if (this.active.voice) {
        this.recognizers.voice.stop();
        this.active.voice = false;
      }

      // 延迟重启
      setTimeout(() => {
        if (this.recognizers.voice && !this.active.voice) {
          this.recognizers.voice.start();
          this.updateActivity("voice");
        }
      }, 100);
    } catch (error) {
      console.error("重启语音识别失败:", error);
      this.handleRecognitionError("voice", error);
    }
  }

  // 初始化手势识别
  async initGestureRecognition() {
    try {
      // 检查摄像头支持
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("浏览器不支持摄像头访问");
      }

      // 调用gesture.js中的初始化函数
      if (typeof initGestureRecognition === "function") {
        const success = initGestureRecognition();
        if (success) {
          console.log("手势识别初始化成功");
        } else {
          throw new Error("手势识别模块初始化失败");
        }
      } else {
        throw new Error("手势识别模块未加载");
      }
    } catch (error) {
      console.error("手势识别初始化失败:", error);
      // 手势识别失败不阻止整体初始化
    }
  }

  // 初始化动作识别
  async initMotionRecognition() {
    try {
      // 检查设备方向支持
      if (!window.DeviceOrientationEvent && !window.DeviceMotionEvent) {
        throw new Error("设备不支持动作识别");
      }

      console.log("动作识别初始化成功");
    } catch (error) {
      console.error("动作识别初始化失败:", error);
      // 动作识别失败不阻止整体初始化
    }
  }

  // 启动所有识别功能
  async startAllRecognitions() {
    console.log("按优先级启动所有识别功能: 语音 > 手势 > 动作");

    // 检查资源可用性
    const resourceCheck = await this.checkResourceAvailability();
    if (!resourceCheck.canStart) {
      console.warn("资源检查失败，无法启动所有识别功能:", resourceCheck.reason);
      return;
    }

    // 按优先级顺序启动 (voice: 1, gesture: 2, motion: 3)
    const priorityOrder = ["voice", "gesture", "motion"];
    const startResults = [];

    for (let i = 0; i < priorityOrder.length; i++) {
      const type = priorityOrder[i];
      console.log(`启动${type}识别 (优先级: ${i + 1})`);

      try {
        const success = await this.startRecognition(type);
        startResults.push({ type, success });

        if (success) {
          // 错开启动时间，避免冲突
          await new Promise((resolve) => setTimeout(resolve, 800));

          if (type === "voice") {
            console.log("语音识别已自动启动 (最高优先级)");
            this.updateStatus("voice", "语音识别运行中", true);
          } else if (type === "gesture") {
            console.log("手势识别已自动启动 (中等优先级)");
            this.updateStatus("gesture", "手势识别运行中", true);
          } else if (type === "motion") {
            console.log("动作识别已自动启动 (低优先级)");
            this.updateStatus("motion", "动作识别运行中", true);
          }
        } else {
          console.warn(`${type}识别启动失败，跳过`);
        }
      } catch (error) {
        console.error(`启动${type}识别时出错:`, error);
        startResults.push({ type, success: false, error: error.message });
      }
    }

    // 更新UI状态
    setTimeout(() => {
      const successCount = startResults.filter((r) => r.success).length;
      const message = `${successCount}/${priorityOrder.length} 个识别功能已启动`;
      this.updateSmartControlStatus(
        message,
        successCount === priorityOrder.length ? "✅" : "⚠️"
      );
    }, 1000);
  }

  // 检查资源可用性
  async checkResourceAvailability() {
    try {
      // 检查麦克风权限
      const audioPermission = await navigator.permissions.query({
        name: "microphone",
      });

      // 检查摄像头权限
      const videoPermission = await navigator.permissions.query({
        name: "camera",
      });

      // 检查设备支持
      const hasAudio =
        navigator.mediaDevices && "getUserMedia" in navigator.mediaDevices;
      const hasVideo =
        navigator.mediaDevices && "getUserMedia" in navigator.mediaDevices;
      const hasMotion =
        "DeviceOrientationEvent" in window || "DeviceMotionEvent" in window;

      return {
        canStart: true,
        permissions: {
          audio: audioPermission.state,
          video: videoPermission.state,
        },
        support: {
          audio: hasAudio,
          video: hasVideo,
          motion: hasMotion,
        },
      };
    } catch (error) {
      console.warn("权限检查失败，使用默认设置:", error);
      return {
        canStart: true,
        reason: "权限检查失败，但继续尝试启动",
      };
    }
  }

  // 启动指定类型的识别
  async startRecognition(type) {
    try {
      // 检查是否已经在运行
      if (this.active[type]) {
        console.log(`${type}识别已在运行`);
        return true;
      }

      switch (type) {
        case "voice":
          if (this.recognizers && this.recognizers.voice) {
            // 请求麦克风权限
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
              try {
                const stream = await navigator.mediaDevices.getUserMedia({
                  audio: true,
                });
                stream.getTracks().forEach((track) => track.stop());
              } catch (permError) {
                console.warn("麦克风权限检查失败:", permError.message);
                return false;
              }
            }

            this.recognizers.voice.start();
            this.active.voice = true;
            console.log("语音识别已启动");
            return true;
          }
          break;

        case "gesture":
          if (typeof startGestureRecognition === "function") {
            const success = await startGestureRecognition();
            if (success) {
              this.active.gesture = true;
              console.log("手势识别已启动");
              return true;
            } else {
              console.error("手势识别启动失败");
              return false;
            }
          }
          break;

        case "motion":
          if (typeof startMotionRecognition === "function") {
            const success = await startMotionRecognition();
            if (success) {
              this.active.motion = true;
              console.log("动作识别已启动");
              return true;
            } else {
              console.error("动作识别启动失败");
              return false;
            }
          }
          break;
      }

      return false;
    } catch (error) {
      console.error(`启动${type}识别失败:`, error);
      return false;
    }
  }

  // 暂停其他识别功能
  pauseOtherRecognitions(activeType) {
    for (const type of this.priority) {
      if (type !== activeType && this.active[type]) {
        this.pauseRecognition(type);
      }
    }
  }

  // 恢复其他识别功能
  resumeOtherRecognitions(activeType) {
    for (const type of this.priority) {
      if (type !== activeType && this.autoRestart[type]) {
        this.startRecognition(type);
      }
    }
  }

  // 暂停指定识别
  pauseRecognition(type) {
    try {
      switch (type) {
        case "voice":
          // 语音识别不暂停，因为它是最高优先级
          break;
        case "gesture":
          if (typeof stopGestureRecognition === "function") {
            stopGestureRecognition();
            this.active.gesture = false;
          }
          break;
        case "motion":
          if (typeof pauseMotionRecognition === "function") {
            pauseMotionRecognition();
            this.active.motion = false;
          }
          break;
      }
    } catch (error) {
      console.error(`暂停${type}识别失败:`, error);
    }
  }

  // 语音合成
  speakText(text) {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-CN";
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 0.8;

    window.speechSynthesis.speak(utterance);
  }

  // 更新语音状态
  updateVoiceStatus(message, type = "info") {
    const voiceStatus = document.getElementById("voiceStatus");
    if (voiceStatus) {
      voiceStatus.textContent = message;
      voiceStatus.className = `status-text ${type}`;
    }

    console.log(`[语音] ${message}`);
  }

  // 更新状态显示
  updateStatus(type, message, isActive = false) {
    const statusElement = document.getElementById(`${type}Status`);
    if (statusElement) {
      statusElement.textContent = message;
      statusElement.className = `status-text ${isActive ? "active" : ""}`;
    }

    // 更新按钮状态
    const buttonElement = document.getElementById(`${type}Button`);
    if (buttonElement) {
      if (isActive) {
        buttonElement.disabled = false;
        buttonElement.classList.add("active");
      } else {
        buttonElement.classList.remove("active");
      }
    }
  }

  // 更新智能控制系统总状态
  updateSmartControlStatus(message, icon = "🔄") {
    const statusElement = document.getElementById("smartControlStatus");
    const iconElement = document.querySelector(".status-icon");

    if (statusElement) {
      statusElement.textContent = message;
    }

    if (iconElement) {
      iconElement.textContent = icon;
      // 如果系统已就绪，停止旋转动画
      if (icon !== "🔄") {
        iconElement.style.animation = "none";
      }
    }
  }

  // 更新整体状态
  updateGlobalStatus(message, type = "info") {
    if (typeof showMessage === "function") {
      showMessage(message, type);
    }
    console.log(`[智能控制] ${message}`);
  }

  // 停止所有识别
  stopAll() {
    console.log("停止所有识别功能");

    // 停止健康检查
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
      console.log("健康检查已停止");
    }

    // 停止语音识别
    if (this.recognizers.voice && this.active.voice) {
      this.recognizers.voice.stop();
      this.autoRestart.voice = false;
    }

    // 停止手势识别
    if (typeof stopGestureRecognition === "function") {
      stopGestureRecognition();
      this.autoRestart.gesture = false;
    }

    // 停止动作识别
    if (typeof stopMotionRecognition === "function") {
      stopMotionRecognition();
      this.autoRestart.motion = false;
    }

    // 清除防抖定时器
    Object.keys(this.debounceTimers).forEach((key) => {
      if (this.debounceTimers[key]) {
        clearTimeout(this.debounceTimers[key]);
      }
    });

    // 重置状态
    this.active = {
      voice: false,
      gesture: false,
      motion: false,
    };

    this.updateGlobalStatus("所有识别功能已停止", "info");
  }

  // 启动健康检查
  startHealthCheck() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, this.stabilityMonitor.checkInterval);

    console.log("健康检查已启动");
  }

  // 执行健康检查
  performHealthCheck() {
    if (!this.stabilityMonitor.enabled) return;

    const now = Date.now();
    const types = ["voice", "gesture", "motion"];

    types.forEach((type) => {
      if (this.active[type]) {
        const inactiveTime = now - this.lastActivity[type];

        if (inactiveTime > this.stabilityMonitor.inactivityThreshold) {
          console.warn(`${type}识别长时间无活动，准备重启`);
          this.handleInactivity(type);
        }
      }
    });

    // 检查错误计数
    types.forEach((type) => {
      if (this.errorCounts[type] >= this.maxErrors[type]) {
        console.warn(`${type}识别错误次数过多，暂时禁用`);
        this.disableRecognition(type);
      }
    });
  }

  // 处理非活动状态
  handleInactivity(type) {
    console.log(`重启非活动的${type}识别`);
    this.restartRecognition(type);
    this.lastActivity[type] = Date.now();
  }

  // 重启识别功能
  async restartRecognition(type) {
    try {
      // 先停止
      this.pauseRecognition(type);

      // 等待一段时间
      await new Promise((resolve) =>
        setTimeout(resolve, this.restartDelays[type])
      );

      // 重新启动
      const success = await this.startRecognition(type);

      if (success) {
        console.log(`${type}识别重启成功`);
        this.errorCounts[type] = Math.max(0, this.errorCounts[type] - 1); // 减少错误计数
        this.lastActivity[type] = Date.now();
      } else {
        this.handleRecognitionError(type, new Error("重启失败"));
      }
    } catch (error) {
      this.handleRecognitionError(type, error);
    }
  }

  // 处理识别错误
  handleRecognitionError(type, error) {
    this.errorCounts[type]++;
    console.error(
      `${type}识别错误 (${this.errorCounts[type]}/${this.maxErrors[type]}):`,
      error
    );

    if (this.errorCounts[type] < this.maxErrors[type]) {
      // 延迟重试
      setTimeout(() => {
        this.restartRecognition(type);
      }, this.restartDelays[type] * this.errorCounts[type]);
    } else {
      this.disableRecognition(type);
    }
  }

  // 禁用识别功能
  disableRecognition(type) {
    this.pauseRecognition(type);
    this.autoRestart[type] = false;
    this.updateStatus(type, `${type}识别已禁用（错误过多）`, false);

    // 5分钟后重新启用
    setTimeout(() => {
      this.enableRecognition(type);
    }, 300000);
  }

  // 启用识别功能
  enableRecognition(type) {
    this.errorCounts[type] = 0;
    this.autoRestart[type] = true;
    console.log(`${type}识别已重新启用`);
    this.startRecognition(type);
  }

  // 尝试系统恢复
  async attemptRecovery() {
    console.log("尝试系统恢复...");

    try {
      // 停止所有功能
      this.stopAll();

      // 等待资源释放
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // 重新初始化
      await this.init();

      console.log("系统恢复成功");
      this.updateGlobalStatus("系统已恢复", "success");
    } catch (error) {
      console.error("系统恢复失败:", error);
      this.updateGlobalStatus("系统恢复失败", "error");

      // 再次尝试恢复
      setTimeout(() => this.attemptRecovery(), 10000);
    }
  }

  // 更新活动时间
  updateActivity(type) {
    this.lastActivity[type] = Date.now();
  }

  // 获取当前状态
  getStatus() {
    return {
      initialized: this.initialized,
      active: { ...this.active },
      priority: { ...this.priority },
      autoRestart: { ...this.autoRestart },
      errorCounts: { ...this.errorCounts },
      lastActivity: { ...this.lastActivity },
    };
  }

  // 启动指定类型的识别
  startRecognition(type) {
    if (!this.initialized) {
      console.error("SmartControlManager 尚未初始化");
      return false;
    }

    if (this.active[type]) {
      console.log(`${type} 识别已经在运行中`);
      return true;
    }

    try {
      if (type === "voice" && this.recognizers.voice) {
        this.recognizers.voice.start();
        this.active.voice = true;
        console.log("语音识别已手动启动");
        this.updateStatus("voice", "语音识别运行中", true);
        return true;
      } else if (
        type === "gesture" &&
        typeof startGestureRecognition === "function"
      ) {
        const success = startGestureRecognition();
        if (success) {
          this.active.gesture = true;
          console.log("手势识别已手动启动");
          this.updateStatus("gesture", "手势识别运行中", true);
          return true;
        } else {
          console.error("手势识别启动失败");
          this.updateStatus("gesture", "手势识别启动失败", false);
          return false;
        }
      } else if (type === "motion" && this.recognizers.motion) {
        this.recognizers.motion.start();
        this.active.motion = true;
        console.log("动作识别已手动启动");
        this.updateStatus("motion", "动作识别运行中", true);
        return true;
      }
    } catch (error) {
      console.error(`启动 ${type} 识别失败:`, error);
      this.updateStatus(type, `${type}识别启动失败`, false);
      return false;
    }

    return false;
  }
}

// 创建全局实例
const smartControlManager = new SmartControlManager();

// 导出到全局
window.SmartControlManager = smartControlManager;

console.log("智能控制管理器模块加载完成");
