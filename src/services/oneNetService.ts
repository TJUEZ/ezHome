import CryptoJS from 'crypto-js';

// OneNet平台配置接口
export interface OneNetConfig {
  author_key: string;  // 用户密钥
  user_id: string;     // 用户ID
  product_id: string;  // 产品ID
  device_name: string; // 设备名称
  version?: string;    // API版本
}

// 设备属性数据接口
export interface DeviceProperty {
  identifier: string;
  value: any;
  time: string;
}

// API响应接口
export interface OneNetResponse<T = any> {
  errno: number;
  error?: string;
  data?: T;
}

// 设备数据响应
export interface DeviceDataResponse {
  data: DeviceProperty[];
}

class OneNetService {
  private config: OneNetConfig | null = null;
  private token: string = '';
  private baseUrl = 'http://localhost:3003/api/onenet';
  private pollingInterval: NodeJS.Timeout | null = null;
  private statusCallbacks: ((data: any) => void)[] = [];

  // 默认配置（来自Control-app）
  private defaultConfig: OneNetConfig = {
    author_key: 'D4U7t6qEjIknhY1UqmiN0XXSFU2+HL9bAA/3knmMYfcz1o2DTP+U8VNcoxKQUUt3',
    user_id: '460597',
    product_id: 'lR2YZECFrm',
    device_name: 'd1',
    version: '2022-05-01'
  };

  /**
   * 初始化OneNet服务配置
   */
  initialize(config?: Partial<OneNetConfig>): void {
    this.config = {
      ...this.defaultConfig,
      ...config,
      version: config?.version || '2022-05-01'
    };
    this.token = this.createCommonToken(this.config);
  }

  /**
   * 创建通用访问令牌（完全按照Control-app/key.js实现）
   */
  private createCommonToken(params: OneNetConfig): string {
    try {
      // 将base64编码的密钥解码为Buffer
      const access_key = CryptoJS.enc.Base64.parse(params.author_key);
      
      const version = params.version || '2022-05-01';
      let res = 'userid' + '/' + params.user_id;
      
      // 设置过期时间为1小时后
      const et = Math.ceil((Date.now() + 3600 * 1000) / 1000);
      const method = 'sha1';
      
      // 构建签名字符串
      const key = et + "\n" + method + "\n" + res + "\n" + version;
      
      // 使用HMAC-SHA1生成签名，完全按照原始实现
      let sign = CryptoJS.HmacSHA1(key, access_key).toString(CryptoJS.enc.Base64);
      
      // URL编码
      res = encodeURIComponent(res);
      sign = encodeURIComponent(sign);
      
      // 构建最终token
      const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${sign}`;
      
      console.log('OneNet Token生成成功:', token.substring(0, 50) + '...');
      return token;
    } catch (error) {
      console.error('创建OneNet令牌失败:', error);
      throw new Error('OneNet认证失败');
    }
  }

  /**
   * 检查服务是否已初始化
   */
  private checkInitialized(): void {
    if (!this.config || !this.token) {
      throw new Error('OneNet服务未初始化，请先调用initialize方法');
    }
  }

  /**
   * 获取设备属性数据
   */
  async getDeviceProperties(): Promise<DeviceDataResponse> {
    this.checkInitialized();
    
    try {
      const url = new URL(`${this.baseUrl}/query-device-property`);
      url.searchParams.append('product_id', this.config!.product_id);
      url.searchParams.append('device_name', this.config!.device_name);
      
      console.log('OneNet代理请求URL:', url.toString());
      console.log('OneNet Token:', this.token.substring(0, 50) + '...');
      
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'authorization': this.token,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('OneNet API响应状态:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('OneNet API错误响应:', errorText);
        throw new Error(`HTTP错误: ${response.status} - ${errorText}`);
      }
      
      const result: any = await response.json();
      console.log('OneNet API响应数据:', result);
      
      // OneNet API返回格式为 {code: 0, data: [...], msg: 'succ'}
      if (result.code !== 0) {
        throw new Error(result.msg || '获取设备数据失败');
      }
      
      return { data: result.data || [] };
    } catch (error) {
      console.error('获取设备属性失败:', error);
      throw error;
    }
  }

  /**
   * 设置设备属性
   */
  async setDeviceProperty(properties: Record<string, any>): Promise<boolean> {
    this.checkInitialized();
    
    try {
      const requestBody = {
        product_id: this.config!.product_id,
        device_name: this.config!.device_name,
        params: properties
      };
      
      console.log('OneNet设置属性请求:', requestBody);
      
      // 创建AbortController用于超时控制
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
        console.error('OneNet设置属性请求超时');
      }, 12000); // 12秒超时，比后端稍长
      
      try {
        const response = await fetch(`${this.baseUrl}/set-device-property`, {
          method: 'POST',
          headers: {
            'authorization': this.token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        console.log('OneNet设置属性响应状态:', response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('OneNet设置属性错误响应:', errorText);
          
          // 处理特定的HTTP状态码
          if (response.status === 408) {
            throw new Error('设备响应超时，请检查设备连接状态');
          } else if (response.status >= 500) {
            throw new Error('服务器内部错误，请稍后重试');
          } else {
            throw new Error(`HTTP错误: ${response.status} - ${errorText}`);
          }
        }
        
        const result: any = await response.json();
        console.log('OneNet设置属性响应数据:', result);
        
        // OneNet API返回格式为 {code: 0, msg: 'succ'}
        if (result.code !== 0) {
          const errorMsg = result.msg || '设置设备属性失败';
          console.error('OneNet API返回错误:', errorMsg);
          throw new Error(errorMsg);
        }
        
        console.log('设备属性设置成功:', properties);
        return true;
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        
        if (fetchError.name === 'AbortError') {
          throw new Error('属性设置失败:设备响应超时');
        }
        
        throw fetchError;
      }
    } catch (error) {
      console.error('设置设备属性失败:', error);
      throw error;
    }
  }

  /**
   * 控制LED开关
   */
  async controlLED(state: boolean): Promise<boolean> {
    return this.setDeviceProperty({ led: state });
  }

  /**
   * 获取传感器数据（温度、湿度）
   */
  async getSensorData(): Promise<{ temperature: number; humidity: number; ledStatus: boolean }> {
    const response = await this.getDeviceProperties();
    
    // 根据原Control-app的数据结构解析
    const data = response.data;
    
    return {
      temperature: data[2]?.value || 0,  // 温度数据在索引2
      humidity: data[0]?.value || 0,     // 湿度数据在索引0
      ledStatus: data[1]?.value === 'true' || data[1]?.value === true  // LED状态在索引1
    };
  }

  /**
   * 测试设备连接
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.getDeviceProperties();
      return true;
    } catch (error) {
      console.error('设备连接测试失败:', error);
      return false;
    }
  }

  /**
   * 获取当前配置
   */
  getConfig(): OneNetConfig | null {
    return this.config;
  }

  /**
   * 开始实时状态同步
   */
  startRealTimeSync(interval: number = 3000): void {
    this.checkInitialized();
    
    if (this.pollingInterval) {
      this.stopRealTimeSync();
    }
    
    this.pollingInterval = setInterval(async () => {
      try {
        const data = await this.getSensorData();
        this.statusCallbacks.forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error('状态回调执行失败:', error);
          }
        });
      } catch (error) {
        console.error('实时同步失败:', error);
      }
    }, interval);
  }

  /**
   * 停止实时状态同步
   */
  stopRealTimeSync(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  /**
   * 添加状态变化回调
   */
  onStatusChange(callback: (data: any) => void): () => void {
    this.statusCallbacks.push(callback);
    
    // 返回取消订阅函数
    return () => {
      const index = this.statusCallbacks.indexOf(callback);
      if (index > -1) {
        this.statusCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * 设置空调温度（为OLED显示预留）
   */
  async setAirConditionerTemperature(temperature: number): Promise<boolean> {
    return this.setDeviceProperty({ ac_temp: temperature });
  }

  /**
   * 获取空调温度
   */
  async getAirConditionerTemperature(): Promise<number> {
    const response = await this.getDeviceProperties();
    const data = response.data;
    
    // 查找空调温度属性
    const acTempProperty = data.find(prop => prop.identifier === 'ac_temp');
    return acTempProperty?.value || 25; // 默认25度
  }

  /**
   * 控制多个LED（为LED扩展预留）
   */
  async controlMultipleLEDs(ledStates: Record<string, boolean>): Promise<boolean> {
    return this.setDeviceProperty(ledStates);
  }

  /**
   * 获取所有LED状态
   */
  async getAllLEDStates(): Promise<Record<string, boolean>> {
    const response = await this.getDeviceProperties();
    const data = response.data;
    
    const ledStates: Record<string, boolean> = {};
    data.forEach(prop => {
      if (prop.identifier.startsWith('led')) {
        ledStates[prop.identifier] = prop.value === 'true' || prop.value === true;
      }
    });
    
    return ledStates;
  }

  /**
   * 清除配置
   */
  clearConfig(): void {
    this.stopRealTimeSync();
    this.statusCallbacks = [];
    this.config = null;
    this.token = '';
  }
}

// 导出单例实例
export const oneNetService = new OneNetService();
export default oneNetService;