// 智能IoT控制应用 - 核心逻辑
// 基于OneNet平台的设备数据获取和控制

// OneNet平台配置 - 严格按照uniapp配置
const ONENET_CONFIG = {
  author_key:
    "D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3",
  version: "2022-05-01",
  user_id: "460597",
  product_id: "lR2YZECFrm",
  device_name: "d1",
};

// API端点
const API_ENDPOINTS = {
  query: "https://iot-api.heclouds.com/thingmodel/query-device-property",
  control: "https://iot-api.heclouds.com/thingmodel/set-device-property",
};

// 全局变量
let authToken = "";
let isConnected = false;
let dataRefreshInterval = null;
let lastUpdateTime = null;

// 设备状态
let deviceState = {
  temperature: "--",
  humidity: "--",
  led: false,
};

// 同步状态管理
let syncState = {
  isLocked: false,
  pendingState: null,
  retryCount: 0,
  maxRetries: 3,
  lastError: null,
  networkStatus: "unknown",
};

// 错误处理工具函数
function classifyError(error) {
  if (!navigator.onLine) {
    return { type: "network", message: "网络连接已断开，请检查网络设置" };
  }

  if (error.name === "TypeError" && error.message.includes("fetch")) {
    return { type: "network", message: "无法连接到服务器，请检查网络连接" };
  }

  if (error.message.includes("timeout")) {
    return { type: "timeout", message: "请求超时，请稍后重试" };
  }

  if (error.message.includes("500")) {
    return { type: "server", message: "服务器内部错误，请稍后重试" };
  }

  if (error.message.includes("404")) {
    return { type: "api", message: "API接口不存在，请联系技术支持" };
  }

  return { type: "unknown", message: error.message || "未知错误，请重试" };
}

// 网络状态监测
function initNetworkMonitoring() {
  function updateNetworkStatus() {
    syncState.networkStatus = navigator.onLine ? "online" : "offline";
    const statusElement = document.getElementById("connectionStatus");
    if (statusElement) {
      const icon = statusElement.querySelector("i");
      const text = statusElement.querySelector("span");
      if (navigator.onLine) {
        icon.className = "fas fa-circle";
        icon.style.color = "#27ae60";
        text.textContent = "已连接";
      } else {
        icon.className = "fas fa-circle";
        icon.style.color = "#e74c3c";
        text.textContent = "网络断开";
      }
    }
  }

  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
  updateNetworkStatus();
}

// 初始化应用
async function initApp() {
  try {
    showMessage("正在初始化应用...", "info");

    // 生成认证Token
    authToken = await window.OneNetAuth.createCommonToken(ONENET_CONFIG);
    console.log("Token生成成功:", authToken);

    // 初始化网络监测
    initNetworkMonitoring();

    // 初始化UI
    initUI();

    // 获取初始数据
    await fetchDeviceData();

    // 设置定时刷新
    startDataRefresh();

    // 更新连接状态
    updateConnectionStatus(true);

    showMessage("应用初始化成功", "success");
  } catch (error) {
    console.error("应用初始化失败:", error);
    showMessage("应用初始化失败: " + error.message, "error");
    updateConnectionStatus(false);
  }
}

// 初始化UI元素
function initUI() {
  // 更新设备状态显示
  updateDeviceDisplay();

  // 设置LED按钮状态
  updateLEDButton();

  // 初始化智能控制管理器
  if (window.SmartControlManager) {
    window.SmartControlManager.init().catch((error) => {
      console.error("智能控制管理器初始化失败:", error);
      showMessage("智能控制功能初始化失败", "warning");
    });
  } else {
    console.warn("智能控制管理器未加载");
  }
}

// 获取设备数据
async function fetchDeviceData(retryCount = 0) {
  const maxRetries = 3;

  try {
    const response = await fetch(
      API_ENDPOINTS.query +
        "?" +
        new URLSearchParams({
          product_id: ONENET_CONFIG.product_id,
          device_name: ONENET_CONFIG.device_name,
        }),
      {
        method: "GET",
        headers: {
          authorization: authToken,
          "Content-Type": "application/json",
        },
        timeout: 5000, // 5秒超时
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log("设备数据:", data);

    if (data.data && Array.isArray(data.data)) {
      // 根据原项目逻辑解析数据
      // data[0]: 湿度, data[1]: LED状态, data[2]: 温度
      deviceState.humidity = data.data[0]?.value || "--";
      deviceState.led = data.data[1]?.value === "true";
      deviceState.temperature = data.data[2]?.value || "--";

      // 更新UI显示
      updateDeviceDisplay();
      updateLEDButton();

      // 更新最后更新时间
      lastUpdateTime = new Date();
      updateLastUpdateTime();

      updateConnectionStatus(true);

      // 重置重试计数
      if (retryCount > 0) {
        console.log("数据获取恢复正常");
        showMessage("连接已恢复", "success");
      }
    } else {
      throw new Error("数据格式错误");
    }
  } catch (error) {
    console.error(
      `获取设备数据失败 (尝试 ${retryCount + 1}/${maxRetries + 1}):`,
      error
    );

    // 如果还有重试次数，则重试
    if (retryCount < maxRetries) {
      console.log(`${2000 * (retryCount + 1)}ms后重试...`);
      setTimeout(() => {
        fetchDeviceData(retryCount + 1);
      }, 2000 * (retryCount + 1)); // 递增延迟重试
      return;
    }

    // 所有重试都失败了
    showMessage("获取设备数据失败: " + error.message, "error");
    updateConnectionStatus(false);
  }
}

// 更新设备状态显示
function updateDeviceDisplay() {
  const tempElement = document.getElementById("temperature");
  const humiElement = document.getElementById("humidity");

  if (tempElement) tempElement.textContent = deviceState.temperature;
  if (humiElement) humiElement.textContent = deviceState.humidity;
}

// 更新LED按钮状态
function updateLEDButton() {
  const button = document.getElementById("ledToggle");
  const icon = button.querySelector("i");
  const statusText = button.querySelector(".status-text");

  if (deviceState.led) {
    button.className = "led-button led-on";
    icon.className = "fas fa-lightbulb";
    button.title = "LED已开启 - 点击关闭";
    if (statusText) statusText.textContent = "LED已开启";
  } else {
    button.className = "led-button led-off";
    icon.className = "fas fa-power-off";
    button.title = "LED已关闭 - 点击开启";
    if (statusText) statusText.textContent = "LED已关闭";
  }
}

// 更新连接状态
function updateConnectionStatus(connected) {
  isConnected = connected;
  const statusElement = document.getElementById("connectionStatus");

  if (statusElement) {
    statusElement.className = `connection-status ${
      connected ? "connected" : "disconnected"
    }`;
    const statusText = statusElement.querySelector("span");
    if (statusText) {
      statusText.textContent = connected ? "已连接" : "连接断开";
    }
  }
}

// 更新最后更新时间
function updateLastUpdateTime() {
  const lastUpdateElement = document.getElementById("lastUpdate");
  if (lastUpdateElement && lastUpdateTime) {
    lastUpdateElement.textContent = lastUpdateTime.toLocaleTimeString();
  }
}

// 开始数据自动刷新
function startDataRefresh() {
  if (dataRefreshInterval) {
    clearInterval(dataRefreshInterval);
  }

  dataRefreshInterval = setInterval(() => {
    fetchDeviceData();
  }, 1000); // 每1秒刷新一次，提高同步频率
}

// 停止数据自动刷新
function stopDataRefresh() {
  if (dataRefreshInterval) {
    clearInterval(dataRefreshInterval);
    dataRefreshInterval = null;
  }
}

// 日志系统 - 替代弹窗消息
const logSystem = {
  logs: [],
  maxLogs: 50,

  addLog(message, type = "info") {
    const timestamp = new Date().toLocaleTimeString();
    const log = { message, type, timestamp, id: Date.now() };

    this.logs.unshift(log);
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }

    this.updateLogDisplay();
    console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`);
  },

  updateLogDisplay() {
    const logContainer = document.getElementById("logContainer");
    if (!logContainer) return;

    logContainer.innerHTML = this.logs
      .slice(0, 10)
      .map(
        (log) =>
          `<div class="log-item log-${log.type}">
        <span class="log-time">${log.timestamp}</span>
        <span class="log-message">${log.message}</span>
      </div>`
      )
      .join("");
  },

  clear() {
    this.logs = [];
    this.updateLogDisplay();
  },
};

// 显示消息提示 - 优化版本，减少弹窗频率
function showMessage(message, type = "info") {
  // 添加到日志系统
  logSystem.addLog(message, type);

  // 只有真正的错误才显示弹窗，其他信息只记录到日志
  if (type === "error") {
    const toast = document.getElementById("messageToast");
    const messageText = document.getElementById("messageText");

    if (toast && messageText) {
      messageText.textContent = message;
      toast.className = `message-toast ${type} show`;

      // 2秒后自动隐藏
      setTimeout(() => {
        toast.className = "message-toast";
      }, 2000);
    }
  }

  // 对于成功、信息和警告类型，只在控制台输出
  console.log(`[${type.toUpperCase()}] ${message}`);
}

// 添加同步状态指示 - 优化版本
function addSyncingState() {
  isSyncing = true;
  const button = document.getElementById("ledToggle");
  if (button) {
    button.disabled = true;
    button.classList.add("syncing");

    // 添加快速响应的加载动画
    const originalText = button.textContent;
    button.setAttribute("data-original-text", originalText);
    button.innerHTML = `<span class="loading-spinner"></span> 执行中...`;

    // 添加视觉反馈
    button.style.opacity = "0.7";
    button.style.transform = "scale(0.98)";
  }

  // 显示全局加载提示
  showMessage("正在执行LED控制...", "info", 1000);
}

// 移除同步状态指示 - 优化版本
function removeSyncingState() {
  isSyncing = false;
  const button = document.getElementById("ledToggle");
  if (button) {
    button.disabled = false;
    button.classList.remove("syncing");

    // 恢复原始样式
    button.style.opacity = "";
    button.style.transform = "";

    // 恢复原始文本
    const originalText = button.getAttribute("data-original-text");
    if (originalText) {
      button.textContent = originalText;
      button.removeAttribute("data-original-text");
    }

    // 添加完成动画效果
    button.style.transition = "all 0.2s ease";
    setTimeout(() => {
      button.style.transition = "";
    }, 200);
  }
}

// 全局函数 - LED切换 - 严格按照uniapp的onLedSwitch实现
function toggleLED() {
  const button = document.getElementById("ledToggle");
  const currentState = deviceState.led;
  const newState = !currentState;

  // 简单的防重复点击
  if (button.disabled) {
    return;
  }

  console.log("LED切换:", newState);
  
  // 直接调用LED控制API，严格按照uniapp实现
  onLedSwitch(newState);
}

// LED控制函数 - 严格按照uniapp的onLedSwitch方法实现
async function onLedSwitch(value, source = "按钮") {
  console.log("onLedSwitch调用:", value, "来源:", source);
  
  try {
    const response = await fetch(API_ENDPOINTS.control, {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         authorization: authToken,
       },
       body: JSON.stringify({
         product_id: ONENET_CONFIG.product_id,
         device_name: ONENET_CONFIG.device_name,
         params: {
           led: value,
         },
       }),
     });

    if (response.ok) {
      console.log("LED " + (value ? "ON" : "OFF") + " !");
      // 更新本地状态
      deviceState.led = value;
      updateLEDButton();
      logSystem.addLog(`${source}控制LED${value ? "开启" : "关闭"}成功`, "success");
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error("LED控制失败:", error);
    showMessage(`LED控制失败: ${error.message}`, "error");
  }
}



// 全局函数 - 手动刷新数据
function refreshData() {
  const refreshButton = document.getElementById("refreshButton");
  if (refreshButton) {
    refreshButton.disabled = true;
    const icon = refreshButton.querySelector("i");
    if (icon) {
      icon.classList.add("fa-spin");
    }
  }

  fetchDeviceData().finally(() => {
    if (refreshButton) {
      refreshButton.disabled = false;
      const icon = refreshButton.querySelector("i");
      if (icon) {
        icon.classList.remove("fa-spin");
      }
    }
  });
}

// 统一的智能控制指令执行器
const CommandExecutor = {
  // 执行LED开启操作 - 使用uniapp风格的onLedSwitch
  turnOnLED(source) {
    console.log(`${source}命令: 开启LED - 当前状态: ${deviceState.led}`);
    
    // 直接调用onLedSwitch，严格按照uniapp实现
    onLedSwitch(true, source);
    console.log(`${source}命令: 执行开启LED`);
    return true;
  },

  // 执行LED关闭操作 - 使用uniapp风格的onLedSwitch
  turnOffLED(source) {
    console.log(`${source}命令: 关闭LED - 当前状态: ${deviceState.led}`);
    
    // 直接调用onLedSwitch，严格按照uniapp实现
    onLedSwitch(false, source);
    console.log(`${source}命令: 执行关闭LED`);
    return true;
  },

  // 执行数据刷新操作
  executeRefresh(source) {
    refreshData();
    console.log(`${source}命令: 刷新数据`);
    return true;
  },

  // 显示状态信息
  showStatus(source) {
    console.log(
      `${source}命令: 显示状态 - LED: ${deviceState.led ? "开启" : "关闭"}`
    );
    return true;
  },

  // 停止操作
  stopOperation(source) {
    console.log(`${source}命令: 停止操作`);
    return true;
  },
};

// 语音命令执行函数 - 使用统一架构
function executeVoiceCommand(command) {
  console.log("执行语音命令:", command);

  const lowerCommand = command.toLowerCase();

  if (
    lowerCommand.includes("开灯") ||
    lowerCommand.includes("打开灯") ||
    lowerCommand.includes("turn on")
  ) {
    CommandExecutor.turnOnLED("语音");
  } else if (
    lowerCommand.includes("关灯") ||
    lowerCommand.includes("关闭灯") ||
    lowerCommand.includes("turn off")
  ) {
    CommandExecutor.turnOffLED("语音");
  } else if (
    lowerCommand.includes("刷新") ||
    lowerCommand.includes("更新") ||
    lowerCommand.includes("refresh")
  ) {
    CommandExecutor.executeRefresh("语音");
  } else {
    console.log("未识别的语音命令:", command);
  }
}

// 手势命令执行函数 - 使用统一架构
function executeGestureCommand(gesture) {
  console.log("执行手势命令:", gesture);

  switch (gesture) {
    case "thumbs_up":
      CommandExecutor.turnOnLED("手势");
      break;
    case "thumbs_down":
      CommandExecutor.turnOffLED("手势");
      break;
    case "open_palm":
      CommandExecutor.executeRefresh("手势");
      break;
    case "peace":
      CommandExecutor.showStatus("手势");
      break;
    case "fist":
      CommandExecutor.stopOperation("手势");
      break;
    default:
      console.log("未识别的手势:", gesture);
  }
}

// 将函数暴露到window对象供其他模块调用
window.executeGestureCommand = executeGestureCommand;

// 动作命令执行函数 - 使用统一架构
function executeMotionCommand(motion) {
  console.log("执行动作命令:", motion);

  switch (motion) {
    case "shake":
      CommandExecutor.executeRefresh("动作");
      break;
    case "tilt_left":
      CommandExecutor.turnOffLED("动作");
      break;
    case "tilt_right":
      CommandExecutor.turnOnLED("动作");
      break;
    default:
      console.log("未识别的动作:", motion);
  }
}

// 页面加载完成后初始化
document.addEventListener("DOMContentLoaded", () => {
  console.log("智能IoT控制应用启动");
  initApp();
});

// 页面卸载时清理资源
window.addEventListener("beforeunload", () => {
  stopDataRefresh();
});
