// simple-api.ts
// 简化的OneNet API服务 - 参考uniapp-stm32实现

import { Logger } from '../utils/logger';
import { OneNetConfig, createCommonToken } from '../config/onenet-config';

export interface DeviceData {
  temperature: number | string;
  humidity: number | string;
  led: boolean;
  timestamp: number;
}

export class SimpleApiService {
  private token: string = '';
  private config = OneNetConfig;

  constructor() {
    this.initToken();
  }

  // 初始化Token
  private initToken(): void {
    try {
      const params = {
        author_key: this.config.authorKey,
        version: this.config.version,
        user_id: this.config.userId,
      };
      this.token = createCommonToken(params);
      Logger.logSystem('OneNet Token初始化成功');
    } catch (error) {
      Logger.logSystem(`Token初始化失败: ${error}`);
      console.error('Token初始化失败:', error);
    }
  }

  // 获取设备数据
  async fetchDeviceData(): Promise<DeviceData> {
    return new Promise((resolve, reject) => {
      Logger.logIoT('开始获取设备数据');

      wx.request({
        url: `${this.config.baseUrl}/thingmodel/query-device-property`,
        method: 'GET',
        data: {
          product_id: this.config.productId,
          device_name: this.config.deviceName,
        },
        header: {
          authorization: this.token,
        },
        success: (res: any) => {
          try {
            console.log('API响应:', res.data);

            if (res.statusCode !== 200) {
              throw new Error(
                `HTTP ${res.statusCode}: ${res.errMsg || '请求失败'}`
              );
            }

            if (res.data.code !== 0) {
              throw new Error(`API错误: ${res.data.msg || '未知错误'}`);
            }

            // 解析数据 - 参考uniapp-stm32的数据结构
            const rawData = res.data.data;
            if (!Array.isArray(rawData) || rawData.length < 3) {
              throw new Error('数据格式错误');
            }

            const deviceData: DeviceData = {
              temperature:
                rawData[this.config.dataMapping.temperature]?.value || '--',
              humidity:
                rawData[this.config.dataMapping.humidity]?.value || '--',
              led:
                rawData[this.config.dataMapping.led]?.value === 'true' ||
                rawData[this.config.dataMapping.led]?.value === true,
              timestamp: Date.now(),
            };

            Logger.logIoT(
              `设备数据获取成功: 温度${deviceData.temperature}°C, 湿度${
                deviceData.humidity
              }%, LED${deviceData.led ? '开启' : '关闭'}`
            );

            resolve(deviceData);
          } catch (error) {
            Logger.logIoT(`数据解析失败: ${error}`);
            reject(error);
          }
        },
        fail: (error: any) => {
          Logger.logIoT(`设备数据获取失败: ${error.errMsg}`);
          reject(new Error(`网络请求失败: ${error.errMsg}`));
        },
      });
    });
  }

  // 控制LED
  async controlLED(state: boolean): Promise<void> {
    return new Promise((resolve, reject) => {
      Logger.logIoT(`开始控制LED: ${state ? '开启' : '关闭'}`);

      wx.request({
        url: `${this.config.baseUrl}/thingmodel/set-device-property`,
        method: 'POST',
        data: {
          product_id: this.config.productId,
          device_name: this.config.deviceName,
          params: {
            led: state,
          },
        },
        header: {
          authorization: this.token,
          'Content-Type': 'application/json',
        },
        success: (res: any) => {
          try {
            console.log('LED控制响应:', res.data);

            if (res.statusCode !== 200) {
              throw new Error(
                `HTTP ${res.statusCode}: ${res.errMsg || '请求失败'}`
              );
            }

            if (res.data.code !== 0) {
              throw new Error(`API错误: ${res.data.msg || '未知错误'}`);
            }

            Logger.logIoT(`LED控制成功: ${state ? '已开启' : '已关闭'}`);
            resolve();
          } catch (error) {
            Logger.logIoT(`LED控制失败: ${error}`);
            reject(error);
          }
        },
        fail: (error: any) => {
          Logger.logIoT(`LED控制请求失败: ${error.errMsg}`);
          reject(new Error(`网络请求失败: ${error.errMsg}`));
        },
      });
    });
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
    return this.token ? 'connected' : 'disconnected';
  }

  // 刷新Token
  refreshToken(): void {
    this.initToken();
  }
}
