// 统一导出所有工具模块
export * from '../config/gestureConfig';
export * from './logger';

// 创建默认导出的工具实例
import { Logger } from './logger';

// 导出单例实例
export const log = Logger.getInstance();