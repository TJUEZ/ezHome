import CryptoJS from 'crypto-js';

// OneNet平台配置接口
export interface OneNetConfig {
  authorKey: string;  // 用户密钥
  userId: string;     // 用户ID
  productId: string;  // 产品ID
  deviceName: string; // 设备名称
  version?: string;   // API版本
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
  private baseUrl = 'https://iot-api.heclouds.com';

  /**
   * 初始化OneNet服务配置
   */
  initialize(config: OneNetConfig): void {
    this.config = {
      ...config,
      version: config.version || '2022-05-01'
    };
    this.token = this.createCommonToken(this.config);
  }

  /**
   * 创建通用访问令牌（移植自原Control-app）
   */
  private createCommonToken(params: OneNetConfig): string {
    try {
      // 将base64编码的密钥解码
      const accessKey = CryptoJS.enc.Base64.parse(params.authorKey);
      
      const version = params.version || '2022-05-01';
      let res = 'userid' + '/' + params.userId;
      
      // 设置过期时间为1年后
      const et = Math.ceil((Date.now() + 365 * 24 * 3600 * 1000) / 1000);
      const method = 'sha1';
      
      // 构建签名字符串
      const key = et + "\n" + method + "\n" + res + "\n" + version;
      
      // 使用HMAC-SHA1生成签名
      const sign = CryptoJS.HmacSHA1(key, accessKey).toString(CryptoJS.enc.Base64);
      
      // URL编码
      res = encodeURIComponent(res);
      const encodedSign = encodeURIComponent(sign);
      
      // 构建最终token
      const token = `version=${version}&res=${res}&et=${et}&method=${method}&sign=${encodedSign}`;
      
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
      const response = await fetch(`${this.baseUrl}/thingmodel/query-device-property`, {
        method: 'GET',
        headers: {
          'Authorization': this.token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          product_id: this.config!.productId,
          device_name: this.config!.deviceName
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP错误: ${response.status}`);
      }
      
      const result: OneNetResponse<DeviceProperty[]> = await response.json();
      
      if (result.errno !== 0) {
        throw new Error(result.error || '获取设备数据失败');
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
      const response = await fetch(`${this.baseUrl}/thingmodel/set-device-property`, {
        method: 'POST',
        headers: {
          'Authorization': this.token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          product_id: this.config!.productId,
          device_name: this.config!.deviceName,
          params: properties
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP错误: ${response.status}`);
      }
      
      const result: OneNetResponse = await response.json();
      
      if (result.errno !== 0) {
        throw new Error(result.error || '设置设备属性失败');
      }
      
      return true;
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
   * 清除配置
   */
  clearConfig(): void {
    this.config = null;
    this.token = '';
  }
}

// 导出单例实例
export const oneNetService = new OneNetService();
export default oneNetService;