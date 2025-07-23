/**
 * Communication interface definitions for the smart home system
 */

export interface CommunicationMessage {
  type: "device_update" | "device_control" | "system_status";
  timestamp: number;
  source: "stm32" | "cloud" | "wearable";
  data: any;
}

export interface ICommunicationClient {
  connect(): Promise<boolean>;
  disconnect(): void;
  isConnected(): boolean;
  send(topic: string, message: CommunicationMessage): Promise<boolean>;
  subscribe(topic: string, callback: (message: CommunicationMessage) => void): void;
  unsubscribe(topic: string): void;
}

export interface ICommunicationServer {
  start(): Promise<boolean>;
  stop(): void;
  isRunning(): boolean;
  broadcast(topic: string, message: CommunicationMessage): Promise<boolean>;
  onMessage(topic: string, callback: (message: CommunicationMessage, clientId?: string) => void): void;
}