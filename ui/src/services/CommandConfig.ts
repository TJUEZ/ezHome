/**
 * 指令解析配置文件
 * 用于管理同义词、指令模板和匹配规则
 */

export interface CommandConfig {
  deviceSynonyms: Record<string, string[]>;
  roomSynonyms: Record<string, string[]>;
  actionSynonyms: Record<string, string[]>;
  scopeSynonyms: Record<string, string[]>;
  commandTemplates: CommandTemplate[];
}

export interface CommandTemplate {
  id: string;
  pattern: string;
  type: 'global' | 'room' | 'device';
  action: 'on' | 'off';
  variables: Record<string, string[]>;
}

/**
 * 默认指令配置
 */
export const DEFAULT_COMMAND_CONFIG: CommandConfig = {
  // 设备类型同义词
  deviceSynonyms: {
    '设备': ['设备', '电器', '家电', '家具', '电子设备'],
    '灯': ['灯', '灯光', '照明', '电灯'],
    '空调': ['空调', '冷气', '暖气', 'AC'],
    '风扇': ['风扇', '电扇', '吊扇'],
    '插座': ['插座', '电源', '开关']
  },

  // 房间同义词
  roomSynonyms: {
    '客厅': ['客厅', '大厅', '起居室', '会客厅'],
    '卧室': ['卧室', '睡房', '房间', '寝室'],
    '主人房': ['主人房', '主卧', '主卧室', '主人卧室'],
    '厨房': ['厨房', '灶间', '烹饪间'],
    '卫生间': ['卫生间', '洗手间', '厕所', '浴室'],
    '书房': ['书房', '工作室', '办公室'],
    '阳台': ['阳台', '露台', '晾台']
  },

  // 动作同义词
  actionSynonyms: {
    '打开': ['打开', '开启', '启动', '开', '打开', '开始', '激活', '运行'],
    '关闭': ['关闭', '关掉', '关', '停止', '关上', '断开', '切断', '停', '熄灭', '关停']
  },

  // 范围同义词
  scopeSynonyms: {
    '所有': ['所有', '全部', '整个', '全体'],
    '部分': ['部分', '一些', '某些'],
    '全家': ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里'],
    '家中': ['家中', '家里', '屋内', '室内']
  },

  // 指令模板
  commandTemplates: [
    {
      id: 'global_off',
      pattern: '{action}{scope}{device}',
      type: 'global',
      action: 'off',
      variables: {
        action: ['关闭', '关掉', '关'],
        scope: ['所有', '全部'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'global_on',
      pattern: '{action}{scope}{device}',
      type: 'global',
      action: 'on',
      variables: {
        action: ['打开', '开启', '启动'],
        scope: ['所有', '全部'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'global_off_with_scope',
      pattern: '{action}{globalScope}的{scope}{device}',
      type: 'global',
      action: 'off',
      variables: {
        action: ['关闭', '关掉', '关'],
        globalScope: ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内'],
        scope: ['所有', '全部', '整个', '全体'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'global_on_with_scope',
      pattern: '{action}{globalScope}的{scope}{device}',
      type: 'global',
      action: 'on',
      variables: {
        action: ['打开', '开启', '启动'],
        globalScope: ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内'],
        scope: ['所有', '全部', '整个', '全体'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'global_off_reverse',
      pattern: '{globalScope}{scope}{device}{action}',
      type: 'global',
      action: 'off',
      variables: {
        globalScope: ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内'],
        scope: ['所有', '全部', '整个', '全体'],
        device: ['设备', '电器', '家电', '家具'],
        action: ['关闭', '关掉', '关']
      }
    },
    {
      id: 'global_on_reverse',
      pattern: '{globalScope}{scope}{device}{action}',
      type: 'global',
      action: 'on',
      variables: {
        globalScope: ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内'],
        scope: ['所有', '全部', '整个', '全体'],
        device: ['设备', '电器', '家电', '家具'],
        action: ['打开', '开启', '启动']
      }
    },
    {
      id: 'global_off_simple_scope',
      pattern: '{globalScope}{action}',
      type: 'global',
      action: 'off',
      variables: {
        globalScope: ['全家关闭', '全屋关闭', '整个家关闭', '家里关闭', '屋里关闭', '全部关闭', '所有关闭'],
        action: [''] // 空字符串，因为动作已包含在globalScope中
      }
    },
    {
      id: 'global_on_simple_scope',
      pattern: '{globalScope}{action}',
      type: 'global',
      action: 'on',
      variables: {
        globalScope: ['全家打开', '全屋打开', '整个家打开', '家里打开', '屋里打开', '全部打开', '所有打开'],
        action: [''] // 空字符串，因为动作已包含在globalScope中
      }
    },
    {
      id: 'global_off_flexible',
      pattern: '{action}.*{globalScope}.*{scope}.*{device}',
      type: 'global',
      action: 'off',
      variables: {
        action: ['关闭', '关掉', '关', '停止'],
        globalScope: ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内'],
        scope: ['所有', '全部', '整个', '全体'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'global_on_flexible',
      pattern: '{action}.*{globalScope}.*{scope}.*{device}',
      type: 'global',
      action: 'on',
      variables: {
        action: ['打开', '开启', '启动', '开'],
        globalScope: ['全家', '全屋', '整个家', '整栋房子', '整个房子', '家里', '屋里', '家中', '屋内', '室内'],
        scope: ['所有', '全部', '整个', '全体'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'room_off',
      pattern: '{action}{room}的{scope}{device}',
      type: 'room',
      action: 'off',
      variables: {
        action: ['关闭', '关掉', '关'],
        scope: ['所有', '全部'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'room_on',
      pattern: '{action}{room}的{scope}{device}',
      type: 'room',
      action: 'on',
      variables: {
        action: ['打开', '开启', '启动'],
        scope: ['所有', '全部'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'room_off_comma',
      pattern: '{action}{room}[，,]\\s*{scope}{device}',
      type: 'room',
      action: 'off',
      variables: {
        action: ['关闭', '关掉', '关'],
        scope: ['所有', '全部'],
        device: ['设备', '电器', '家电', '家具']
      }
    },
    {
      id: 'room_on_comma',
      pattern: '{action}{room}[，,]\\s*{scope}{device}',
      type: 'room',
      action: 'on',
      variables: {
        action: ['打开', '开启', '启动'],
        scope: ['所有', '全部'],
        device: ['设备', '电器', '家电', '家具']
      }
    }
  ]
};

/**
 * 字符串相似度计算（编辑距离）
 */
export function calculateSimilarity(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  
  if (len1 === 0) return len2;
  if (len2 === 0) return len1;
  
  const matrix = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(null));
  
  for (let i = 0; i <= len1; i++) matrix[i][0] = i;
  for (let j = 0; j <= len2; j++) matrix[0][j] = j;
  
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  
  const maxLen = Math.max(len1, len2);
  return (maxLen - matrix[len1][len2]) / maxLen;
}

/**
 * 模糊匹配函数
 */
export function fuzzyMatch(input: string, candidates: string[], threshold: number = 0.6): string | null {
  let bestMatch = null;
  let bestScore = 0;
  
  for (const candidate of candidates) {
    const score = calculateSimilarity(input.toLowerCase(), candidate.toLowerCase());
    if (score > bestScore && score >= threshold) {
      bestScore = score;
      bestMatch = candidate;
    }
  }
  
  return bestMatch;
}