// 智能IoT控制应用 - 核心逻辑
// 基于OneNet平台的设备数据获取和控制

// OneNet平台配置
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
  networkStatus: 'unknown'
};

// 错误处理工具函数
function classifyError(error) {
  if (!navigator.onLine) {
    return { type: 'network', message: '网络连接已断开，请检查网络设置' };
  }
  
  if (error.name === 'TypeError' && error.message.includes('fetch')) {
    return { type: 'network', message: '无法连接到服务器，请检查网络连接' };
  }
  
  if (error.message.includes('timeout')) {
    return { type: 'timeout', message: '请求超时，请稍后重试' };
  }
  
  if (error.message.includes('500')) {
    return { type: 'server', message: '服务器内部错误，请稍后重试' };
  }
  
  if (error.message.includes('404')) {
    return { type: 'api', message: 'API接口不存在，请联系技术支持' };
  }
  
  return { type: 'unknown', message: error.message || '未知错误，请重试' };
}

// 网络状态监测
function initNetworkMonitoring() {
  function updateNetworkStatus() {
    syncState.networkStatus = navigator.onLine ? 'online' : 'offline';
    const statusElement = document.getElementById('connectionStatus');
    if (statusElement) {
      const icon = statusElement.querySelector('i');
      const text = statusElement.querySelector('span');
      if (navigator.onLine) {
        icon.className = 'fas fa-circle';
        icon.style.color = '#27ae60';
        text.textContent = '已连接';
      } else {
        icon.className = 'fas fa-circle';
        icon.style.color = '#e74c3c';
        text.textContent = '网络断开';
      }
    }
  }
  
  window.addEventListener('online', updateNetworkStatus);
  window.addEventListener('offline', updateNetworkStatus);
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
  const statusText = button.querySelector('.status-text');

  if (deviceState.led) {
    button.className = "led-button led-on";
    icon.className = "fas fa-lightbulb";
    button.title = "LED已开启 - 点击关闭";
    if (statusText) statusText.textContent = 'LED已开启';
  } else {
    button.className = "led-button led-off";
    icon.className = "fas fa-power-off";
    button.title = "LED已关闭 - 点击开启";
    if (statusText) statusText.textContent = 'LED已关闭';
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

// 显示消息提示
function showMessage(message, type = "info") {
  const toast = document.getElementById("messageToast");
  const messageText = document.getElementById("messageText");

  if (toast && messageText) {
    messageText.textContent = message;
    toast.className = `message-toast ${type} show`;

    // 3秒后自动隐藏
    setTimeout(() => {
      toast.className = "message-toast";
    }, 3000);
  }

  console.log(`[${type.toUpperCase()}] ${message}`);
}

// 全局函数 - LED切换
// LED控制函数 - 优化的响应式UI
function toggleLED() {
  const button = document.getElementById("ledToggle");
  const currentState = deviceState.led;
  const newState = !currentState;

  // 防止重复点击和同步锁定
  if (button.classList.contains('syncing') || syncState.isLocked) {
    return;
  }

  // 设置同步锁定
  syncState.isLocked = true;
  syncState.pendingState = newState;
  syncState.retryCount = 0;

  // 立即添加同步状态，但不立即改变LED状态
  button.classList.add('syncing');
  const statusText = button.querySelector('.status-text');
  if (statusText) {
    statusText.textContent = `正在${newState ? '开启' : '关闭'}LED...`;
  }
  
  // 延迟更新UI状态，给用户视觉反馈
  setTimeout(() => {
    deviceState.led = newState;
    updateLEDButton();
  }, 150);

  // 异步同步到服务器
  syncLEDState(newState, currentState);
}

// 异步同步LED状态到服务器
async function syncLEDState(targetState, originalState) {
  const button = document.getElementById("ledToggle");
  let syncSuccess = false;

  try {
    console.log(`开始同步LED状态: ${originalState} -> ${targetState} (尝试 ${syncState.retryCount + 1}/${syncState.maxRetries})`);
    
    // 更新重试状态文本
    const statusText = button.querySelector('.status-text');
    if (syncState.retryCount > 0 && statusText) {
      statusText.textContent = `重试中... (${syncState.retryCount}/${syncState.maxRetries})`;
    }
    
    const response = await fetch(API_ENDPOINTS.control, {
      method: "POST",
      headers: {
        "authorization": authToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product_id: ONENET_CONFIG.product_id,
        device_name: ONENET_CONFIG.device_name,
        params: {
          led: targetState
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('LED控制失败:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
        targetState: targetState,
        productId: ONENET_CONFIG.product_id,
        deviceName: ONENET_CONFIG.device_name
      });
      throw new Error(`HTTP error! status: ${response.status}, details: ${errorText}`);
    }

    const result = await response.json();
    console.log('LED硬件控制成功:', {
      result: result,
      targetState: targetState,
      timestamp: new Date().toISOString()
    });

    syncSuccess = true;
    // 重置重试计数
    syncState.retryCount = 0;
    // 同步成功，显示简短提示
    showMessage(`LED ${targetState ? "开启" : "关闭"} 成功`, "success");

    // 延迟获取最新数据确认状态
    setTimeout(() => {
      fetchDeviceData();
    }, 500);
  } catch (error) {
    console.error('LED硬件控制失败:', {
      error: error.message,
      targetState: targetState,
      currentUIState: deviceState.led,
      timestamp: new Date().toISOString(),
      apiEndpoint: API_ENDPOINTS.control
    });
    
    syncState.retryCount++;
    syncState.lastError = error;
    
    const errorInfo = classifyError(error);
    console.log('错误分类:', errorInfo);
    
    // 更新状态文本显示错误信息
    const statusText = button.querySelector('.status-text');
    if (statusText) {
      statusText.textContent = `错误: ${errorInfo.type === 'network' ? '网络问题' : '同步失败'}`;
    }
    
    // 智能重试机制 - 根据错误类型调整重试策略
    const shouldRetry = syncState.retryCount < syncState.maxRetries && 
                       errorInfo.type !== 'api' && // API错误不重试
                       navigator.onLine; // 离线状态不重试
    
    if (shouldRetry) {
      const retryDelay = errorInfo.type === 'network' ? 
                        syncState.retryCount * 2000 : // 网络错误延长重试间隔
                        syncState.retryCount * 1000;   // 其他错误正常间隔
      
      console.log(`准备重试同步，延迟 ${retryDelay}ms (错误类型: ${errorInfo.type})`);
      
      if (statusText) {
        statusText.textContent = `重试中... (${syncState.retryCount}/${syncState.maxRetries})`;
      }
      
      setTimeout(() => {
        syncLEDState(targetState, originalState);
      }, retryDelay);
      return; // 不执行finally块，继续重试
    } else {
      console.log('达到最大重试次数或遇到不可重试错误，回滚状态');
      
      // 显示用户友好的错误消息
      showMessage(errorInfo.message, 'error');
      
      // 同步失败，平滑回滚UI状态
      setTimeout(() => {
        deviceState.led = originalState;
        updateLEDButton();
      }, 200);
    }
  } finally {
    // 只有在成功或达到最大重试次数时才执行清理
    if (syncSuccess || syncState.retryCount >= syncState.maxRetries) {
      // 延迟移除同步状态指示和解锁，确保用户看到完整的过渡
      setTimeout(() => {
        button.classList.remove("syncing");
        syncState.isLocked = false;
        syncState.pendingState = null;
        syncState.retryCount = 0;
      }, syncSuccess ? 300 : 500);
    }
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

// 智能控制集成函数
function executeVoiceCommand(command) {
  console.log("执行语音命令:", command);

  const lowerCommand = command.toLowerCase();

  if (
    lowerCommand.includes("开灯") ||
    lowerCommand.includes("打开灯") ||
    lowerCommand.includes("turn on")
  ) {
    if (!deviceState.led) {
      toggleLED();
    }
    showMessage("语音命令: 开启LED", "success");
  } else if (
    lowerCommand.includes("关灯") ||
    lowerCommand.includes("关闭灯") ||
    lowerCommand.includes("turn off")
  ) {
    if (deviceState.led) {
      toggleLED();
    }
    showMessage("语音命令: 关闭LED", "success");
  } else if (
    lowerCommand.includes("刷新") ||
    lowerCommand.includes("更新") ||
    lowerCommand.includes("refresh")
  ) {
    refreshData();
    showMessage("语音命令: 刷新数据", "success");
  } else {
    showMessage("未识别的语音命令: " + command, "warning");
  }
}

function executeGestureCommand(gesture) {
  console.log("执行手势命令:", gesture);

  switch (gesture) {
    case "thumbs_up":
      if (!deviceState.led) {
        toggleLED();
      }
      showMessage("手势命令: 开启LED", "success");
      break;
    case "thumbs_down":
      if (deviceState.led) {
        toggleLED();
      }
      showMessage("手势命令: 关闭LED", "success");
      break;
    case "open_palm":
      refreshData();
      showMessage("手势命令: 刷新数据", "success");
      break;
    default:
      showMessage("未识别的手势: " + gesture, "warning");
  }
}

function executeMotionCommand(motion) {
  console.log("执行动作命令:", motion);

  switch (motion) {
    case "shake":
      refreshData();
      showMessage("动作命令: 摇晃刷新数据", "success");
      break;
    case "tilt_left":
      if (deviceState.led) {
        toggleLED();
      }
      showMessage("动作命令: 左倾关闭LED", "success");
      break;
    case "tilt_right":
      if (!deviceState.led) {
        toggleLED();
      }
      showMessage("动作命令: 右倾开启LED", "success");
      break;
    default:
      showMessage("未识别的动作: " + motion, "warning");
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
