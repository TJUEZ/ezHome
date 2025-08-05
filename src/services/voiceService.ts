import { VoiceRecognitionResult } from '../types';

interface VoiceRecognitionOptions {
  onResult: (result: VoiceRecognitionResult) => void;
  onError: (error: any) => void;
  continuous?: boolean;
  interimResults?: boolean;
  language?: string;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

class VoiceService {
  private recognition: any = null;
  private synthesis: SpeechSynthesis | null = null;
  private isSupported = false;
  private isListening = false;

  constructor() {
    this.checkSupport();
  }

  private checkSupport(): void {
    // 检查语音识别支持
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.isSupported = true;
    }

    // 检查语音合成支持
    if ('speechSynthesis' in window) {
      this.synthesis = window.speechSynthesis;
    }
  }

  async initialize(): Promise<void> {
    if (!this.isSupported) {
      throw new Error('当前浏览器不支持语音识别功能');
    }

    // 请求麦克风权限
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      throw new Error('无法访问麦克风，请检查权限设置');
    }
  }

  async startListening(options: VoiceRecognitionOptions): Promise<void> {
    if (!this.isSupported || !this.recognition) {
      throw new Error('语音识别不可用');
    }

    if (this.isListening) {
      this.stopListening();
    }

    this.isListening = true;

    // 配置识别参数
    this.recognition.continuous = options.continuous || false;
    this.recognition.interimResults = options.interimResults || true;
    this.recognition.lang = options.language || 'zh-CN';
    this.recognition.maxAlternatives = 1;

    // 设置事件处理器
    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[event.resultIndex];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      const isFinal = result.isFinal;

      options.onResult({
        transcript: transcript.trim(),
        confidence: confidence || 0,
        isFinal,
        timestamp: new Date()
      });
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      this.isListening = false;
      options.onError({
        type: event.error,
        message: event.message || '语音识别出现错误'
      });
    };

    this.recognition.onend = () => {
      this.isListening = false;
    };

    this.recognition.onstart = () => {
      console.log('语音识别已启动');
    };

    // 开始识别
    try {
      this.recognition.start();
    } catch (error) {
      this.isListening = false;
      throw error;
    }
  }

  stopListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  async speak(text: string, volume: number = 100): Promise<void> {
    if (!this.synthesis) {
      throw new Error('当前浏览器不支持语音合成功能');
    }

    // 停止当前播放
    this.synthesis.cancel();

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      
      // 配置语音参数
      utterance.lang = 'zh-CN';
      utterance.volume = volume / 100;
      utterance.rate = 1;
      utterance.pitch = 1;

      // 尝试使用中文语音
      const voices = this.synthesis!.getVoices();
      const chineseVoice = voices.find(voice => 
        voice.lang.includes('zh') || voice.lang.includes('CN')
      );
      if (chineseVoice) {
        utterance.voice = chineseVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = (event) => reject(event.error);

      this.synthesis!.speak(utterance);
    });
  }

  stopSpeaking(): void {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }

  getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!this.synthesis) {
      return [];
    }
    return this.synthesis.getVoices();
  }

  isRecognitionSupported(): boolean {
    return this.isSupported;
  }

  isSynthesisSupported(): boolean {
    return this.synthesis !== null;
  }

  isCurrentlyListening(): boolean {
    return this.isListening;
  }
}

export const voiceService = new VoiceService();
export default voiceService;