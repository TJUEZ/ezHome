// 手势训练模块
class GestureTraining {
    constructor() {
        this.isRecording = false;
        this.recordedSamples = [];
        this.currentGesture = null;
        this.trainingVideo = null;
        this.trainingCanvas = null;
        this.trainingCtx = null;
        this.camera = null;
        this.hands = null;
        this.recordingTimer = null;
        this.sampleCount = 0;
        this.maxSamples = 10; // 每个手势录制10个样本
        
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        this.modal = document.getElementById('gestureTrainingModal');
        this.trainingVideo = document.getElementById('trainingVideo');
        this.trainingCanvas = document.getElementById('trainingCanvas');
        this.progressFill = document.querySelector('.progress-fill');
        this.progressText = document.querySelector('.recording-progress span');
        this.recordButton = document.querySelector('.record-button');
        this.finishButton = document.querySelector('.finish-button');
        
        if (this.trainingCanvas) {
            this.trainingCtx = this.trainingCanvas.getContext('2d');
        }
    }

    bindEvents() {
        // 关闭模态框
        const closeBtn = document.querySelector('.close');
        if (closeBtn) {
            closeBtn.onclick = () => this.closeModal();
        }

        // 点击模态框外部关闭
        if (this.modal) {
            this.modal.onclick = (event) => {
                if (event.target === this.modal) {
                    this.closeModal();
                }
            };
        }

        // 手势选择事件
        const gestureOptions = document.querySelectorAll('.gesture-option');
        gestureOptions.forEach(option => {
            option.onclick = () => this.selectGesture(option.dataset.gesture);
        });

        // 录制按钮事件
        if (this.recordButton) {
            this.recordButton.onclick = () => this.toggleRecording();
        }

        // 完成训练按钮事件
        if (this.finishButton) {
            this.finishButton.onclick = () => this.finishTraining();
        }
    }

    async openModal() {
        if (this.modal) {
            this.modal.style.display = 'block';
            this.resetTraining();
            await this.initializeCamera();
        }
    }

    closeModal() {
        if (this.modal) {
            this.modal.style.display = 'none';
            this.stopCamera();
            this.resetTraining();
        }
    }

    async initializeCamera() {
        try {
            // 检查MediaPipe是否加载
            if (typeof window.Hands === 'undefined') {
                throw new Error('MediaPipe Hands未加载');
            }

            // 获取摄像头权限
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user'
                }
            });

            if (this.trainingVideo) {
                this.trainingVideo.srcObject = stream;
                await new Promise((resolve) => {
                    this.trainingVideo.onloadedmetadata = resolve;
                });
                await this.trainingVideo.play();
            }

            // 初始化MediaPipe Hands
            this.hands = new window.Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                }
            });

            this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });

            this.hands.onResults((results) => this.onResults(results));

            // 初始化摄像头
            if (typeof window.Camera !== 'undefined') {
                this.camera = new window.Camera(this.trainingVideo, {
                    onFrame: async () => {
                        if (this.hands) {
                            await this.hands.send({ image: this.trainingVideo });
                        }
                    },
                    width: 640,
                    height: 480
                });
                await this.camera.start();
            }

            console.log('训练摄像头初始化成功');
        } catch (error) {
            console.error('训练摄像头初始化失败:', error);
            alert('摄像头初始化失败，请检查摄像头权限');
        }
    }

    stopCamera() {
        if (this.camera) {
            this.camera.stop();
            this.camera = null;
        }

        if (this.trainingVideo && this.trainingVideo.srcObject) {
            const tracks = this.trainingVideo.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            this.trainingVideo.srcObject = null;
        }

        if (this.hands) {
            this.hands.close();
            this.hands = null;
        }
    }

    onResults(results) {
        if (!this.trainingCanvas || !this.trainingCtx) return;

        // 设置Canvas尺寸
        this.trainingCanvas.width = this.trainingVideo.videoWidth || 640;
        this.trainingCanvas.height = this.trainingVideo.videoHeight || 480;

        // 清除画布
        this.trainingCtx.clearRect(0, 0, this.trainingCanvas.width, this.trainingCanvas.height);

        // 绘制视频帧
        this.trainingCtx.drawImage(this.trainingVideo, 0, 0, this.trainingCanvas.width, this.trainingCanvas.height);

        // 绘制手部关键点
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            for (const landmarks of results.multiHandLandmarks) {
                // 绘制连接线
                if (typeof window.drawConnectors !== 'undefined' && typeof window.HAND_CONNECTIONS !== 'undefined') {
                    window.drawConnectors(this.trainingCtx, landmarks, window.HAND_CONNECTIONS, {
                        color: '#00FF00',
                        lineWidth: 2
                    });
                }

                // 绘制关键点
                if (typeof window.drawLandmarks !== 'undefined') {
                    window.drawLandmarks(this.trainingCtx, landmarks, {
                        color: '#FF0000',
                        lineWidth: 1,
                        radius: 3
                    });
                }
            }

            // 如果正在录制，保存手势数据
            if (this.isRecording && this.currentGesture) {
                this.recordGestureSample(results.multiHandLandmarks[0]);
            }
        } else {
            // 显示提示信息
            this.trainingCtx.fillStyle = 'white';
            this.trainingCtx.strokeStyle = 'black';
            this.trainingCtx.lineWidth = 2;
            this.trainingCtx.font = '24px Arial';
            this.trainingCtx.textAlign = 'center';
            
            const text = '请将手放在摄像头前';
            const x = this.trainingCanvas.width / 2;
            const y = this.trainingCanvas.height / 2;
            
            this.trainingCtx.strokeText(text, x, y);
            this.trainingCtx.fillText(text, x, y);
        }
    }

    selectGesture(gestureType) {
        this.currentGesture = gestureType;
        this.resetRecording();
        
        // 隐藏手势选择，显示录制区域
        document.getElementById('gestureSelection').style.display = 'none';
        document.getElementById('gestureRecording').style.display = 'block';
        
        // 更新标题
        const gestureNames = {
            'thumbs_up': '竖起拇指',
            'thumbs_down': '向下拇指',
            'open_palm': '张开手掌'
        };
        
        document.querySelector('#gestureRecording h3').textContent = 
            `正在训练: ${gestureNames[gestureType] || gestureType}`;
    }

    resetRecording() {
        this.sampleCount = 0;
        this.recordedSamples = [];
        this.updateProgress();
        
        if (this.recordButton) {
            this.recordButton.textContent = '🎥 开始录制';
            this.recordButton.classList.remove('recording');
        }
        
        if (this.finishButton) {
            this.finishButton.style.display = 'none';
        }
    }

    toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            this.startRecording();
        }
    }

    startRecording() {
        if (!this.currentGesture) {
            alert('请先选择要训练的手势');
            return;
        }

        if (this.sampleCount >= this.maxSamples) {
            alert('已完成所有样本录制');
            return;
        }

        this.isRecording = true;
        this.recordButton.textContent = '⏹️ 停止录制';
        this.recordButton.classList.add('recording');
        
        console.log(`开始录制手势: ${this.currentGesture}`);
    }

    stopRecording() {
        this.isRecording = false;
        this.recordButton.textContent = '🎥 开始录制';
        this.recordButton.classList.remove('recording');
        
        console.log(`停止录制手势: ${this.currentGesture}`);
    }

    recordGestureSample(landmarks) {
        if (!this.isRecording || this.sampleCount >= this.maxSamples) {
            return;
        }

        // 保存手势样本数据
        const sample = {
            gesture: this.currentGesture,
            landmarks: landmarks.map(point => ({ x: point.x, y: point.y, z: point.z })),
            timestamp: Date.now()
        };

        this.recordedSamples.push(sample);
        this.sampleCount++;
        
        console.log(`录制样本 ${this.sampleCount}/${this.maxSamples}:`, sample);
        
        this.updateProgress();
        
        // 自动停止录制当前样本
        this.stopRecording();
        
        // 检查是否完成所有样本
        if (this.sampleCount >= this.maxSamples) {
            this.recordButton.style.display = 'none';
            this.finishButton.style.display = 'inline-flex';
            alert('样本录制完成！点击"完成训练"保存数据。');
        }
    }

    updateProgress() {
        const progress = (this.sampleCount / this.maxSamples) * 100;
        
        if (this.progressFill) {
            this.progressFill.style.width = `${progress}%`;
        }
        
        if (this.progressText) {
            this.progressText.textContent = `录制进度: ${this.sampleCount}/${this.maxSamples} 个样本`;
        }
    }

    finishTraining() {
        if (this.recordedSamples.length === 0) {
            alert('没有录制任何样本数据');
            return;
        }

        // 保存训练数据到本地存储
        this.saveTrainingData();
        
        // 更新手势识别模型
        this.updateGestureModel();
        
        alert(`手势"${this.currentGesture}"训练完成！共录制 ${this.recordedSamples.length} 个样本。`);
        
        // 返回手势选择界面
        this.backToSelection();
    }

    saveTrainingData() {
        try {
            // 获取现有的训练数据
            const existingData = JSON.parse(localStorage.getItem('gestureTrainingData') || '{}');
            
            // 添加新的训练数据
            if (!existingData[this.currentGesture]) {
                existingData[this.currentGesture] = [];
            }
            
            existingData[this.currentGesture] = existingData[this.currentGesture].concat(this.recordedSamples);
            
            // 保存到本地存储
            localStorage.setItem('gestureTrainingData', JSON.stringify(existingData));
            
            console.log('训练数据已保存:', existingData);
        } catch (error) {
            console.error('保存训练数据失败:', error);
            alert('保存训练数据失败');
        }
    }

    updateGestureModel() {
        // 通知主手势识别模块更新模型
        if (window.GestureRecognition && typeof window.GestureRecognition.updateModel === 'function') {
            window.GestureRecognition.updateModel();
        }
    }

    backToSelection() {
        document.getElementById('gestureRecording').style.display = 'none';
        document.getElementById('gestureSelection').style.display = 'block';
        this.resetTraining();
    }

    resetTraining() {
        this.currentGesture = null;
        this.isRecording = false;
        this.recordedSamples = [];
        this.sampleCount = 0;
        
        if (this.recordButton) {
            this.recordButton.style.display = 'inline-flex';
            this.recordButton.textContent = '🎥 开始录制';
            this.recordButton.classList.remove('recording');
        }
        
        if (this.finishButton) {
            this.finishButton.style.display = 'none';
        }
        
        this.updateProgress();
    }

    // 获取训练数据统计
    getTrainingStats() {
        try {
            const data = JSON.parse(localStorage.getItem('gestureTrainingData') || '{}');
            const stats = {};
            
            for (const [gesture, samples] of Object.entries(data)) {
                stats[gesture] = samples.length;
            }
            
            return stats;
        } catch (error) {
            console.error('获取训练统计失败:', error);
            return {};
        }
    }

    // 清除训练数据
    clearTrainingData(gestureType = null) {
        try {
            if (gestureType) {
                // 清除特定手势的训练数据
                const data = JSON.parse(localStorage.getItem('gestureTrainingData') || '{}');
                delete data[gestureType];
                localStorage.setItem('gestureTrainingData', JSON.stringify(data));
            } else {
                // 清除所有训练数据
                localStorage.removeItem('gestureTrainingData');
            }
            
            console.log('训练数据已清除');
        } catch (error) {
            console.error('清除训练数据失败:', error);
        }
    }
}

// 全局函数
function openGestureTraining() {
    if (!window.gestureTraining) {
        window.gestureTraining = new GestureTraining();
    }
    window.gestureTraining.openModal();
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    window.gestureTraining = new GestureTraining();
});

// 导出到全局
window.GestureTraining = GestureTraining;
window.openGestureTraining = openGestureTraining;