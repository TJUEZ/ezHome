/**
 * 健康监测接口定义
 * 定义健康数据收集、分析和提醒功能的接口
 */

// 健康监测管理器接口
export interface IHealthMonitor {
  // 监测控制
  startMonitoring(userId: string): Promise<boolean>;
  stopMonitoring(userId: string): Promise<boolean>;
  pauseMonitoring(userId: string): Promise<boolean>;
  resumeMonitoring(userId: string): Promise<boolean>;
  
  // 数据收集
  collectHealthData(userId: string, data: HealthData): Promise<boolean>;
  getHealthData(userId: string, timeRange?: TimeRange): Promise<HealthData[]>;
  
  // 提醒管理
  checkReminders(userId: string): Promise<HealthReminder[]>;
  dismissReminder(userId: string, reminderId: string): Promise<boolean>;
  
  // 配置管理
  updateSettings(userId: string, settings: HealthSettings): Promise<boolean>;
  getSettings(userId: string): Promise<HealthSettings>;
  
  // 事件回调
  onHealthAlert(callback: (alert: HealthAlert) => void): void;
  onReminderTriggered(callback: (reminder: HealthReminder) => void): void;
  onDataCollected(callback: (data: HealthData) => void): void;
}

// 健康数据接口
export interface HealthData {
  userId: string;
  timestamp: Date;
  dataType: HealthDataType;
  value: any;
  unit?: string;
  source: DataSource;
  metadata?: Record<string, any>;
}

// 健康数据类型枚举
export enum HealthDataType {
  SITTING_DURATION = "sitting_duration",
  HEART_RATE = "heart_rate",
  STEPS = "steps",
  SLEEP_DURATION = "sleep_duration",
  ACTIVITY_LEVEL = "activity_level",
  HAND_WASH_EVENT = "hand_wash_event",
  POSTURE = "posture",
  STRESS_LEVEL = "stress_level",
  HYDRATION = "hydration",
  CUSTOM = "custom"
}

// 数据来源枚举
export enum DataSource {
  WEARABLE_DEVICE = "wearable_device",
  SMARTPHONE = "smartphone",
  MANUAL_INPUT = "manual_input",
  EXTERNAL_SENSOR = "external_sensor",
  ESTIMATED = "estimated"
}

// 时间范围接口
export interface TimeRange {
  start: Date;
  end: Date;
}

// 健康提醒接口
export interface HealthReminder {
  id: string;
  userId: string;
  type: ReminderType;
  title: string;
  message: string;
  severity: AlertSeverity;
  triggeredAt: Date;
  dismissed: boolean;
  dismissedAt?: Date;
  actionRequired?: boolean;
  metadata?: Record<string, any>;
}

// 提醒类型枚举
export enum ReminderType {
  SITTING_REMINDER = "sitting_reminder",
  HAND_WASH_REMINDER = "hand_wash_reminder",
  HYDRATION_REMINDER = "hydration_reminder",
  EXERCISE_REMINDER = "exercise_reminder",
  POSTURE_REMINDER = "posture_reminder",
  MEDICATION_REMINDER = "medication_reminder",
  CUSTOM = "custom"
}

// 健康警报接口
export interface HealthAlert {
  id: string;
  userId: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  triggeredAt: Date;
  acknowledged: boolean;
  acknowledgedAt?: Date;
  data?: HealthData;
  recommendations?: string[];
}

// 警报类型枚举
export enum AlertType {
  PROLONGED_SITTING = "prolonged_sitting",
  ABNORMAL_HEART_RATE = "abnormal_heart_rate",
  LOW_ACTIVITY = "low_activity",
  POOR_POSTURE = "poor_posture",
  HIGH_STRESS = "high_stress",
  DEHYDRATION = "dehydration",
  EMERGENCY = "emergency",
  CUSTOM = "custom"
}

// 警报严重程度枚举
export enum AlertSeverity {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  CRITICAL = "critical"
}

// 健康设置接口
export interface HealthSettings {
  userId: string;
  
  // 久坐提醒设置
  sittingReminder: {
    enabled: boolean;
    threshold: number; // 分钟
    interval: number; // 提醒间隔（分钟）
    quietHours?: TimeRange;
  };
  
  // 洗手提醒设置
  handWashReminder: {
    enabled: boolean;
    interval: number; // 小时
    afterMeals: boolean;
    afterToilet: boolean;
    customTriggers?: string[];
  };
  
  // 运动提醒设置
  exerciseReminder: {
    enabled: boolean;
    dailyGoal: number; // 步数或分钟
    reminderTimes: string[]; // HH:MM 格式
  };
  
  // 水分提醒设置
  hydrationReminder: {
    enabled: boolean;
    interval: number; // 小时
    dailyGoal: number; // 毫升
    wakeUpTime: string;
    sleepTime: string;
  };
  
  // 姿势监测设置
  postureMonitoring: {
    enabled: boolean;
    sensitivity: number; // 0-1
    alertThreshold: number; // 分钟
  };
  
  // 心率监测设置
  heartRateMonitoring: {
    enabled: boolean;
    restingHeartRate: number;
    maxHeartRate: number;
    alertOnAbnormal: boolean;
  };
  
  // 反馈设置
  feedbackSettings: {
    hapticFeedback: boolean;
    audioFeedback: boolean;
    visualFeedback: boolean;
    notificationStyle: NotificationStyle;
  };
}

// 通知样式枚举
export enum NotificationStyle {
  GENTLE = "gentle",
  NORMAL = "normal",
  URGENT = "urgent",
  CUSTOM = "custom"
}

// 触觉反馈接口
export interface IHapticFeedback {
  // 基础振动
  vibrate(pattern: number[]): Promise<boolean>;
  vibrateOnce(duration: number): Promise<boolean>;
  
  // 预定义模式
  playPattern(pattern: HapticPattern): Promise<boolean>;
  
  // 自定义模式
  createCustomPattern(name: string, pattern: number[]): Promise<boolean>;
  playCustomPattern(name: string): Promise<boolean>;
  
  // 控制
  stop(): Promise<boolean>;
  isSupported(): boolean;
}

// 触觉模式枚举
export enum HapticPattern {
  GENTLE_TAP = "gentle_tap",
  DOUBLE_TAP = "double_tap",
  LONG_PRESS = "long_press",
  PULSE = "pulse",
  URGENT = "urgent",
  SUCCESS = "success",
  WARNING = "warning",
  ERROR = "error"
}

// 健康数据分析器接口
export interface IHealthAnalyzer {
  // 数据分析
  analyzeHealthData(userId: string, data: HealthData[]): Promise<HealthAnalysis>;
  generateHealthReport(userId: string, timeRange: TimeRange): Promise<HealthReport>;
  
  // 趋势分析
  analyzeTrends(userId: string, dataType: HealthDataType, timeRange: TimeRange): Promise<HealthTrend>;
  
  // 异常检测
  detectAnomalies(userId: string, data: HealthData[]): Promise<HealthAnomaly[]>;
  
  // 建议生成
  generateRecommendations(userId: string, analysis: HealthAnalysis): Promise<HealthRecommendation[]>;
}

// 健康分析结果接口
export interface HealthAnalysis {
  userId: string;
  timeRange: TimeRange;
  summary: HealthSummary;
  insights: HealthInsight[];
  score: number; // 0-100
  generatedAt: Date;
}

// 健康摘要接口
export interface HealthSummary {
  totalSittingTime: number;
  averageHeartRate: number;
  totalSteps: number;
  sleepQuality: number;
  activityLevel: number;
  hydrationLevel: number;
}

// 健康洞察接口
export interface HealthInsight {
  type: InsightType;
  title: string;
  description: string;
  severity: AlertSeverity;
  actionable: boolean;
  recommendations?: string[];
}

// 洞察类型枚举
export enum InsightType {
  POSITIVE_TREND = "positive_trend",
  NEGATIVE_TREND = "negative_trend",
  GOAL_ACHIEVED = "goal_achieved",
  GOAL_MISSED = "goal_missed",
  PATTERN_DETECTED = "pattern_detected",
  ANOMALY_DETECTED = "anomaly_detected"
}

// 健康趋势接口
export interface HealthTrend {
  dataType: HealthDataType;
  direction: TrendDirection;
  strength: number; // 0-1
  confidence: number; // 0-1
  timeRange: TimeRange;
  dataPoints: HealthDataPoint[];
}

// 趋势方向枚举
export enum TrendDirection {
  IMPROVING = "improving",
  DECLINING = "declining",
  STABLE = "stable",
  FLUCTUATING = "fluctuating"
}

// 健康数据点接口
export interface HealthDataPoint {
  timestamp: Date;
  value: number;
  trend?: number;
}

// 健康异常接口
export interface HealthAnomaly {
  id: string;
  dataType: HealthDataType;
  timestamp: Date;
  value: any;
  expectedRange: [number, number];
  severity: AlertSeverity;
  description: string;
  possibleCauses?: string[];
}

// 健康建议接口
export interface HealthRecommendation {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  priority: number;
  actionable: boolean;
  estimatedImpact: number; // 0-1
  difficulty: number; // 0-1
  category: RecommendationCategory;
}

// 建议类型枚举
export enum RecommendationType {
  EXERCISE = "exercise",
  NUTRITION = "nutrition",
  SLEEP = "sleep",
  STRESS_MANAGEMENT = "stress_management",
  POSTURE = "posture",
  HYDRATION = "hydration",
  HABIT_CHANGE = "habit_change"
}

// 建议分类枚举
export enum RecommendationCategory {
  IMMEDIATE = "immediate",
  SHORT_TERM = "short_term",
  LONG_TERM = "long_term",
  LIFESTYLE = "lifestyle"
}

// 健康报告接口
export interface HealthReport {
  userId: string;
  timeRange: TimeRange;
  analysis: HealthAnalysis;
  trends: HealthTrend[];
  anomalies: HealthAnomaly[];
  recommendations: HealthRecommendation[];
  generatedAt: Date;
  format: ReportFormat;
}

// 报告格式枚举
export enum ReportFormat {
  SUMMARY = "summary",
  DETAILED = "detailed",
  VISUAL = "visual",
  EXPORT = "export"
}