// 改进的语音识别服务
// 集成多种语音识别引擎：Web Speech API、Annyang、Vosk离线识别

interface VoiceEngine {
  name: string;
  initialize(): Promise<boolean>;
  start(): Promise<void>;
  stop(): void;
  isAvailable(): boolean;
}

// Web Speech API 连续语音识别引擎（主要引擎）
class WebSpeechEngine implements VoiceEngine {
  name = 'Web Speech API (连续识别)';
  private recognition: any = null;
  private isInitialized = false;
  private isListening = false;
  private isContinuous = false;
  private permissionGranted = false;
  private restartTimeout: any = null;
  private silenceTimeout: any = null;
  private manualStop = false;
  private lastRestartTime: number | null = null;
    private permissionCheckCache: { granted: boolean; timestamp: number } | null = null;
    public isRunning: boolean = false;
    public lastDeviceCount: number = 0;
    public lastRoomCount: number = 0;
  private onResult: ((transcript: string, isFinal: boolean) => void) | null = null;
  private onError: ((error: string) => void) | null = null;
  private onStatusChange?: (status: string) => void;
  
  async initialize(): Promise<boolean> {
    try {
      // 检查浏览器支持
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        console.log('浏览器不支持Web Speech API');
        return false;
      }
      
      // 检查麦克风权限
      await this.checkMicrophonePermission();
      
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      
      // 配置语音识别 - 优化性能
      this.recognition.continuous = true;  // 连续识别
      this.recognition.interimResults = true;  // 显示临时结果
      this.recognition.lang = 'zh-CN';  // 中文识别
      this.recognition.maxAlternatives = 1;
      
      // 性能优化配置
      if ('serviceURI' in this.recognition) {
        // 使用本地识别服务（如果支持）
        this.recognition.serviceURI = '';
      }
      
      // 减少延迟的配置 - 移除grammars设置以避免TypeError
      // grammars属性在某些浏览器中设置为null会导致错误，所以不设置它
      
      this.setupRecognitionEvents();
      this.isInitialized = true;
      
      console.log('Web Speech API 初始化成功');
      return true;
    } catch (error) {
      console.error('Web Speech API 初始化失败:', error);
      return false;
    }
  }
  
  private async checkMicrophonePermission(): Promise<void> {
    try {
      // 检查缓存的权限状态
      if (this.permissionCheckCache && 
          (Date.now() - this.permissionCheckCache.timestamp) < 30000) {
        this.permissionGranted = this.permissionCheckCache.granted;
        console.log('使用缓存的麦克风权限状态:', this.permissionGranted);
        return;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      // 立即停止流，我们只需要权限
      stream.getTracks().forEach(track => track.stop());
      this.permissionGranted = true;
      
      // 缓存权限状态
      this.permissionCheckCache = {
        granted: true,
        timestamp: Date.now()
      };
      
      console.log('麦克风权限获取成功');
    } catch (error) {
      console.error('麦克风权限获取失败:', error);
      this.permissionGranted = false;
      
      // 缓存失败状态
      this.permissionCheckCache = {
        granted: false,
        timestamp: Date.now()
      };
      
      throw error;
    }
  }
  
  private setupRecognitionEvents(): void {
    if (!this.recognition) return;
    
    this.recognition.onstart = () => {
      this.isListening = true;
      console.log('Web Speech API 开始监听');
      if (this.onStatusChange) {
        this.onStatusChange('listening');
      }
      this.setSilenceTimeout();
    };
    
    this.recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        
        if (result.isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      // 发送结果
      if (this.onResult) {
        if (finalTranscript) {
          this.onResult(finalTranscript, true);
        } else if (interimTranscript) {
          this.onResult(interimTranscript, false);
        }
      }
      
      // 重置静默超时
      this.setSilenceTimeout();
    };
    
    this.recognition.onerror = (event: any) => {
      console.log(`Web Speech API 错误: ${event.error}`);
      
      if (this.onError) {
        if (event.error === 'no-speech') {
          // 未检测到语音，继续监听（临时错误，不重启）
          console.log('未检测到语音输入（临时错误，不重启）');
          // 临时错误，不立即重启，让正常的静默超时处理
          return; // 不报告为错误
        } else if (event.error === 'audio-capture') {
          console.error('音频捕获失败（严重错误）');
          this.permissionCheckCache = null; // 清除权限缓存
          this.onError('音频捕获失败，请检查麦克风');
          if (this.isContinuous) {
            this.scheduleRestart(5000); // 延长重启延迟
          }
          this.stop();
        } else if (event.error === 'not-allowed') {
          console.error('麦克风权限被拒绝（严重错误）');
          this.permissionGranted = false;
          this.permissionCheckCache = null; // 清除权限缓存
          this.onError('麦克风权限被拒绝');
          this.stop();
        } else if (event.error === 'aborted') {
          console.log('语音识别被中止（可能是正常操作）');
          if (this.isContinuous && !this.manualStop) {
            this.scheduleRestart(2000);
          }
          return;
        } else if (event.error === 'network') {
          console.log('网络错误（临时错误，延长重启）');
          if (this.isContinuous) {
            this.scheduleRestart(10000); // 网络错误延长重启时间
          }
        } else {
          console.error('其他语音识别错误:', event.error);
          this.onError(`语音识别错误: ${event.error}`);
          if (this.isContinuous) {
            this.scheduleRestart(5000); // 延长未知错误的重启时间
          }
        }
      }
    };
    
    this.recognition.onend = () => {
      this.isListening = false;
      console.log('Web Speech API 监听结束');
      
      if (this.onStatusChange) {
        this.onStatusChange('stopped');
      }
      
      // 清除超时
      if (this.silenceTimeout) {
        clearTimeout(this.silenceTimeout);
        this.silenceTimeout = null;
      }
      
      // 只有在连续模式、没有手动停止且确实需要重启时才重启
      if (this.isContinuous && !this.manualStop) {
        console.log('语音识别结束，准备重启...');
        this.scheduleRestart(1000); // 增加重启延迟
      } else {
        console.log('语音识别正常结束，不重启');
      }
    };
  }
  
  private setSilenceTimeout(): void {
    // 清除之前的静默超时
    if (this.silenceTimeout) {
      clearTimeout(this.silenceTimeout);
      this.silenceTimeout = null;
    }
    
    // 设置新的静默超时
    this.silenceTimeout = setTimeout(() => {
      if (this.isContinuous && this.isListening) {
        console.log('长时间无语音输入，重启识别...');
        this.restartRecognition();
      }
    }, 120000); // 2分钟
  }
  
  private scheduleRestart(delay: number = 1000): void {
    // 检查重启冷却时间
    const now = Date.now();
    if (this.lastRestartTime && (now - this.lastRestartTime) < 5000) {
      console.log('重启冷却中，跳过此次重启');
      return;
    }
    
    // 清除之前的重启超时
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    
    // 设置新的重启超时
    this.restartTimeout = setTimeout(() => {
      if (this.isContinuous) {
        this.lastRestartTime = Date.now();
        this.restartRecognition();
      }
    }, delay);
  }
  
  private restartRecognition(): void {
    if (!this.isContinuous || !this.permissionGranted) return;
    
    try {
      // 如果正在监听，先停止
      if (this.isListening && this.recognition) {
        console.log('停止当前语音识别以便重启');
        this.recognition.stop();
        // 等待停止完成后再重启
        setTimeout(() => {
          if (this.isContinuous && this.recognition && !this.isListening) {
            console.log('重启语音识别...');
            this.recognition.start();
          }
        }, 1000);
        return;
      }
      
      // 延迟重启以避免过于频繁的麦克风访问
      setTimeout(() => {
        if (this.isContinuous && this.recognition && !this.isListening) {
          console.log('重启语音识别...');
          this.recognition.start();
        }
      }, 500);
    } catch (error) {
      console.error('重启识别失败:', error);
      // 增加重试间隔，避免频繁重试
      this.scheduleRestart(5000);
    }
  }
  
  async start(): Promise<void> {
    if (!this.isInitialized || !this.recognition) {
      throw new Error('Web Speech API 未初始化');
    }
    
    if (!this.permissionGranted) {
      throw new Error('麦克风权限未授权');
    }
    
    // 检查是否已经在监听中
    if (this.isListening) {
      console.log('语音识别已在运行中，跳过启动');
      return;
    }
    
    this.isContinuous = true;
    this.manualStop = false;
    
    try {
      this.recognition.start();
    } catch (error) {
      console.error('启动识别失败:', error);
      // 如果是因为已经启动而失败，重置状态
      if (error.message && error.message.includes('already started')) {
        this.isListening = false;
        setTimeout(() => {
          if (!this.isListening && this.isContinuous) {
            this.recognition.start();
          }
        }, 100);
      } else {
        this.scheduleRestart(1000);
      }
    }
  }
  
  stop(): void {
    this.isContinuous = false;
    this.manualStop = true;
    
    // 清除所有超时
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    if (this.silenceTimeout) {
      clearTimeout(this.silenceTimeout);
      this.silenceTimeout = null;
    }
    
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }
  
  isAvailable(): boolean {
    return this.isInitialized && this.permissionGranted;
  }
  
  setCallbacks(onResult: (transcript: string, isFinal: boolean) => void, onError: (error: string) => void, onStatusChange?: (status: string) => void): void {
    this.onResult = onResult;
    this.onError = onError;
    this.onStatusChange = onStatusChange;
  }

  private updateDebugInfo(): void {
    // This method is called by event handlers but the actual debug update
    // is handled by the parent ImprovedVoiceService class
    // We keep this as a placeholder to avoid errors
  }
}

// Annyang轻量级语音识别引擎
class AnnyangEngine implements VoiceEngine {
  name = 'Annyang (轻量级)';
  private isInitialized = false;
  private isListening = false;
  private onResult: ((transcript: string, isFinal: boolean) => void) | null = null;
  private onError: ((error: string) => void) | null = null;
  private onStatusChange?: (status: string) => void;
  private commands: any = {};
  
  async initialize(): Promise<boolean> {
    try {
      // 检查annyang是否可用
      if (typeof (window as any).annyang === 'undefined') {
        console.log('Annyang库未加载，尝试动态加载...');
        await this.loadAnnyangScript();
      }
      
      const annyang = (window as any).annyang;
      if (!annyang) {
        console.log('Annyang不可用');
        return false;
      }
      
      // 设置语言
      annyang.setLanguage('zh-CN');
      
      // 设置基本的语音命令来捕获所有语音输入
      this.commands = {
        '*speech': (speech: string) => {
          console.log('Annyang识别到语音:', speech);
          if (this.onResult) {
            this.onResult(speech, true);
          }
        }
      };
      
      annyang.addCommands(this.commands);
      
      // 设置回调
      annyang.addCallback('start', () => {
        console.log('Annyang开始监听');
        this.isListening = true;
        if (this.onStatusChange) {
          this.onStatusChange('listening');
        }
      });
      
      annyang.addCallback('end', () => {
        console.log('Annyang停止监听');
        this.isListening = false;
        if (this.onStatusChange) {
          this.onStatusChange('stopped');
        }
      });
      
      annyang.addCallback('error', (error: any) => {
        console.error('Annyang错误:', error);
        if (this.onError) {
          this.onError(error.error || 'Annyang识别错误');
        }
      });
      
      annyang.addCallback('result', (phrases: string[]) => {
        console.log('Annyang识别结果:', phrases);
        if (phrases && phrases.length > 0 && this.onResult) {
          this.onResult(phrases[0], true);
        }
      });
      
      this.isInitialized = true;
      console.log('Annyang引擎初始化成功');
      return true;
    } catch (error) {
      console.error('Annyang引擎初始化失败:', error);
      return false;
    }
  }
  
  private async loadAnnyangScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/annyang/2.6.1/annyang.min.js';
      script.onload = () => {
        console.log('Annyang脚本加载成功');
        resolve();
      };
      script.onerror = () => {
        console.error('Annyang脚本加载失败');
        reject(new Error('无法加载Annyang库'));
      };
      document.head.appendChild(script);
    });
  }
  
  async start(): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Annyang引擎未初始化');
    }
    
    const annyang = (window as any).annyang;
    if (!annyang) {
      throw new Error('Annyang不可用');
    }
    
    try {
      console.log('启动Annyang语音识别...');
      annyang.start({ autoRestart: true, continuous: true });
      
      if (this.onStatusChange) {
        this.onStatusChange('listening');
      }
    } catch (error) {
      console.error('启动Annyang失败:', error);
      throw error;
    }
  }
  
  stop(): void {
    const annyang = (window as any).annyang;
    if (annyang) {
      annyang.abort();
      this.isListening = false;
      if (this.onStatusChange) {
        this.onStatusChange('stopped');
      }
    }
  }
  
  isAvailable(): boolean {
    return this.isInitialized && typeof (window as any).annyang !== 'undefined';
  }
  
  setCallbacks(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (error: string) => void
  ) {
    this.onResult = onResult;
    this.onError = onError;
  }
}


class VoskEngine implements VoiceEngine {
  name = 'Vosk (离线)';
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private isInitialized = false;
  private onResult: ((transcript: string, isFinal: boolean) => void) | null = null;
  private onError: ((error: string) => void) | null = null;

  async initialize(): Promise<boolean> {
    try {
      // 检查Web Audio API支持
      if (!window.AudioContext && !window.webkitAudioContext) {
        return false;
      }

      // 创建音频上下文
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: 16000
      });

      // 这里应该加载Vosk模型
      // 由于Vosk模型较大且需要特殊配置，这里提供框架
      console.log('Vosk引擎初始化（模拟）');
      
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Vosk引擎初始化失败:', error);
      return false;
    }
  }

  async start(): Promise<void> {
    if (!this.isInitialized || !this.audioContext) {
      throw new Error('Vosk引擎未初始化');
    }

    try {
      // 获取麦克风
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      // 创建音频处理链
      this.source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
      
      this.processor.onaudioprocess = (event) => {
        const inputData = event.inputBuffer.getChannelData(0);
        this.processAudioData(inputData);
      };

      this.source.connect(this.processor);
      this.processor.connect(this.audioContext.destination);
      
      console.log('Vosk语音识别已启动');
    } catch (error) {
      console.error('启动Vosk识别失败:', error);
      throw error;
    }
  }

  private processAudioData(audioData: Float32Array) {
    // 这里应该将音频数据发送给Vosk识别器
    // 模拟识别过程
    if (Math.random() < 0.005) { // 0.5%的概率模拟识别结果
      const mockResults = [
        '小爱同学',
        '打开客厅的灯',
        '关闭空调',
        '设置温度二十五度',
        '调节亮度到百分之五十'
      ];
      const result = mockResults[Math.floor(Math.random() * mockResults.length)];
      
      if (this.onResult) {
        this.onResult(result, true);
      }
    }
  }

  stop(): void {
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  isAvailable(): boolean {
    return this.isInitialized;
  }

  setCallbacks(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (error: string) => void
  ) {
    this.onResult = onResult;
    this.onError = onError;
  }
}

class ImprovedVoiceService {
  private engines: VoiceEngine[] = [];
  private currentEngine: VoiceEngine | null = null;
  private isListening = false;
  private isWakeWordActive = false;
  private onControlDevice: ((deviceId: string, action: string, value?: any) => void) | null = null;
  private onDebugUpdate: ((debugInfo: any) => void) | null = null;
  private onWakeWordDetected: (() => void) | null = null;
  private devices: any[] = [];
  private rooms: any[] = [];
  private wakeWordTimeout: NodeJS.Timeout | null = null;
  private commandTimeout: NodeJS.Timeout | null = null;
  private silenceTimeout: NodeJS.Timeout | null = null;
  private restartTimeout: NodeJS.Timeout | null = null;
  private currentTranscript = '';
  private lastCommand = '';
  private confidenceThreshold = 0.7;
  private lastSwitchTime = 0;
  private switchCooldown = 5000; // 5秒切换冷却时间
  private isManualStop = false;
  private isContinuous = true;
  private isEnginePrewarmed = false; // 引擎预热状态
  private microphonePermissionGranted = false; // 麦克风权限状态缓存

  constructor() {
    // 固定使用Web Speech API引擎，避免引擎切换导致延迟
    this.engines = [
      new WebSpeechEngine()  // 仅使用Web Speech API
    ];
    this.initializeEngines();
    // 预热引擎以提高后续启动速度
    this.prewarmEngine();
  }

  private async initializeEngines() {
    console.log('初始化语音识别引擎...');
    
    for (const engine of this.engines) {
      try {
        const success = await engine.initialize();
        if (success) {
          console.log(`${engine.name} 初始化成功`);
          if (!this.currentEngine) {
            this.currentEngine = engine;
            this.setupEngineCallbacks(engine);
            console.log(`使用 ${engine.name} 作为主要引擎`);
          }
        } else {
          console.log(`${engine.name} 初始化失败`);
        }
      } catch (error) {
        console.error(`${engine.name} 初始化错误:`, error);
      }
    }

    if (!this.currentEngine) {
      console.error('没有可用的语音识别引擎');
    }
  }

  // 预热引擎以提高后续启动速度
  private async prewarmEngine() {
    if (this.isEnginePrewarmed) return;
    
    try {
      // 检查并缓存麦克风权限状态
      const permission = await this.checkMicrophonePermission();
      if (permission === 'granted') {
        this.microphonePermissionGranted = true;
        console.log('🔥 引擎预热：麦克风权限已缓存');
        
        // 预热Web Speech API
        if (this.currentEngine && this.currentEngine instanceof WebSpeechEngine) {
          // 创建一个临时的识别实例来预热
          const tempRecognition = new (window as any).webkitSpeechRecognition();
          tempRecognition.continuous = false;
          tempRecognition.interimResults = false;
          tempRecognition.lang = 'zh-CN';
          
          // 快速启动和停止来预热引擎
          tempRecognition.start();
          setTimeout(() => {
            tempRecognition.stop();
            this.isEnginePrewarmed = true;
            console.log('🔥 引擎预热完成，后续启动将更快');
          }, 100);
        }
      }
    } catch (error) {
      console.log('引擎预热失败，但不影响正常使用:', error);
    }
  }

  private setupEngineCallbacks(engine: VoiceEngine) {
    if (engine instanceof AnnyangEngine || engine instanceof WebSpeechEngine || engine instanceof VoskEngine) {
      engine.setCallbacks(
        (transcript: string, isFinal: boolean) => {
          this.handleSpeechResult(transcript, isFinal);
        },
        (error: string) => {
          this.handleEngineError(error);
        }
      );
      
      // 设置状态回调
      if (engine instanceof AnnyangEngine || engine instanceof WebSpeechEngine) {
        (engine as any).onStatusChange = (status: string) => {
          if (status === 'listening') {
            this.isListening = true;
          } else if (status === 'stopped') {
            this.isListening = false;
          }
          this.updateDebugInfo();
        };
      }
    }
  }

  private handleEngineError(error: string) {
    console.error('语音引擎错误:', error);
    
    // 固定引擎模式：不切换引擎，而是重启当前引擎
    this.restartCurrentEngine();
  }

  private restartCurrentEngine(): boolean {
    const now = Date.now();
    
    // 检查重启冷却时间
    if (now - this.lastSwitchTime < this.switchCooldown) {
      console.log('引擎重启过于频繁，跳过此次重启');
      return false;
    }
    
    if (this.currentEngine && this.currentEngine.isAvailable()) {
      console.log(`重启当前引擎: ${this.currentEngine.name}`);
      
      // 停止当前引擎
      this.currentEngine.stop();
      
      // 延迟重启，避免立即重启导致的问题
      setTimeout(() => {
        if (this.currentEngine && (this.isListening || this.isWakeWordActive)) {
          this.currentEngine.start().catch(error => {
            console.error('引擎重启失败:', error);
          });
        }
      }, 1000);
      
      this.lastSwitchTime = now;
       return true;
     }
     
     return false;
  }

  public async start(
    devices: any[],
    rooms: any[],
    onControlDevice: (deviceId: string, action: string, value?: any) => void,
    onDebugUpdate?: (debugInfo: any) => void,
    onWakeWordDetected?: () => void
  ) {
    // 检查是否已经在运行中，避免重复启动
    if (this.isListening || this.isWakeWordActive) {
      console.log('语音服务已在运行中，更新配置但不重复启动');
      // 只更新配置，不重新启动
      this.devices = devices;
      this.rooms = rooms;
      this.onControlDevice = onControlDevice;
      this.onDebugUpdate = onDebugUpdate;
      this.onWakeWordDetected = onWakeWordDetected;
      this.updateDebugInfo();
      return;
    }
    
    this.devices = devices;
    this.rooms = rooms;
    this.onControlDevice = onControlDevice;
    this.onDebugUpdate = onDebugUpdate;
    this.onWakeWordDetected = onWakeWordDetected;

    if (!this.currentEngine) {
      console.error('没有可用的语音识别引擎');
      this.updateDebugInfo();
      return;
    }

    // 优化的权限检查：利用缓存状态加快启动
    try {
      let permission: string;
      
      // 如果已经缓存了权限状态且引擎已预热，跳过权限检查以加快启动
      if (this.microphonePermissionGranted && this.isEnginePrewarmed) {
        console.log('🚀 快速启动：使用缓存的权限状态');
        permission = 'granted';
      } else {
        permission = await this.checkMicrophonePermission();
      }
      
      if (permission === 'denied') {
        console.error('❌ 麦克风权限被拒绝 - 无法启动持续监听');
        if (this.onDebugUpdate) {
          this.onDebugUpdate({
            status: '权限被拒绝 - 需要麦克风权限才能实现持续监听',
            transcript: '',
            command: '',
            engine: this.currentEngine.name,
            error: '麦克风权限被拒绝，无法启动语音识别。请在浏览器设置中允许麦克风访问。',
            isListening: false,
            isWakeWordActive: false
          });
        }
        return;
      } else if (permission === 'prompt') {
        console.log('🎤 请求麦克风权限以启动持续监听...');
        const granted = await this.requestMicrophonePermission();
        if (!granted) {
          console.error('❌ 麦克风权限请求失败 - 无法启动持续监听');
          if (this.onDebugUpdate) {
            this.onDebugUpdate({
              status: '权限请求失败',
              transcript: '',
              command: '',
              engine: this.currentEngine.name,
              error: '用户拒绝了麦克风权限，无法启动持续监听功能',
              isListening: false,
              isWakeWordActive: false
            });
          }
          return;
        } else {
          // 权限获取成功，更新缓存状态
          this.microphonePermissionGranted = true;
        }
      } else if (permission === 'granted') {
        // 更新缓存状态
        this.microphonePermissionGranted = true;
      }
    } catch (error) {
      console.error('权限检查失败:', error);
    }

    try {
      this.isWakeWordActive = true;
      console.log('🎯 启动持续语音监听服务 - 等待唤醒词"小爱同学"');
      console.log('🎯 唤醒词回调是否设置:', !!this.onWakeWordDetected);
      
      // 立即更新状态显示
      this.updateDebugInfo();
      
      await this.currentEngine.start();
      
      // 启动后再次更新状态
      this.updateDebugInfo();
      
      this.isRunning = true;
      console.log(`✅ 持续语音监听已启动 (${this.currentEngine.name}) - 现在可以说"小爱同学"来唤醒`);
      console.log('🎯 当前状态 - isWakeWordActive:', this.isWakeWordActive, 'isListening:', this.isListening);
    } catch (error) {
      console.error('❌ 启动持续语音监听失败:', error);
      
      // 更新调试信息显示错误
      if (this.onDebugUpdate) {
        this.onDebugUpdate({
          status: '启动失败',
          transcript: '',
          command: '',
          engine: this.currentEngine.name,
          error: error instanceof Error ? error.message : '未知错误',
          isListening: false,
          isWakeWordActive: false
        });
      }
      
      // 尝试切换到备用引擎
      const switched = this.switchToBackupEngine();
      if (switched) {
        console.log('已切换到备用引擎，重新尝试启动...');
        try {
          await this.currentEngine!.start();
          this.isWakeWordActive = true;
          this.updateDebugInfo();
          console.log(`备用引擎启动成功 (${this.currentEngine!.name})`);
        } catch (backupError) {
          console.error('备用引擎也启动失败:', backupError);
          if (this.onDebugUpdate) {
            this.onDebugUpdate({
              status: '所有引擎启动失败',
              transcript: '',
              command: '',
              engine: '无可用引擎',
              error: '请检查麦克风权限和浏览器支持',
              isListening: false,
              isWakeWordActive: false
            });
          }
        }
      } else {
          console.log('无法切换引擎或切换过于频繁');
          if (this.onDebugUpdate) {
            this.onDebugUpdate({
              status: '引擎启动失败',
              transcript: '',
              command: '',
              engine: this.currentEngine?.name || '未知',
              error: error instanceof Error ? error.message : '未知错误',
              isListening: false,
              isWakeWordActive: false
            });
          }
        }
    }
  }

  private handleSpeechResult(transcript: string, isFinal: boolean) {
    console.log(`语音识别结果 (${isFinal ? '最终' : '临时'}):`, transcript);
    
    // 始终更新当前转录文本以便调试
    this.currentTranscript = transcript;
    this.updateDebugInfo();
    
    // 如果是临时结果且长度太短，不处理
    if (!isFinal && transcript.trim().length < 2) {
      return;
    }
    
    // 文本预处理和清理
    const cleanedTranscript = this.preprocessTranscript(transcript);
    
    // 检测唤醒词（临时和最终结果都检测）
    if (this.isWakeWordActive && this.detectWakeWord(cleanedTranscript)) {
      console.log('🎯 唤醒词匹配成功:', cleanedTranscript);
      this.handleWakeWordDetected();
      return;
    } else if (this.isWakeWordActive) {
      console.log('🔍 等待唤醒词:', cleanedTranscript, '(当前状态: 等待唤醒词)');
    }
    
    // 处理命令（优先处理最终结果，但也处理长度足够的临时结果）
    if (this.isListening && !this.isWakeWordActive) {
      if (isFinal || transcript.trim().length >= 3) {
        this.lastCommand = cleanedTranscript;
        this.processVoiceCommand(cleanedTranscript);
        this.updateDebugInfo();
      }
    }
  }

  private preprocessTranscript(transcript: string): string {
    // 文本清理和标准化
    let cleaned = transcript.trim().toLowerCase();
    
    // 数字转换
    const numberMap: { [key: string]: string } = {
      '一': '1', '二': '2', '三': '3', '四': '4', '五': '5',
      '六': '6', '七': '7', '八': '8', '九': '9', '十': '10',
      '二十': '20', '三十': '30', '四十': '40', '五十': '50',
      '六十': '60', '七十': '70', '八十': '80', '九十': '90',
      '一百': '100'
    };
    
    for (const [chinese, number] of Object.entries(numberMap)) {
      cleaned = cleaned.replace(new RegExp(chinese, 'g'), number);
    }
    
    // 同义词替换
    const synonymMap: { [key: string]: string } = {
      '开启': '打开',
      '启动': '打开',
      '关掉': '关闭',
      '停止': '关闭',
      '调整': '调节',
      '设定': '设置'
    };
    
    for (const [synonym, standard] of Object.entries(synonymMap)) {
      cleaned = cleaned.replace(new RegExp(synonym, 'g'), standard);
    }
    
    return cleaned;
  }

  private detectWakeWord(transcript: string): boolean {
    const wakeWords = ['小爱同学', '小爱', '你好小爱', 'hey小爱'];
    return wakeWords.some(word => transcript.includes(word));
  }

  private handleWakeWordDetected() {
    console.log('🎯 检测到唤醒词！');
    console.log('🎯 当前状态 - isWakeWordActive:', this.isWakeWordActive, 'isListening:', this.isListening);
    this.isWakeWordActive = false;
    this.isListening = true;
    
    // 停止连续重启模式，保持麦克风流稳定
    if (this.currentEngine instanceof WebSpeechEngine) {
      (this.currentEngine as any).isContinuous = false;
      console.log('🎯 已停止连续重启模式，保持麦克风流稳定');
    }
    
    // 清除所有可能导致重启的超时
    if (this.commandTimeout) {
      clearTimeout(this.commandTimeout);
    }
    
    // 触发唤醒词检测回调
    if (this.onWakeWordDetected) {
      console.log('🎯 触发唤醒词回调');
      this.onWakeWordDetected();
    } else {
      console.log('❌ 唤醒词回调未设置');
    }
    
    // 设置命令超时
    this.timeoutManager.set('command', () => {
      console.log('命令超时，返回唤醒词监听模式');
      this.isListening = false;
      this.isWakeWordActive = true;
      // 重新启用连续模式
      if (this.currentEngine instanceof WebSpeechEngine) {
        (this.currentEngine as any).isContinuous = true;
      }
      this.updateDebugInfo();
    }, 15000); // 15秒超时
    
    this.updateDebugInfo();
  }

  private processVoiceCommand(command: string) {
    console.log('处理语音命令:', command);
    
    // 清除命令超时
    this.timeoutManager.clear('command');
    
    // 解析并执行命令
    const success = this.parseAndExecuteCommand(command);
    
    if (success) {
      console.log('命令执行成功');
    } else {
      console.log('命令执行失败或未识别');
    }
    
    // 返回唤醒词监听模式
    setTimeout(() => {
      this.isListening = false;
      this.isWakeWordActive = true;
      this.updateDebugInfo();
    }, 2000);
  }

  public parseAndExecuteCommand(command: string): boolean {
    // 查找匹配的设备
    const device = this.findDeviceByCommand(command);
    if (!device) {
      console.log('未找到匹配的设备:', command);
      return false;
    }
    
    // 解析动作和参数
    const { action, value } = this.parseAction(command);
    if (!action) {
      console.log('未识别的动作:', command);
      return false;
    }
    
    // 执行命令
    if (this.onControlDevice) {
      this.onControlDevice(device.id, action, value);
      console.log(`执行命令: ${device.name} ${action} ${value || ''}`);
      return true;
    }
    
    return false;
  }

  private findDeviceByCommand(command: string): any {
    // 更智能的设备匹配
    for (const device of this.devices) {
      const deviceName = device.name.toLowerCase();
      const room = this.rooms.find(r => r.id === device.roomId);
      const roomName = room ? room.name.toLowerCase() : '';
      
      // 直接名称匹配
      if (command.includes(deviceName)) {
        return device;
      }
      
      // 房间+设备名称匹配
      if (roomName && command.includes(roomName) && command.includes(deviceName)) {
        return device;
      }
      
      // 类型匹配
      const typeKeywords = {
        'light': ['灯', '照明', '电灯'],
        'ac': ['空调', '冷气', '暖气'],
        'air_conditioner': ['空调', '冷气', '暖气'],
        'curtain': ['窗帘', '遮阳帘'],
        'fan': ['风扇', '电扇'],
        'socket': ['插座', '电源']
      };
      
      const keywords = typeKeywords[device.type as keyof typeof typeKeywords] || [];
      if (keywords.some(keyword => command.includes(keyword))) {
        // 如果有房间信息，优先匹配房间
        if (roomName && command.includes(roomName)) {
          return device;
        }
        // 否则返回第一个匹配的设备
        if (!command.includes('客厅') && !command.includes('卧室') && !command.includes('厨房')) {
          return device;
        }
      }
    }
    
    return null;
  }

  private parseAction(command: string): { action: string; value?: any } {
    let action = '';
    let value: any = undefined;
    
    if (command.includes('打开') || command.includes('开启')) {
      action = 'on';
    } else if (command.includes('关闭') || command.includes('关掉')) {
      action = 'off';
    } else if (command.includes('调节') || command.includes('设置')) {
      // 对于空调，使用set_temperature
      action = 'set_temperature';
      
      // 提取数值 - 支持多种格式
      const numberMatch = command.match(/\d+/);
      if (numberMatch) {
        value = parseInt(numberMatch[0]);
      }
      
      // 处理中文数字
      const chineseNumbers = {
        '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
        '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
        '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15,
        '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20,
        '二十一': 21, '二十二': 22, '二十三': 23, '二十四': 24, '二十五': 25,
        '二十六': 26, '二十七': 27, '二十八': 28, '二十九': 29, '三十': 30
      };
      
      for (const [chinese, num] of Object.entries(chineseNumbers)) {
        if (command.includes(chinese + '度')) {
          value = num;
          break;
        }
      }
      
      // 处理百分比
      if (command.includes('百分之')) {
        const percentMatch = command.match(/百分之(\d+)/);
        if (percentMatch) {
          value = parseInt(percentMatch[1]);
        }
      }
      
      console.log(`解析温度命令: "${command}" -> 动作: ${action}, 值: ${value}`);
    }
    
    return { action, value };
  }

  public updateDebugInfo() {
    if (this.onDebugUpdate) {
      let status = '待机中';
      if (this.isWakeWordActive) {
        status = '🔊 持续监听中 - 等待"小爱同学"';
      } else if (this.isListening) {
        status = '🎤 正在监听指令 (已唤醒)';
      } else {
        status = '⏸️ 监听已停止';
      }
      
      this.onDebugUpdate({
        status,
        transcript: this.currentTranscript,
        command: this.lastCommand,
        engine: this.currentEngine?.name || '未知',
        isListening: this.isListening,
        isWakeWordActive: this.isWakeWordActive
      });
    }
  }

  public stop() {
    console.log('🛑 停止语音识别服务');
    
    this.isManualStop = true;
    this.isListening = false;
    this.isWakeWordActive = false;
    this.isRunning = false;
    
    // 清理所有定时器
    this.clearAllTimeouts();
    
    if (this.currentEngine) {
      this.currentEngine.stop();
    }
    
    this.updateDebugInfo();
  }

  // 统一的超时管理器
  private timeoutManager = {
    wakeWord: null as NodeJS.Timeout | null,
    command: null as NodeJS.Timeout | null,
    silence: null as NodeJS.Timeout | null,
    restart: null as NodeJS.Timeout | null,
    
    set(type: 'wakeWord' | 'command' | 'silence' | 'restart', callback: () => void, delay: number) {
      this.clear(type);
      this[type] = setTimeout(() => {
        this[type] = null;
        callback();
      }, delay);
      console.log(`⏰ 设置${type}超时: ${delay}ms`);
    },
    
    clear(type: 'wakeWord' | 'command' | 'silence' | 'restart') {
      if (this[type]) {
        clearTimeout(this[type]);
        this[type] = null;
        console.log(`🗑️ 清除${type}超时`);
      }
    },
    
    clearAll() {
      this.clear('wakeWord');
      this.clear('command');
      this.clear('silence');
      this.clear('restart');
      console.log('🧹 清除所有超时器');
    }
  };
  
  // 清理所有定时器，避免内存泄漏
  private clearAllTimeouts() {
    this.timeoutManager.clearAll();
    
    // 兼容旧的超时器清理
    if (this.wakeWordTimeout) {
      clearTimeout(this.wakeWordTimeout);
      this.wakeWordTimeout = null;
    }
    
    if (this.commandTimeout) {
      clearTimeout(this.commandTimeout);
      this.commandTimeout = null;
    }
    
    if (this.silenceTimeout) {
      clearTimeout(this.silenceTimeout);
      this.silenceTimeout = null;
    }
    
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
  }

  // 停止语音识别
  async stopListening(): Promise<void> {
    console.log('暂停语音识别（保持引擎可用状态）');
    this.isListening = false;
    
    if (this.currentEngine) {
      // 只停止当前的识别会话，不完全停止引擎
      this.currentEngine.stop();
      
      // 恢复连续模式，以便后续重新启动
      if (this.currentEngine instanceof WebSpeechEngine) {
        (this.currentEngine as any).isContinuous = true;
        // 重置引擎状态，确保可以重新启动
        (this.currentEngine as any).isListening = false;
      }
    }
    
    this.updateDebugInfo();
  }

  // 为VoiceChat组件提供的命令监听方法
  startCommandListening(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (error: string) => void
  ): void {
    if (!this.currentEngine) {
      onError('没有可用的语音识别引擎');
      return;
    }

    console.log('VoiceChat启动命令监听，当前引擎:', this.currentEngine.name);

    // 设置回调，同时保持原有功能
    if (this.currentEngine instanceof WebSpeechEngine) {
      this.currentEngine.setCallbacks(
        (transcript: string, isFinal: boolean) => {
          console.log('WebSpeechEngine识别结果:', transcript, '最终:', isFinal);
          // 调用VoiceChat的回调
          onResult(transcript, isFinal);
          
          // 如果是最终结果，也调用原始回调以保持唤醒词检测
          if (isFinal) {
            this.handleSpeechResult(transcript, isFinal);
          }
        },
        (error: string) => {
          console.log('WebSpeechEngine错误:', error);
          // 调用VoiceChat的错误回调
          onError(error);
          
          // 调用原始错误回调
          this.handleEngineError(error);
        },
        (status: string) => {
          console.log('WebSpeechEngine状态变化:', status);
          if (status === 'listening') {
            this.isListening = true;
          } else if (status === 'stopped') {
            this.isListening = false;
          }
          this.updateDebugInfo();
        }
      );
    } else if (this.currentEngine instanceof AnnyangEngine || this.currentEngine instanceof VoskEngine) {
      this.currentEngine.setCallbacks(
        (transcript: string, isFinal: boolean) => {
          // 调用VoiceChat的回调
          onResult(transcript, isFinal);
          
          // 调用原始回调以保持唤醒词检测
          this.handleSpeechResult(transcript, isFinal);
        },
        (error: string) => {
          // 调用VoiceChat的错误回调
          onError(error);
          
          // 调用原始错误回调
          this.handleEngineError(error);
        }
      );
    }
    
    // 启动监听
    this.isListening = true;
    this.isWakeWordActive = false;  // 禁用唤醒词模式，直接进入命令监听
    
    // 确保引擎状态正确
    if (this.currentEngine instanceof WebSpeechEngine) {
      const engine = this.currentEngine as any;
      // 如果引擎已经在监听，先停止再重新启动
      if (engine.isListening) {
        console.log('引擎已在监听中，先停止再重新启动');
        engine.stop();
        setTimeout(() => {
          this.startEngineWithRetry(onError);
        }, 500);
        return;
      }
    }
    
    this.startEngineWithRetry(onError);
    this.updateDebugInfo();
  }
  
  private startEngineWithRetry(onError: (error: string) => void, retryCount: number = 0): void {
    if (!this.currentEngine) {
      onError('语音引擎不可用');
      return;
    }
    
    this.currentEngine.start().catch(error => {
      console.error(`启动语音监听失败 (尝试 ${retryCount + 1}):`, error);
      
      // 如果是因为已经启动而失败，重置状态后重试
      if (error.message && error.message.includes('already started') && retryCount < 2) {
        console.log('检测到重复启动错误，重置状态后重试');
        if (this.currentEngine instanceof WebSpeechEngine) {
          (this.currentEngine as any).isListening = false;
        }
        setTimeout(() => {
          this.startEngineWithRetry(onError, retryCount + 1);
        }, 200);
      } else {
        this.isListening = false;
        onError(`启动语音监听失败: ${error.message || error}`);
      }
    });
    
    this.updateDebugInfo();
  }

  // 获取当前使用的引擎信息
  public getCurrentEngine(): string {
    return this.currentEngine?.name || '无';
  }

  // 手动切换引擎
  public switchEngine(): boolean {
    const availableEngines = this.engines.filter(engine => 
      engine.isAvailable() && engine !== this.currentEngine
    );
    
    if (availableEngines.length === 0) {
      return false;
    }
    
    const wasListening = this.isListening || this.isWakeWordActive;
    
    if (this.currentEngine) {
      this.currentEngine.stop();
    }
    
    this.currentEngine = availableEngines[0];
    this.setupEngineCallbacks(this.currentEngine);
    
    if (wasListening) {
      this.currentEngine.start();
    }
    
    console.log(`已切换到: ${this.currentEngine.name}`);
    this.updateDebugInfo();
    
    return true;
  }

  // 检查麦克风权限
  public async checkMicrophonePermission(): Promise<string> {
    try {
      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      return result.state; // 'granted', 'denied', 'prompt'
    } catch (error) {
      console.warn('无法检查麦克风权限:', error);
      return 'unknown';
    }
  }



  // 请求麦克风权限
  public async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // 立即停止流，我们只是为了获取权限
      stream.getTracks().forEach(track => track.stop());
      console.log('麦克风权限已获取');
      return true;
    } catch (error) {
      console.error('麦克风权限请求失败:', error);
      if (this.onDebugUpdate) {
        let errorMessage = '麦克风权限请求失败';
        if (error instanceof Error) {
          if (error.name === 'NotAllowedError') {
            errorMessage = '用户拒绝了麦克风权限';
          } else if (error.name === 'NotFoundError') {
            errorMessage = '未找到麦克风设备';
          } else if (error.name === 'NotSupportedError') {
            errorMessage = '浏览器不支持麦克风访问';
          }
        }
        this.onDebugUpdate({
          status: '权限错误',
          transcript: '',
          command: '',
          engine: this.currentEngine?.name || '未知',
          error: errorMessage,
          isListening: false,
          isWakeWordActive: false
        });
      }
      return false;
    }
  }

  // 返回唤醒词监听模式
  public returnToWakeWordMode(): void {
    console.log('🎯 ImprovedVoiceService: 返回唤醒词监听模式');
    
    // 清除所有超时
    if (this.silenceTimeout) {
      clearTimeout(this.silenceTimeout);
      this.silenceTimeout = null;
    }
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    if (this.commandTimeout) {
      clearTimeout(this.commandTimeout);
      this.commandTimeout = null;
    }
    
    // 完全重置状态，确保可以重新启动
    this.isWakeWordActive = false;  // 先设为false，让start方法可以正常执行
    this.isListening = false;
    this.isContinuous = true;
    this.isManualStop = false;
    this.currentTranscript = '';
    
    // 停止当前引擎
    if (this.currentEngine) {
      console.log('🎯 停止当前语音识别引擎');
      try {
        this.currentEngine.stop();
      } catch (error) {
        console.error('停止引擎失败:', error);
      }
    }
    
    // 延迟重新启动，确保引擎完全停止
    setTimeout(() => {
      if (this.currentEngine && this.devices && this.onControlDevice) {
        console.log('🎯 重新启动唤醒词监听服务');
        this.start(
          this.devices,
          this.rooms || [],
          this.onControlDevice,
          this.onDebugUpdate,
          this.onWakeWordDetected
        ).then(() => {
          console.log('✅ 唤醒词监听服务已重新启动');
        }).catch((error) => {
          console.error('重新启动唤醒词监听失败:', error);
        });
      }
    }, 300);
    
    this.updateDebugInfo();
  }
}

export default ImprovedVoiceService;