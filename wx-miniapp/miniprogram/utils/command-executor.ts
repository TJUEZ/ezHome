// command-executor.ts
// 统一的智能控制指令执行器 - TypeScript版本

import { Logger } from './logger';

export class CommandExecutor {
  private page: any;

  constructor(pageInstance: any) {
    this.page = pageInstance;
  }

  // 执行LED开启操作
  async turnOnLED(source: string): Promise<boolean> {
    try {
      Logger.logIoT(`${source}命令: 开启LED`);

      if (this.page.apiService) {
        await this.page.apiService.controlLED(true);
        this.page.setData({ ledState: true });
      } else {
        // 备用方案
        this.page.setData({ ledState: true });
      }

      Logger.logIoT(`${source}控制LED开启成功`);
      wx.showToast({
        title: 'LED已开启',
        icon: 'success',
      });
      return true;
    } catch (error) {
      Logger.logIoT(`${source}控制LED开启失败: ${error}`);
      wx.showToast({
        title: 'LED开启失败',
        icon: 'error',
      });
      return false;
    }
  }

  // 执行LED关闭操作
  async turnOffLED(source: string): Promise<boolean> {
    try {
      Logger.logIoT(`${source}命令: 关闭LED`);

      if (this.page.apiService) {
        await this.page.apiService.controlLED(false);
        this.page.setData({ ledState: false });
      } else {
        // 备用方案
        this.page.setData({ ledState: false });
      }

      Logger.logIoT(`${source}控制LED关闭成功`);
      wx.showToast({
        title: 'LED已关闭',
        icon: 'success',
      });
      return true;
    } catch (error) {
      Logger.logIoT(`${source}控制LED关闭失败: ${error}`);
      wx.showToast({
        title: 'LED关闭失败',
        icon: 'error',
      });
      return false;
    }
  }

  // 执行数据刷新操作
  async executeRefresh(source: string): Promise<boolean> {
    try {
      Logger.logIoT(`${source}命令: 刷新数据`);
      await this.page.fetchDeviceData();
      Logger.logIoT(`${source}刷新数据成功`);
      wx.showToast({
        title: '数据已刷新',
        icon: 'success',
      });
      return true;
    } catch (error) {
      Logger.logIoT(`${source}刷新数据失败: ${error}`);
      wx.showToast({
        title: '数据刷新失败',
        icon: 'error',
      });
      return false;
    }
  }

  // 显示状态信息
  showStatus(source: string): boolean {
    const ledStatus = this.page.data.ledState ? '开启' : '关闭';
    const temperature = this.page.data.temperature;
    const humidity = this.page.data.humidity;

    Logger.logIoT(
      `${source}命令: 显示状态 - LED: ${ledStatus}, 温度: ${temperature}°C, 湿度: ${humidity}%`
    );

    wx.showModal({
      title: '设备状态',
      content: `LED: ${ledStatus}\n温度: ${temperature}°C\n湿度: ${humidity}%`,
      showCancel: false,
    });

    return true;
  }

  // 停止操作
  stopOperation(source: string): boolean {
    Logger.logIoT(`${source}命令: 停止操作`);
    wx.showToast({
      title: '操作已停止',
      icon: 'success',
    });
    return true;
  }
}

// 语音命令执行函数
export function executeVoiceCommand(command: string, pageInstance: any): void {
  const executor = new CommandExecutor(pageInstance);
  const lowerCommand = command.toLowerCase();

  Logger.logVoice(`执行语音命令: ${command}`);

  if (
    lowerCommand.includes('开灯') ||
    lowerCommand.includes('打开灯') ||
    lowerCommand.includes('turn on')
  ) {
    executor.turnOnLED('语音');
  } else if (
    lowerCommand.includes('关灯') ||
    lowerCommand.includes('关闭灯') ||
    lowerCommand.includes('turn off')
  ) {
    executor.turnOffLED('语音');
  } else if (
    lowerCommand.includes('刷新') ||
    lowerCommand.includes('更新') ||
    lowerCommand.includes('refresh')
  ) {
    executor.executeRefresh('语音');
  } else if (lowerCommand.includes('状态') || lowerCommand.includes('status')) {
    executor.showStatus('语音');
  } else {
    Logger.logVoice(`未识别的语音命令: ${command}`);
    wx.showToast({
      title: '未识别的命令',
      icon: 'none',
    });
  }
}

// 手势命令执行函数
export function executeGestureCommand(
  gesture: string,
  pageInstance: any
): void {
  const executor = new CommandExecutor(pageInstance);

  Logger.logGesture(`执行手势命令: ${gesture}`);

  switch (gesture) {
    case 'thumbs_up':
      executor.turnOnLED('手势');
      break;
    case 'thumbs_down':
      executor.turnOffLED('手势');
      break;
    case 'open_palm':
      executor.executeRefresh('手势');
      break;
    case 'peace':
      executor.showStatus('手势');
      break;
    case 'fist':
      executor.stopOperation('手势');
      break;
    default:
      Logger.logGesture(`未识别的手势: ${gesture}`);
      wx.showToast({
        title: '未识别的手势',
        icon: 'none',
      });
  }
}

// 动作命令执行函数
export function executeMotionCommand(motion: string, pageInstance: any): void {
  const executor = new CommandExecutor(pageInstance);

  Logger.logMotion(`执行动作命令: ${motion}`);

  switch (motion) {
    case 'shake':
      executor.executeRefresh('动作');
      break;
    case 'tilt_left':
      executor.turnOffLED('动作');
      break;
    case 'tilt_right':
      executor.turnOnLED('动作');
      break;
    default:
      Logger.logMotion(`未识别的动作: ${motion}`);
  }
}
