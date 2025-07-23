/**
 * Multimodal input interface definitions for the smart home system
 */

export type InputModalityType = "voice" | "gesture" | "motion" | "text";

export interface MultimodalInput {
  type: InputModalityType;
  data: any;
  confidence: number;
  timestamp: number;
  deviceId?: string;
}

export interface VoiceInput extends MultimodalInput {
  type: "voice";
  data: {
    text: string;
    language: string;
    audioFormat?: string;
  };
}

export interface GestureInput extends MultimodalInput {
  type: "gesture";
  data: {
    gestureType: "swipe" | "tap" | "pinch" | "rotate" | string;
    direction?: "up" | "down" | "left" | "right";
    intensity?: number;
  };
}

export interface MotionInput extends MultimodalInput {
  type: "motion";
  data: {
    motionType: "shake" | "flip" | "rotate" | "walk" | string;
    acceleration?: {
      x: number;
      y: number;
      z: number;
    };
    rotation?: {
      alpha: number;
      beta: number;
      gamma: number;
    };
  };
}

export interface IMultimodalController {
  processInput(input: MultimodalInput): Promise<boolean>;
  registerProcessor(type: InputModalityType, processor: (input: MultimodalInput) => Promise<boolean>): void;
  unregisterProcessor(type: InputModalityType): void;
  getSupportedModalities(): InputModalityType[];
}