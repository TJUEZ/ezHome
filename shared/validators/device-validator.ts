/**
 * Device data validator for the smart home system
 */

import { DEVICE_TYPES, DEVICE_CAPABILITIES } from '../constants/device-types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class DeviceValidator {
  /**
   * Validates device state data
   */
  static validateDeviceState(deviceState: any): ValidationResult {
    const errors: string[] = [];

    // Check required fields
    if (!deviceState.id) {
      errors.push('Device ID is required');
    }

    if (!deviceState.name) {
      errors.push('Device name is required');
    }

    if (!deviceState.type) {
      errors.push('Device type is required');
    } else if (!Object.values(DEVICE_TYPES).includes(deviceState.type)) {
      errors.push(`Invalid device type: ${deviceState.type}`);
    }

    if (!deviceState.room) {
      errors.push('Room name is required');
    }

    if (!deviceState.roomId) {
      errors.push('Room ID is required');
    }

    // Check status object
    if (!deviceState.status) {
      errors.push('Device status is required');
    } else {
      if (deviceState.status.power === undefined) {
        errors.push('Device power status is required');
      }

      if (deviceState.status.online === undefined) {
        errors.push('Device online status is required');
      }

      if (!deviceState.status.lastUpdated) {
        errors.push('Device last updated timestamp is required');
      }

      if (!deviceState.status.properties) {
        errors.push('Device properties are required');
      }
    }

    // Check capabilities
    if (!Array.isArray(deviceState.capabilities)) {
      errors.push('Device capabilities must be an array');
    } else {
      for (const capability of deviceState.capabilities) {
        if (!Object.values(DEVICE_CAPABILITIES).includes(capability)) {
          errors.push(`Invalid device capability: ${capability}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates device command data
   */
  static validateDeviceCommand(command: any): ValidationResult {
    const errors: string[] = [];

    // Check required fields
    if (!command.deviceId) {
      errors.push('Device ID is required');
    }

    if (!command.action) {
      errors.push('Command action is required');
    }

    if (!command.timestamp) {
      errors.push('Command timestamp is required');
    }

    if (!command.source) {
      errors.push('Command source is required');
    } else if (!['stm32', 'cloud', 'wearable'].includes(command.source)) {
      errors.push(`Invalid command source: ${command.source}`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}