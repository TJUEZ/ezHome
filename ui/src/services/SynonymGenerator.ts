/**
 * 智能同义词生成器
 * 基于现有指令模板生成更多的同义表达
 */

import { CommandConfig, CommandTemplate } from './CommandConfig';

export class SynonymGenerator {
  private config: CommandConfig;

  constructor(config: CommandConfig) {
    this.config = config;
  }

  /**
   * 生成全局指令的所有可能同义表达
   */
  generateGlobalCommandSynonyms(): string[] {
    const synonyms: string[] = [];
    
    // 基础模式：动作 + 范围 + 设备
    const actions = this.config.actionSynonyms['关闭'] || [];
    const scopes = this.config.scopeSynonyms['所有'] || [];
    const globalScopes = this.config.scopeSynonyms['全家'] || [];
    const devices = this.config.deviceSynonyms['设备'] || [];
    
    // 生成基础组合
    for (const action of actions) {
      for (const scope of scopes) {
        for (const device of devices) {
          synonyms.push(`${action}${scope}${device}`);
        }
      }
    }
    
    // 生成带全局范围的组合
    for (const action of actions) {
      for (const globalScope of globalScopes) {
        for (const scope of scopes) {
          for (const device of devices) {
            synonyms.push(`${action}${globalScope}的${scope}${device}`);
            synonyms.push(`${action}${globalScope}${scope}${device}`);
            synonyms.push(`${globalScope}的${scope}${device}${action}`);
            synonyms.push(`${globalScope}${scope}${device}${action}`);
          }
        }
      }
    }
    
    // 生成简化表达
    for (const action of actions) {
      for (const globalScope of globalScopes) {
        synonyms.push(`${action}${globalScope}`);
        synonyms.push(`${globalScope}${action}`);
      }
    }
    
    // 生成自然语言变体
    const naturalVariants = this.generateNaturalVariants(synonyms);
    synonyms.push(...naturalVariants);
    
    return [...new Set(synonyms)];
  }

  /**
   * 生成自然语言变体
   */
  private generateNaturalVariants(baseSynonyms: string[]): string[] {
    const variants: string[] = [];
    
    // 添加常见的自然语言连接词
    const connectors = ['', '一下', '吧', '了', '呢'];
    const prefixes = ['', '请', '帮我', '麻烦'];
    const suffixes = ['', '谢谢', '好吗', '可以吗'];
    
    for (const synonym of baseSynonyms) {
      for (const prefix of prefixes) {
        for (const connector of connectors) {
          for (const suffix of suffixes) {
            if (prefix || connector || suffix) {
              variants.push(`${prefix}${synonym}${connector}${suffix}`);
            }
          }
        }
      }
    }
    
    return variants;
  }

  /**
   * 生成特定动作的所有同义表达
   */
  generateActionSynonyms(action: 'on' | 'off'): string[] {
    const synonyms: string[] = [];
    const actionKey = action === 'on' ? '打开' : '关闭';
    const actions = this.config.actionSynonyms[actionKey] || [];
    
    // 全局指令
    const globalSynonyms = this.generateGlobalSynonymsForAction(actions);
    synonyms.push(...globalSynonyms);
    
    return [...new Set(synonyms)];
  }

  /**
   * 为特定动作生成全局同义词
   */
  private generateGlobalSynonymsForAction(actions: string[]): string[] {
    const synonyms: string[] = [];
    const scopes = this.config.scopeSynonyms['所有'] || [];
    const globalScopes = this.config.scopeSynonyms['全家'] || [];
    const devices = this.config.deviceSynonyms['设备'] || [];
    
    for (const action of actions) {
      // 简单组合
      for (const scope of scopes) {
        for (const device of devices) {
          synonyms.push(`${action}${scope}${device}`);
        }
      }
      
      // 复杂组合
      for (const globalScope of globalScopes) {
        synonyms.push(`${action}${globalScope}`);
        
        for (const scope of scopes) {
          for (const device of devices) {
            synonyms.push(`${action}${globalScope}的${scope}${device}`);
            synonyms.push(`${action}${globalScope}里的${scope}${device}`);
            synonyms.push(`${action}${globalScope}中的${scope}${device}`);
            synonyms.push(`把${globalScope}的${scope}${device}${action}`);
            synonyms.push(`将${globalScope}的${scope}${device}${action}`);
          }
        }
      }
    }
    
    return synonyms;
  }

  /**
   * 扩展现有配置的同义词
   */
  expandConfigSynonyms(): CommandConfig {
    const expandedConfig = { ...this.config };
    
    // 扩展动作同义词
    expandedConfig.actionSynonyms = {
      ...expandedConfig.actionSynonyms,
      '打开': [...(expandedConfig.actionSynonyms['打开'] || []), '开启', '启动', '开', '开始', '激活', '运行', '启用'],
      '关闭': [...(expandedConfig.actionSynonyms['关闭'] || []), '关掉', '关', '停止', '关上', '断开', '切断', '停', '熄灭', '关停', '停用', '禁用']
    };
    
    // 扩展范围同义词
    expandedConfig.scopeSynonyms = {
      ...expandedConfig.scopeSynonyms,
      '所有': [...(expandedConfig.scopeSynonyms['所有'] || []), '全部', '整个', '全体', '一切', '每个', '各个'],
      '全家': [...(expandedConfig.scopeSynonyms['全家'] || []), '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内', '整套房子']
    };
    
    // 扩展设备同义词
    expandedConfig.deviceSynonyms = {
      ...expandedConfig.deviceSynonyms,
      '设备': [...(expandedConfig.deviceSynonyms['设备'] || []), '电器', '家电', '家具', '电子设备', '电子产品', '智能设备', '家用电器']
    };
    
    return expandedConfig;
  }

  /**
   * 生成测试用例
   */
  generateTestCases(): { input: string; expected: { type: string; action: string } }[] {
    const testCases = [];
    
    // 生成关闭指令测试用例
    const offSynonyms = this.generateActionSynonyms('off');
    for (const synonym of offSynonyms.slice(0, 20)) { // 限制数量
      testCases.push({
        input: synonym,
        expected: { type: 'global', action: 'off' }
      });
    }
    
    // 生成打开指令测试用例
    const onSynonyms = this.generateActionSynonyms('on');
    for (const synonym of onSynonyms.slice(0, 20)) { // 限制数量
      testCases.push({
        input: synonym,
        expected: { type: 'global', action: 'on' }
      });
    }
    
    return testCases;
  }
}

/**
 * 创建默认的同义词生成器实例
 */
export function createSynonymGenerator(config: CommandConfig): SynonymGenerator {
  return new SynonymGenerator(config);
}