// api.ts
// OneNet API服务 - 微信小程序版本

import { AuthService, OneNetConfig } from './auth';
import { Logger } from '../utils/logger';

export interface DeviceData {
  temperature: number | string;
  humidity: number | string;
  led: boolean;
  timestamp: number;
}

export interface ApiResponse<T = any> {
  code: number;
  msg: string;
  data: T;
}

export class ApiService {
  private authService: AuthService;
  private config: OneNetConfig;
  private baseUrl = 'https://iot-api.heclouds.com';
  private currentToken = '';
  private retryCount = 0;
  private maxRetries = 3;

  constructor(config: OneNetConfig) {
    this.config = config;
    this.authService = new AuthService(config);
  }

  // 初始化服务
  async init(): Promise<void> {
    try {
      await this.refreshToken();
      Logger.logSystem('API服务初始化成功');
    } catch (error) {
      Logger.logSystem(`API服务初始化失败: ${error}`);
      throw error;
    }
  }

  // 刷新认证Token
  async refreshToken(): Promise<string> {
    try {
      this.currentToken = await this.authService.generateToken();
      Logger.logSystem('认证Token刷新成功');
      return this.currentToken;
    } catch (error) {
      Logger.logSystem(`Token刷新失败: ${error}`);
      throw error;
    }
  }

  // 通用请求方法
  private async request<T = any>(
    url: string,
    options: WechatMiniprogram.RequestOption = {}
  ): Promise<T> {
    // 检查Token有效性
    if (!this.authService.isTokenValid(this.currentToken)) {
      await this.refreshToken();
    }

    const requestOptions: WechatMiniprogram.RequestOption = {
      url: `${this.baseUrl}${url}`,
      method: options.method || 'GET',
      header: {
        authorization: this.currentToken,
        'Content-Type': 'application/json',
        ...options.header,
      },
      data: options.data,
      timeout: 10000, // 10秒超时
      ...options,
    };

    return new Promise((resolve, reject) => {
      wx.request({
        ...requestOptions,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(res.data as T);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${res.errMsg}`));
          }
        },
        fail: (error) => {
          reject(new Error(`请求失败: ${error.errMsg}`));
        },
      });
    });
  }

  // 带重试的请求方法
  private async requestWithRetry<T = any>(
    url: string,
    options: WechatMiniprogram.RequestOption = {},
    retryCount = 0
  ): Promise<T> {
    try {
      return await this.request<T>(url, options);
    } catch (error) {
      console.error(
        `请求失败 (尝试 ${retryCount + 1}/${this.maxRetries + 1}):`,
        error
      );

      if (retryCount < this.maxRetries) {
        // 指数退避重试
        const delay = Math.pow(2, retryCount) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));

        // 如果是认证错误，刷新Token
        if (error.message.includes('401') || error.message.includes('403')) {
          await this.refreshToken();
        }

        return this.requestWithRetry(url, options, retryCount + 1);
      }

      throw error;
    }
  }

  // 获取设备数据
  async fetchDeviceData(): Promise<DeviceData> {
    try {
      Logger.logIoT('开始获取设备数据');

      const url = `/thingmodel/query-device-property`;
      const params = {
        product_id: this.config.productId,
        device_name: this.config.deviceName,
      };

      const queryString = Object.entries(params)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&');

      const response = await this.requestWithRetry<ApiResponse>(
        `${url}?${queryString}`
      );

      if (response.code !== 0) {
        throw new Error(`API错误: ${response.msg}`);
      }

      // 解析设备数据
      const deviceData = this.parseDeviceData(response.data);
      Logger.logIoT(
        `设备数据获取成功: 温度${deviceData.temperature}°C, 湿度${
          deviceData.humidity
        }%, LED${deviceData.led ? '开启' : '关闭'}`
      );

      return deviceData;
    } catch (error) {
      Logger.logIoT(`设备数据获取失败: ${error}`);
      throw error;
    }
  }

  // 解析设备数据
  private parseDeviceData(data: any): DeviceData {
    try {
      if (!data || !Array.isArray(data)) {
        throw new Error('数据格式错误');
      }

      // 根据OneNet数据格式解析
      // data[0]: 湿度, data[1]: LED状态, data[2]: 温度
      const humidity = data[0]?.value || '--';
      const led = data[1]?.value === 'true' || data[1]?.value === true;
      const temperature = data[2]?.value || '--';

      return {
        temperature,
        humidity,
        led,
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('数据解析失败:', error);
      // 返回默认数据
      return {
        temperature: '--',
        humidity: '--',
        led: false,
        timestamp: Date.now(),
      };
    }
  }

  // 控制LED
  async controlLED(state: boolean): Promise<void> {
    try {
      Logger.logIoT(`开始控制LED: ${state ? '开启' : '关闭'}`);

      const url = `/thingmodel/set-device-property`;
      const requestData = {
        product_id: this.config.productId,
        device_name: this.config.deviceName,
        params: {
          led: state,
        },
      };

      const response = await this.requestWithRetry<ApiResponse>(url, {
        method: 'POST',
        data: requestData,
      });

      if (response.code !== 0) {
        throw new Error(`LED控制失败: ${response.msg}`);
      }

      Logger.logIoT(`LED控制成功: ${state ? '已开启' : '已关闭'}`);
    } catch (error) {
      Logger.logIoT(`LED控制失败: ${error}`);
      throw error;
    }
  }

  // 测试连接
  async testConnection(): Promise<boolean> {
    try {
      await this.fetchDeviceData();
      return true;
    } catch (error) {
      console.error('连接测试失败:', error);
      return false;
    }
  }

  // 获取连接状态
  getConnectionStatus(): 'connected' | 'disconnected' | 'connecting' {
    if (!this.currentToken) {
      return 'disconnected';
    }

    if (!this.authService.isTokenValid(this.currentToken)) {
      return 'disconnected';
    }

    return 'connected';
  }

  // 错误分类
  classifyError(error: any): {
    type: 'network' | 'auth' | 'api' | 'timeout' | 'unknown';
    message: string;
    suggestion: string;
  } {
    const errorMessage = error.message || error.toString();

    if (errorMessage.includes('timeout') || errorMessage.includes('超时')) {
      return {
        type: 'timeout',
        message: '请求超时',
        suggestion: '请检查网络连接后重试',
      };
    }

    if (errorMessage.includes('401') || errorMessage.includes('403')) {
      return {
        type: 'auth',
        message: '认证失败',
        suggestion: '正在重新获取认证信息',
      };
    }

    if (errorMessage.includes('404')) {
      return {
        type: 'api',
        message: 'API接口不存在',
        suggestion: '请联系技术支持',
      };
    }

    if (errorMessage.includes('网络') || errorMessage.includes('network')) {
      return {
        type: 'network',
        message: '网络连接失败',
        suggestion: '请检查网络设置',
      };
    }

    return {
      type: 'unknown',
      message: errorMessage,
      suggestion: '请稍后重试',
    };
  }

  // 获取统计信息
  getStats(): {
    totalRequests: number;
    successRequests: number;
    failedRequests: number;
    lastRequestTime: number | null;
  } {
    // 简化版统计信息
    return {
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      lastRequestTime: null,
    };
  }
}
