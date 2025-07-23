/**
 * Health monitoring interface definitions for the smart home system
 */

export interface HealthData {
  userId: string;
  timestamp: number;
  metrics: {
    heartRate?: number;
    steps?: number;
    calories?: number;
    sleep?: {
      duration: number;
      quality: "poor" | "fair" | "good" | "excellent";
      startTime: number;
      endTime: number;
    };
    bloodOxygen?: number;
    temperature?: number;
    [key: string]: any;
  };
}

export interface HealthAlert {
  userId: string;
  timestamp: number;
  alertType: "critical" | "warning" | "info";
  metric: string;
  value: any;
  threshold: any;
  message: string;
}

export interface IHealthMonitor {
  recordHealthData(data: HealthData): Promise<boolean>;
  getHealthHistory(userId: string, metric: string, startTime: number, endTime: number): Promise<HealthData[]>;
  setAlertThreshold(userId: string, metric: string, threshold: any): Promise<boolean>;
  onAlert(callback: (alert: HealthAlert) => void): void;
}