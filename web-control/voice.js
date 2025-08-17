// 语音控制模块
// 使用Web Speech API实现语音识别和语音合成

// 语音识别相关变量
let recognition = null;
let isVoiceActive = false;
let voiceButton = null;
let voiceStatus = null;
let speechSynthesis = window.speechSynthesis;

// 语音命令映射
const VOICE_COMMANDS = {
    // LED控制命令
    '开灯': () => executeVoiceCommand('开灯'),
    '打开灯': () => executeVoiceCommand('开灯'),
    '开启LED': () => executeVoiceCommand('开灯'),
    '关灯': () => executeVoiceCommand('关灯'),
    '关闭灯': () => executeVoiceCommand('关灯'),
    '关闭LED': () => executeVoiceCommand('关灯'),
    
    // 数据刷新命令
    '刷新': () => executeVoiceCommand('刷新'),
    '更新数据': () => executeVoiceCommand('刷新'),
    '刷新数据': () => executeVoiceCommand('刷新'),
    
    // 英文命令支持
    'turn on': () => executeVoiceCommand('turn on'),
    'turn off': () => executeVoiceCommand('turn off'),
    'refresh': () => executeVoiceCommand('refresh'),
    'update': () => executeVoiceCommand('refresh')
};

// 初始化语音控制 - 已由智能控制管理器接管
// 保留此函数以兼容旧代码，但实际功能已迁移
function initVoiceControl() {
    console.log('语音控制初始化已由智能控制管理器接管');
    
    voiceButton = document.getElementById('voiceButton');
    voiceStatus = document.getElementById('voiceStatus');
    
    // 更新UI元素引用
    if (voiceButton) {
        voiceButton.disabled = false;
    }
    
    updateVoiceStatus('语音控制由智能管理器统一管理', 'info');
}

// 设置语音识别事件
function setupVoiceEvents() {
    if (!recognition) return;
    
    // 开始识别
    recognition.onstart = function() {
        console.log('语音识别开始');
        isVoiceActive = true;
        updateVoiceButton(true);
        updateVoiceStatus('正在听取语音命令...', 'listening');
    };
    
    // 识别结果
    recognition.onresult = function(event) {
        const result = event.results[0][0].transcript.trim();
        const confidence = event.results[0][0].confidence;
        console.log('识别结果:', result, '置信度:', confidence);
        
        updateVoiceStatus(`识别到: "${result}"`, 'processing');
        
        // 处理语音命令
        processVoiceCommand(result);
        
        // 语音反馈
        speakText(`收到命令: ${result}`);
    };
    
    // 识别错误
    recognition.onerror = function(event) {
        console.error('语音识别错误:', event.error, event);
        
        let errorMessage = '语音识别出错';
        let suggestion = '';
        
        switch (event.error) {
            case 'no-speech':
                errorMessage = '未检测到语音';
                suggestion = '请确保麦克风正常工作并重试';
                break;
            case 'audio-capture':
                errorMessage = '无法访问麦克风';
                suggestion = '请检查麦克风设备';
                break;
            case 'not-allowed':
                errorMessage = '麦克风权限被拒绝';
                suggestion = '请允许麦克风权限并刷新页面';
                break;
            case 'network':
                errorMessage = '网络错误';
                suggestion = '请检查网络连接或尝试刷新页面';
                break;
            case 'service-not-allowed':
                errorMessage = '语音服务不可用';
                suggestion = '请使用支持语音识别的浏览器';
                break;
            case 'aborted':
                errorMessage = '语音识别被中断';
                suggestion = '请重新开始语音识别';
                break;
            default:
                errorMessage = `语音识别错误: ${event.error}`;
                suggestion = '请重试或检查浏览器设置';
        }
        
        updateVoiceStatus(`${errorMessage} - ${suggestion}`, 'error');
        
        // 显示详细错误信息
        if (window.showMessage) {
            window.showMessage(`${errorMessage}: ${suggestion}`, 'error');
        }
        
        stopVoiceRecognition();
    };
    
    // 识别结束
    recognition.onend = function() {
        console.log('语音识别结束');
        stopVoiceRecognition();
    };
}

// 处理语音命令
function processVoiceCommand(command) {
    const lowerCommand = command.toLowerCase();
    
    // 查找匹配的命令
    let commandFound = false;
    
    for (const [key, action] of Object.entries(VOICE_COMMANDS)) {
        if (lowerCommand.includes(key.toLowerCase())) {
            action();
            commandFound = true;
            break;
        }
    }
    
    if (!commandFound) {
        console.log('未识别的语音命令:', command);
        updateVoiceStatus(`未识别的命令: "${command}"`, 'warning');
        speakText('抱歉，我不理解这个命令');
    }
}

// 语音合成 - 文字转语音
function speakText(text) {
    if (!speechSynthesis) {
        console.warn('浏览器不支持语音合成');
        return;
    }
    
    // 停止当前播放的语音
    speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 1.0; // 语速
    utterance.pitch = 1.0; // 音调
    utterance.volume = 0.8; // 音量
    
    utterance.onstart = function() {
        console.log('开始语音播放:', text);
    };
    
    utterance.onend = function() {
        console.log('语音播放结束');
    };
    
    utterance.onerror = function(event) {
        console.error('语音播放错误:', event.error);
    };
    
    speechSynthesis.speak(utterance);
}

// 切换语音控制状态 - 现在通过智能控制管理器
function toggleVoiceControl() {
    if (window.SmartControlManager) {
        const status = window.SmartControlManager.getStatus();
        
        if (!status.initialized) {
            updateVoiceStatus('智能控制管理器未初始化', 'error');
            if (window.showMessage) {
                window.showMessage('智能控制系统正在初始化，请稍候', 'info');
            }
            return;
        }
        
        if (status.active.voice) {
            updateVoiceStatus('语音识别由智能管理器自动管理', 'info');
            if (window.showMessage) {
                window.showMessage('语音识别已自动启动，无需手动控制', 'info');
            }
        } else {
            updateVoiceStatus('正在启动语音识别...', 'info');
            window.SmartControlManager.startRecognition('voice');
        }
    } else {
        updateVoiceStatus('智能控制管理器不可用', 'error');
        if (window.showMessage) {
            window.showMessage('智能控制系统不可用，请刷新页面', 'error');
        }
    }
}

// 开始语音识别
function startVoiceRecognition() {
    if (!recognition || isVoiceActive) return;
    
    // 请求麦克风权限
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(function(stream) {
                console.log('麦克风权限获取成功');
                // 停止流以释放资源
                stream.getTracks().forEach(track => track.stop());
                
                try {
                    recognition.start();
                    console.log('启动语音识别');
                    updateVoiceStatus('正在启动语音识别...', 'info');
                } catch (error) {
                    console.error('启动语音识别失败:', error);
                    updateVoiceStatus('启动语音识别失败: ' + error.message, 'error');
                }
            })
            .catch(function(error) {
                console.error('麦克风权限获取失败:', error);
                updateVoiceStatus('麦克风权限被拒绝，请允许麦克风访问', 'error');
                if (window.showMessage) {
                    window.showMessage('请允许麦克风权限以使用语音控制功能', 'error');
                }
            });
    } else {
        // 直接尝试启动语音识别
        try {
            recognition.start();
            console.log('启动语音识别');
            updateVoiceStatus('正在启动语音识别...', 'info');
        } catch (error) {
            console.error('启动语音识别失败:', error);
            updateVoiceStatus('启动语音识别失败: ' + error.message, 'error');
        }
    }
}

// 停止语音识别
function stopVoiceRecognition() {
    if (recognition && isVoiceActive) {
        recognition.stop();
    }
    
    isVoiceActive = false;
    updateVoiceButton(false);
    
    setTimeout(() => {
        updateVoiceStatus('点击开始语音控制', 'ready');
    }, 2000);
}

// 更新语音按钮状态
function updateVoiceButton(active) {
    if (!voiceButton) return;
    
    const icon = voiceButton.querySelector('i');
    const text = voiceButton.querySelector('span');
    
    if (active) {
        voiceButton.classList.add('active');
        if (icon) icon.className = 'fas fa-microphone';
        if (text) text.textContent = '正在识别...';
    } else {
        voiceButton.classList.remove('active');
        if (icon) icon.className = 'fas fa-microphone-slash';
        if (text) text.textContent = '开始语音识别';
    }
}

// 更新语音状态显示
function updateVoiceStatus(message, type = 'info') {
    if (!voiceStatus) return;
    
    voiceStatus.textContent = message;
    voiceStatus.className = `status-text ${type}`;
    
    // 根据类型设置不同的样式
    switch (type) {
        case 'success':
            voiceStatus.style.color = '#27ae60';
            break;
        case 'error':
            voiceStatus.style.color = '#e74c3c';
            break;
        case 'warning':
            voiceStatus.style.color = '#f39c12';
            break;
        case 'listening':
            voiceStatus.style.color = '#3498db';
            break;
        case 'processing':
            voiceStatus.style.color = '#9b59b6';
            break;
        default:
            voiceStatus.style.color = '#7f8c8d';
    }
}

// 语音命令快捷方式
function voiceCommand(command) {
    if (typeof executeVoiceCommand === 'function') {
        executeVoiceCommand(command);
    } else {
        console.error('executeVoiceCommand 函数未定义');
    }
}

// 添加键盘快捷键支持
document.addEventListener('keydown', function(event) {
    // 按住空格键开始语音识别
    if (event.code === 'Space' && event.ctrlKey) {
        event.preventDefault();
        if (!isVoiceActive) {
            startVoiceRecognition();
        }
    }
    
    // 按ESC键停止语音识别
    if (event.code === 'Escape' && isVoiceActive) {
        event.preventDefault();
        stopVoiceRecognition();
    }
});

// 页面卸载时清理资源
window.addEventListener('beforeunload', function() {
    if (recognition && isVoiceActive) {
        recognition.stop();
    }
    if (speechSynthesis) {
        speechSynthesis.cancel();
    }
});

// 导出函数供其他模块使用
window.VoiceControl = {
    init: initVoiceControl,
    toggle: toggleVoiceControl,
    start: startVoiceRecognition,
    stop: stopVoiceRecognition,
    speak: speakText,
    command: voiceCommand
};

console.log('语音控制模块加载完成');