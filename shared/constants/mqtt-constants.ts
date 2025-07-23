/**
 * MQTT Constants for the smart home system
 */

export const MQTT_CONFIG = {
  BROKER: 'broker.emqx.io',
  PORT: 1883,
  CLIENT_ID_PREFIX: 'smart_home_',
  RECONNECT_PERIOD: 5000,
  CONNECT_TIMEOUT: 10000,
  KEEP_ALIVE: 60,
};

export const MQTT_TOPICS = {
  DEVICE_STATUS: 'smart_home/{roomId}/{deviceId}/status',
  DEVICE_COMMAND: 'smart_home/{roomId}/{deviceId}/command',
  SYSTEM_STATUS: 'smart_home/system/status',
  HEALTH_DATA: 'smart_home/health/{userId}/data',
  HEALTH_ALERT: 'smart_home/health/{userId}/alert',
};

export const MQTT_QOS = {
  AT_MOST_ONCE: 0,
  AT_LEAST_ONCE: 1,
  EXACTLY_ONCE: 2,
};