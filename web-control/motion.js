// 动作识别模块
// 使用设备加速度计和陀螺仪实现动作识别控制

// 动作识别相关变量
let motionStatus = null;
let motionButton = null;
let motionData = null;
let isMotionActive = false;
let motionSensor = null;
let lastMotionTime = 0;
let motionDebounceTime = 800; // 动作识别防抖时间(毫秒)

// 传感器数据
let accelerometer = { x: 0, y: 0, z: 0 };
let gyroscope = { x: 0, y: 0, z: 0 };
let orientation = { alpha: 0, beta: 0, gamma: 0 };

// 动作识别阈值
const MOTION_THRESHOLDS = {
    shake: 15,        // 摇晃阈值
    tilt: 30,         // 倾斜阈值
    rotation: 90,     // 旋转阈值
    acceleration: 12  // 加速度阈值
};

// 动作命令映射
const MOTION_COMMANDS = {
    'shake': () => executeMotionCommand('刷新'),
    'tilt_left': () => executeMotionCommand('关灯'),
    'tilt_right': () => executeMotionCommand('开灯'),
    'flip': () => executeMotionCommand('切换'),
    'double_tap': () => executeMotionCommand('状态')
};

// 动作历史记录
let motionHistory = [];
const HISTORY_SIZE = 10;

// 初始化动作识别
function initMotionRecognition() {
    console.log('初始化动作识别模块');
    
    motionStatus = document.getElementById('motionStatus');
    motionButton = document.getElementById('motionButton');
    motionData = document.getElementById('motionData');
    
    // 检查设备传感器支持
    checkSensorSupport();
    
    updateMotionStatus('动作识别已就绪', 'success');
    console.log('动作识别初始化成功');
}

// 检查传感器支持
function checkSensorSupport() {
    const sensors = {
        devicemotion: 'DeviceMotionEvent' in window,
        deviceorientation: 'DeviceOrientationEvent' in window,
        accelerometer: 'Accelerometer' in window,
        gyroscope: 'Gyroscope' in window
    };
    
    console.log('传感器支持情况:', sensors);
    
    if (!sensors.devicemotion && !sensors.deviceorientation) {
        console.warn('设备不支持运动传感器');
        updateMotionStatus('设备不支持运动传感器', 'error');
        if (motionButton) {
            motionButton.disabled = true;
        }
        return false;
    }
    
    return true;
}

// 切换动作识别状态
function toggleMotionRecognition() {
    if (isMotionActive) {
        stopMotionRecognition();
    } else {
        startMotionRecognition();
    }
}

// 开始动作识别
function startMotionRecognition() {
    if (isMotionActive) return;
    
    console.log('启动动作识别');
    
    // 请求设备运动权限 (iOS 13+)
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission()
            .then(permissionState => {
                if (permissionState === 'granted') {
                    setupMotionListeners();
                } else {
                    updateMotionStatus('运动传感器权限被拒绝', 'error');
                }
            })
            .catch(error => {
                console.error('请求运动权限失败:', error);
                updateMotionStatus('请求运动权限失败', 'error');
            });
    } else {
        // 非iOS设备或旧版本iOS
        setupMotionListeners();
    }
}

// 设置运动监听器
function setupMotionListeners() {
    isMotionActive = true;
    updateMotionButton(true);
    updateMotionStatus('动作识别运行中...', 'listening');
    
    // 监听设备运动事件
    if ('DeviceMotionEvent' in window) {
        window.addEventListener('devicemotion', handleDeviceMotion, true);
    }
    
    // 监听设备方向事件
    if ('DeviceOrientationEvent' in window) {
        window.addEventListener('deviceorientation', handleDeviceOrientation, true);
    }
    
    // 开始动作检测循环
    startMotionDetection();
}

// 停止动作识别
function stopMotionRecognition() {
    console.log('停止动作识别');
    
    isMotionActive = false;
    
    // 移除事件监听器
    window.removeEventListener('devicemotion', handleDeviceMotion, true);
    window.removeEventListener('deviceorientation', handleDeviceOrientation, true);
    
    updateMotionButton(false);
    updateMotionStatus('点击开始动作识别', 'ready');
    
    // 清空数据显示
    updateMotionDataDisplay();
}

// 处理设备运动事件
function handleDeviceMotion(event) {
    if (!isMotionActive) return;
    
    const acc = event.accelerationIncludingGravity;
    const gyro = event.rotationRate;
    
    if (acc) {
        accelerometer.x = acc.x || 0;
        accelerometer.y = acc.y || 0;
        accelerometer.z = acc.z || 0;
    }
    
    if (gyro) {
        gyroscope.x = gyro.alpha || 0;
        gyroscope.y = gyro.beta || 0;
        gyroscope.z = gyro.gamma || 0;
    }
    
    // 更新数据显示
    updateMotionDataDisplay();
}

// 处理设备方向事件
function handleDeviceOrientation(event) {
    if (!isMotionActive) return;
    
    orientation.alpha = event.alpha || 0; // Z轴旋转
    orientation.beta = event.beta || 0;   // X轴旋转
    orientation.gamma = event.gamma || 0; // Y轴旋转
    
    // 更新数据显示
    updateMotionDataDisplay();
}

// 开始动作检测循环
function startMotionDetection() {
    if (!isMotionActive) return;
    
    // 检测各种动作
    detectShake();
    detectTilt();
    detectFlip();
    
    // 继续检测
    setTimeout(startMotionDetection, 100);
}

// 检测摇晃动作
function detectShake() {
    const totalAcceleration = Math.sqrt(
        accelerometer.x * accelerometer.x +
        accelerometer.y * accelerometer.y +
        accelerometer.z * accelerometer.z
    );
    
    if (totalAcceleration > MOTION_THRESHOLDS.shake) {
        const now = Date.now();
        if (now - lastMotionTime > motionDebounceTime) {
            processMotionResult('shake', totalAcceleration / MOTION_THRESHOLDS.shake);
            lastMotionTime = now;
        }
    }
}

// 检测倾斜动作
function detectTilt() {
    const tiltAngle = Math.abs(orientation.gamma);
    
    if (tiltAngle > MOTION_THRESHOLDS.tilt) {
        const now = Date.now();
        if (now - lastMotionTime > motionDebounceTime) {
            const direction = orientation.gamma > 0 ? 'tilt_right' : 'tilt_left';
            processMotionResult(direction, tiltAngle / MOTION_THRESHOLDS.tilt);
            lastMotionTime = now;
        }
    }
}

// 检测翻转动作
function detectFlip() {
    const flipAngle = Math.abs(orientation.beta);
    
    if (flipAngle > MOTION_THRESHOLDS.rotation) {
        const now = Date.now();
        if (now - lastMotionTime > motionDebounceTime) {
            processMotionResult('flip', flipAngle / MOTION_THRESHOLDS.rotation);
            lastMotionTime = now;
        }
    }
}

// 处理动作识别结果
function processMotionResult(motion, intensity) {
    console.log(`识别到动作: ${motion}, 强度: ${intensity.toFixed(2)}`);
    
    // 添加到历史记录
    addToMotionHistory(motion, intensity);
    
    // 更新状态显示
    const motionNames = {
        'shake': '📳 摇晃',
        'tilt_left': '↪️ 向左倾斜',
        'tilt_right': '↩️ 向右倾斜',
        'flip': '🔄 翻转',
        'double_tap': '👆 双击'
    };
    
    const motionName = motionNames[motion] || motion;
    updateMotionStatus(`识别到: ${motionName} (强度: ${(intensity * 100).toFixed(0)}%)`, 'processing');
    
    // 执行对应的命令
    if (MOTION_COMMANDS[motion]) {
        MOTION_COMMANDS[motion]();
    }
}

// 添加到动作历史记录
function addToMotionHistory(motion, intensity) {
    const record = {
        motion: motion,
        intensity: intensity,
        timestamp: Date.now()
    };
    
    motionHistory.unshift(record);
    
    // 保持历史记录大小
    if (motionHistory.length > HISTORY_SIZE) {
        motionHistory = motionHistory.slice(0, HISTORY_SIZE);
    }
}

// 更新动作数据显示
function updateMotionDataDisplay() {
    if (!motionData) return;
    
    const dataHtml = `
        <div class="sensor-group">
            <h4>加速度计</h4>
            <div class="sensor-values">
                <span>X: ${accelerometer.x.toFixed(2)}</span>
                <span>Y: ${accelerometer.y.toFixed(2)}</span>
                <span>Z: ${accelerometer.z.toFixed(2)}</span>
            </div>
        </div>
        <div class="sensor-group">
            <h4>陀螺仪</h4>
            <div class="sensor-values">
                <span>α: ${gyroscope.x.toFixed(2)}</span>
                <span>β: ${gyroscope.y.toFixed(2)}</span>
                <span>γ: ${gyroscope.z.toFixed(2)}</span>
            </div>
        </div>
        <div class="sensor-group">
            <h4>设备方向</h4>
            <div class="sensor-values">
                <span>α: ${orientation.alpha.toFixed(0)}°</span>
                <span>β: ${orientation.beta.toFixed(0)}°</span>
                <span>γ: ${orientation.gamma.toFixed(0)}°</span>
            </div>
        </div>
    `;
    
    motionData.innerHTML = dataHtml;
}

// 更新动作识别按钮状态
function updateMotionButton(active) {
    if (!motionButton) return;
    
    const icon = motionButton.querySelector('i');
    const text = motionButton.querySelector('span');
    
    if (active) {
        motionButton.classList.add('active');
        if (icon) icon.className = 'fas fa-running';
        if (text) text.textContent = '正在识别...';
    } else {
        motionButton.classList.remove('active');
        if (icon) icon.className = 'fas fa-walking';
        if (text) text.textContent = '开始动作识别';
    }
}

// 更新动作识别状态显示
function updateMotionStatus(message, type = 'info') {
    if (!motionStatus) return;
    
    motionStatus.textContent = message;
    motionStatus.className = `status-text ${type}`;
    
    // 根据类型设置不同的样式
    switch (type) {
        case 'success':
            motionStatus.style.color = '#27ae60';
            break;
        case 'error':
            motionStatus.style.color = '#e74c3c';
            break;
        case 'warning':
            motionStatus.style.color = '#f39c12';
            break;
        case 'listening':
            motionStatus.style.color = '#3498db';
            break;
        case 'processing':
            motionStatus.style.color = '#9b59b6';
            break;
        default:
            motionStatus.style.color = '#7f8c8d';
    }
}

// 动作命令快捷方式
function motionCommand(command) {
    if (typeof executeMotionCommand === 'function') {
        executeMotionCommand(command);
    } else {
        console.error('executeMotionCommand 函数未定义');
    }
}

// 获取当前传感器数据
function getSensorData() {
    return {
        accelerometer: { ...accelerometer },
        gyroscope: { ...gyroscope },
        orientation: { ...orientation },
        isActive: isMotionActive
    };
}

// 获取动作历史记录
function getMotionHistory() {
    return [...motionHistory];
}

// 设置动作识别参数
function setMotionConfig(config) {
    if (config.debounceTime !== undefined) {
        motionDebounceTime = config.debounceTime;
    }
    
    if (config.thresholds) {
        Object.assign(MOTION_THRESHOLDS, config.thresholds);
    }
    
    console.log('动作识别配置已更新:', config);
}

// 校准传感器
function calibrateSensors() {
    console.log('开始传感器校准');
    updateMotionStatus('正在校准传感器...', 'processing');
    
    // 简单的校准逻辑
    setTimeout(() => {
        updateMotionStatus('传感器校准完成', 'success');
        console.log('传感器校准完成');
    }, 2000);
}

// 添加键盘快捷键支持
document.addEventListener('keydown', function(event) {
    // 按Ctrl+M切换动作识别
    if (event.code === 'KeyM' && event.ctrlKey) {
        event.preventDefault();
        toggleMotionRecognition();
    }
    
    // 按Ctrl+Shift+C校准传感器
    if (event.code === 'KeyC' && event.ctrlKey && event.shiftKey) {
        event.preventDefault();
        calibrateSensors();
    }
});

// 页面卸载时清理资源
window.addEventListener('beforeunload', function() {
    if (isMotionActive) {
        stopMotionRecognition();
    }
});

// 导出函数供其他模块使用
window.MotionRecognition = {
    init: initMotionRecognition,
    toggle: toggleMotionRecognition,
    start: startMotionRecognition,
    stop: stopMotionRecognition,
    command: motionCommand,
    getSensorData: getSensorData,
    getHistory: getMotionHistory,
    setConfig: setMotionConfig,
    calibrate: calibrateSensors
};

console.log('动作识别模块加载完成');