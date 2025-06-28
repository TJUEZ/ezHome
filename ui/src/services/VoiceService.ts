// 后台语音监听服务
class VoiceService {
  private recognition: SpeechRecognition | null = null;
  private isListening = false;
  private isWakeWordActive = false;
  private onControlDevice: ((deviceId: string, action: string, value?: any) => void) | null = null;
  private onDebugUpdate: ((debugInfo: any) => void) | null = null;
  private devices: any[] = [];
  private rooms: any[] = [];
  private wakeWordTimeout: NodeJS.Timeout | null = null;
  private commandTimeout: NodeJS.Timeout | null = null;
  private currentTranscript = '';
  private lastCommand = '';

  constructor() {
    this.initializeSpeechRecognition();
    this.requestMicrophonePermission();
  }

  // 更新调试信息，公开方法以便外部调用
  public updateDebugInfo() {
    if (this.onDebugUpdate) {
      let status = '待机中';
      if (this.isWakeWordActive) {
        status = '正在监听';
      } else if (this.isListening) {
        status = '正在监听';
      }
      
      const transcript = this.currentTranscript || '';
      const command = this.lastCommand || '';
      let state = '未启动';
      
      if (this.isWakeWordActive) {
        state = '等待唤醒词';
      } else if (this.isListening) {
        state = '等待指令';
      }
      
      this.onDebugUpdate({
        status,
        transcript,
        command,
        state
      });
    }
  }

  private initializeSpeechRecognition() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.warn('浏览器不支持语音识别');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'zh-CN';
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      console.log('后台语音识别已启动');
      this.updateDebugInfo();
    };

    this.recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      // 更新当前转录文本用于调试显示
      this.currentTranscript = finalTranscript || interimTranscript;
      this.updateDebugInfo();
      
      if (finalTranscript) {
        this.handleSpeechResult(finalTranscript);
      }
    };

    this.recognition.onerror = (event) => {
      console.error('语音识别错误:', event.error);
      
      // 重新启动识别
      setTimeout(() => {
        if (this.isWakeWordActive || this.isListening) {
          this.startListening();
        }
      }, 1000);
    };

    this.recognition.onend = () => {
      console.log('语音识别结束');
      
      // 如果还在监听状态，重新启动
      if (this.isWakeWordActive || this.isListening) {
        setTimeout(() => {
          this.startListening();
        }, 100);
      }
    };
  }

  private handleSpeechResult(transcript: string) {
    console.log('语音识别结果:', transcript);
    
    // 检测唤醒词
    if (this.isWakeWordActive && transcript.includes('小爱同学')) {
      this.handleWakeWordDetected();
      return;
    }
    
    // 处理语音命令
    if (this.isListening) {
      this.handleVoiceCommand(transcript);
    }
  }

  private handleWakeWordDetected() {
    console.log('检测到唤醒词: 小爱同学');
    this.isWakeWordActive = false;
    this.isListening = true;
    this.lastCommand = '检测到唤醒词: 小爱同学';
    this.updateDebugInfo();
    
    // 设置命令超时
    if (this.commandTimeout) {
      clearTimeout(this.commandTimeout);
    }
    
    this.commandTimeout = setTimeout(() => {
      this.isListening = false;
      this.isWakeWordActive = true;
      this.lastCommand = '命令超时，返回待机';
      console.log('语音命令超时，返回唤醒词监听状态');
      this.updateDebugInfo();
    }, 5000); // 5秒超时
  }

  private handleVoiceCommand(command: string) {
    console.log('处理语音命令:', command);
    
    const parsedCommand = this.parseVoiceCommand(command);
    if (parsedCommand && this.onControlDevice) {
      this.executeCommand(parsedCommand);
      this.lastCommand = `执行成功: ${command}`;
      console.log('语音命令执行完成');
    } else {
      this.lastCommand = `无法理解: ${command}`;
      console.log('无法理解语音指令');
    }
    
    this.updateDebugInfo();
    
    // 重置到唤醒词监听状态
    setTimeout(() => {
      this.isListening = false;
      this.isWakeWordActive = true;
      this.updateDebugInfo();
    }, 2000);
  }

  private parseVoiceCommand(command: string): any {
    const cmd = command.toLowerCase().replace(/[，。！？]/g, '');
    
    // 设备名称映射
    const deviceMap: { [key: string]: string[] } = {
      '灯': ['灯', '电灯', '照明', '台灯', '吊灯'],
      '空调': ['空调', '冷气', '暖气'],
      '风扇': ['风扇', '电扇'],
      '窗帘': ['窗帘', '百叶窗'],
      '插座': ['插座', '电源']
    };
    
    // 房间名称映射
    const roomMap: { [key: string]: string[] } = {
      '客厅': ['客厅', '大厅', '起居室'],
      '卧室': ['卧室', '睡房', '房间'],
      '厨房': ['厨房', '灶台'],
      '卫生间': ['卫生间', '厕所', '洗手间'],
      '书房': ['书房', '办公室']
    };
    
    let action = '';
    let targetDevice = '';
    let targetRoom = '';
    let value: number | undefined;
    
    // 解析动作
    if (cmd.includes('打开') || cmd.includes('开启') || cmd.includes('开')) {
      action = 'turn_on';
    } else if (cmd.includes('关闭') || cmd.includes('关掉') || cmd.includes('关')) {
      action = 'turn_off';
    } else if (cmd.includes('调节') || cmd.includes('设置')) {
      action = 'set_value';
      
      // 提取数值
      const numberMatch = cmd.match(/(\d+)/);
      if (numberMatch) {
        value = parseInt(numberMatch[1]);
      }
    } else if (cmd.includes('全部') || cmd.includes('所有')) {
      if (cmd.includes('打开') || cmd.includes('开')) {
        action = 'turn_on_all';
      } else if (cmd.includes('关闭') || cmd.includes('关')) {
        action = 'turn_off_all';
      }
    }
    
    // 解析设备类型
    for (const [deviceType, keywords] of Object.entries(deviceMap)) {
      if (keywords.some(keyword => cmd.includes(keyword))) {
        targetDevice = deviceType;
        break;
      }
    }
    
    // 解析房间
    for (const [roomName, keywords] of Object.entries(roomMap)) {
      if (keywords.some(keyword => cmd.includes(keyword))) {
        targetRoom = roomName;
        break;
      }
    }
    
    // 场景控制
    if (cmd.includes('睡觉') || cmd.includes('睡眠')) {
      return {
        action: 'scene_sleep',
        devices: this.devices.filter(d => d.type === 'light').map(d => d.id)
      };
    }
    
    if (cmd.includes('回家') || cmd.includes('到家')) {
      return {
        action: 'scene_home',
        devices: this.devices.filter(d => d.roomId === this.rooms.find(r => r.name.includes('客厅'))?.id).map(d => d.id)
      };
    }
    
    if (cmd.includes('离家') || cmd.includes('出门')) {
      return {
        action: 'scene_away',
        devices: this.devices.map(d => d.id)
      };
    }
    
    if (!action) {
      return null;
    }
    
    return {
      action,
      device: targetDevice,
      room: targetRoom,
      value
    };
  }

  private executeCommand(command: any) {
    if (!this.onControlDevice) return;
    
    // 场景控制
    if (command.action.startsWith('scene_')) {
      switch (command.action) {
        case 'scene_sleep':
          // 关闭所有灯光
          this.devices.filter(d => d.type === 'light').forEach(device => {
            this.onControlDevice!(device.id, 'turn_off');
          });
          break;
        case 'scene_home':
          // 打开客厅灯光
          const livingRoom = this.rooms.find(r => r.name.includes('客厅'));
          if (livingRoom) {
            this.devices.filter(d => d.roomId === livingRoom.id && d.type === 'light').forEach(device => {
              this.onControlDevice!(device.id, 'turn_on');
            });
          }
          break;
        case 'scene_away':
          // 关闭所有设备
          this.devices.forEach(device => {
            this.onControlDevice!(device.id, 'turn_off');
          });
          break;
      }
      return;
    }
    
    // 全局控制
    if (command.action === 'turn_on_all' || command.action === 'turn_off_all') {
      const action = command.action === 'turn_on_all' ? 'turn_on' : 'turn_off';
      this.devices.forEach(device => {
        this.onControlDevice!(device.id, action);
      });
      return;
    }
    
    // 查找目标设备
    let targetDevices = this.devices;
    
    // 按房间过滤
    if (command.room) {
      const room = this.rooms.find(r => r.name.includes(command.room));
      if (room) {
        targetDevices = targetDevices.filter(d => d.roomId === room.id);
      }
    }
    
    // 按设备类型过滤
    if (command.device) {
      const deviceTypeMap: { [key: string]: string[] } = {
        '灯': ['light'],
        '空调': ['ac', 'air_conditioner'],
        '风扇': ['fan'],
        '窗帘': ['curtain'],
        '插座': ['socket']
      };
      
      const types = deviceTypeMap[command.device] || [];
      targetDevices = targetDevices.filter(d => types.includes(d.type));
    }
    
    // 执行控制命令
    targetDevices.forEach(device => {
      if (command.action === 'set_value' && command.value !== undefined) {
        if (device.type === 'ac' || device.type === 'air_conditioner') {
          this.onControlDevice!(device.id, 'set_temperature', command.value);
        } else {
          this.onControlDevice!(device.id, 'set_value', command.value);
        }
      } else {
        this.onControlDevice!(device.id, command.action);
      }
    });
  }

  private startListening() {
    if (this.recognition) {
      try {
        this.recognition.start();
      } catch (error) {
        console.log('语音识别已在运行');
      }
    }
  }

  private stopListening() {
    if (this.recognition) {
      this.recognition.stop();
    }
  }

  // 公共方法
  public start(devices: any[], rooms: any[], onControlDevice: (deviceId: string, action: string, value?: any) => void, onDebugUpdate?: (debugInfo: any) => void) {
    this.devices = devices;
    this.rooms = rooms;
    this.onControlDevice = onControlDevice;
    this.onDebugUpdate = onDebugUpdate || null;
    this.isWakeWordActive = true;
    this.isListening = false;
    
    console.log('启动后台语音监听服务');
    this.startListening();
    this.updateDebugInfo();
  }

  public stop() {
    this.isWakeWordActive = false;
    this.isListening = false;
    this.stopListening();
    
    if (this.wakeWordTimeout) {
      clearTimeout(this.wakeWordTimeout);
    }
    if (this.commandTimeout) {
      clearTimeout(this.commandTimeout);
    }
    
    console.log('停止后台语音监听服务');
  }

  public updateData(devices: any[], rooms: any[]) {
    this.devices = devices;
    this.rooms = rooms;
  }

  public isActive(): boolean {
    return this.isWakeWordActive || this.isListening;
  }

  public requestMicrophonePermission(): void {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
          console.log('麦克风权限已获取');
          this.lastCommand = '麦克风权限已获取';
          this.updateDebugInfo();
        })
        .catch((error) => {
          console.error('麦克风权限被拒绝:', error);
          this.lastCommand = '麦克风权限被拒绝';
          this.updateDebugInfo();
        });
    } else {
      console.error('浏览器不支持麦克风访问');
      this.lastCommand = '浏览器不支持麦克风访问';
      this.updateDebugInfo();
    }
  }

  public testWakeWord(): void {
    console.log('测试唤醒词检测');
    this.lastCommand = '测试唤醒词: 小爱同学';
    this.handleWakeWordDetected();
  }
}

export default VoiceService;