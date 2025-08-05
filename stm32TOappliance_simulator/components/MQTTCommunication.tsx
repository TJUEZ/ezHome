import React, { useState, useCallback, useEffect } from 'react';
import mqtt from 'mqtt';



import {
  Wifi,
  Activity,
  MessageSquare,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';

interface MQTTMessage {
  id: string;
  topic: string;
  payload: string;
  timestamp: number;
  direction: 'sent' | 'received';
  qos: 0 | 1 | 2;
}

interface MQTTConfig {
  broker: string;
  port: number;
  clientId: string;
  username: string;
  password: string;
  keepAlive: number;
}

interface MQTTCommunicationProps {
  isConnected?: boolean;
  onConnectionChange: (connected: boolean) => void;
  onMessageReceived: (message: MQTTMessage) => void;
  deviceId?: string;
}

export const MQTTCommunication: React.FC<MQTTCommunicationProps> = ({
  onConnectionChange,
  onMessageReceived,
  deviceId = 'esp32-001',
}) => {
  const [config, setConfig] = useState<MQTTConfig>({
    broker: 'localhost', // Can be changed to remote IP
    port: 8083, // 云平台WebSocket MQTT Broker端口
    clientId: `stm32_${deviceId}_${Date.now()}`,
    username: '',
    password: '',
    keepAlive: 60,
  });

  // Load saved config from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem('mqtt_config');
    if (savedConfig) {
      try {
        const parsedConfig = JSON.parse(savedConfig);
        setConfig(prev => ({
          ...prev,
          ...parsedConfig,
          clientId: `stm32_${deviceId}_${Date.now()}` // Always generate new client ID
        }));
      } catch (error) {
        console.error('Failed to load saved MQTT config:', error);
      }
    }
  }, [deviceId]);

  const [messages, setMessages] = useState<MQTTMessage[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    'disconnected' | 'connecting' | 'connected' | 'error'
  >('disconnected');
  const [subscribedTopics, setSubscribedTopics] = useState<string[]>([]);
  const [messageStats, setMessageStats] = useState({
    sent: 0,
    received: 0,
    errors: 0,
  });
  
  // Real MQTT client
  const [mqttClient, setMqttClient] = useState<any>(null);
  
  // Connection retry settings
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const maxReconnectAttempts = 3;
  const reconnectDelay = 5000; // Increase delay to 5 seconds

  // Auto-trigger connection when component mounts
  useEffect(() => {
    const handleTriggerConnect = () => {
      console.log('Auto-triggering MQTT connection...');
      setReconnectAttempts(0); // Reset reconnection attempts
      handleConnect();
    };

    const handleSendMQTTMessage = (event: CustomEvent) => {
      if (mqttClient && connectionStatus === 'connected') {
        const { topic, payload } = event.detail;
        mqttClient.publish(topic, payload, { qos: 1 }, (error: any) => {
          if (error) {
            console.error('Failed to publish message:', error);
          } else {
            console.log(`Message published to ${topic}:`, payload);
            
            // 添加到消息历史
            const sentMessage: MQTTMessage = {
              id: Date.now().toString(),
              topic,
              payload,
              timestamp: Date.now(),
              direction: 'sent',
              qos: 1,
            };
            setMessages((prev) => [sentMessage, ...prev]);
            setMessageStats((prev) => ({ ...prev, sent: prev.sent + 1 }));
          }
        });
      } else {
        console.warn('Cannot send MQTT message: not connected');
      }
    };

    window.addEventListener('triggerMQTTConnect', handleTriggerConnect);
    window.addEventListener('sendMQTTMessage', handleSendMQTTMessage as EventListener);
    
    // Auto-connect on mount if not connected
    if (connectionStatus === 'disconnected') {
      console.log('Auto-connecting MQTT on component mount...');
      setReconnectAttempts(0); // Reset reconnection attempts
      setTimeout(() => {
        handleConnect();
      }, 2000); // Increase delay to 2 seconds
    }
    
    return () => {
      window.removeEventListener('triggerMQTTConnect', handleTriggerConnect);
      window.removeEventListener('sendMQTTMessage', handleSendMQTTMessage as EventListener);
    };
  }, [mqttClient, connectionStatus]);

  // Auto-reconnect effect when connection status changes
  useEffect(() => {
    if (connectionStatus === 'error' && reconnectAttempts < maxReconnectAttempts) {
      console.log(`Connection failed, scheduling reconnection attempt ${reconnectAttempts + 1}/${maxReconnectAttempts}`);
      const timer = setTimeout(() => {
        setReconnectAttempts(prev => prev + 1);
        handleConnect();
      }, reconnectDelay * Math.pow(2, reconnectAttempts)); // Exponential backoff
      
      return () => clearTimeout(timer);
    }
  }, [connectionStatus, reconnectAttempts, maxReconnectAttempts, reconnectDelay]);

  // MQTT client event handlers
  const setupMQTTEventHandlers = (client: any) => {
    client.on('connect', () => {
      console.log('MQTT client connected successfully');
      setConnectionStatus('connected');
      onConnectionChange(true);
      setReconnectAttempts(0);
      
      // Send initial status message
      const statusPayload = {
        device_id: deviceId,
        status: 'online',
        timestamp: Date.now(),
        client_id: config.clientId,
        capabilities: ['temperature', 'humidity', 'light_control', 'ac_control'],
      };
      
      const statusTopic = `smart_home/stm32/${deviceId}/status`;
      client.publish(statusTopic, JSON.stringify(statusPayload), { qos: 1 });
      
      const statusMessage: MQTTMessage = {
        id: Date.now().toString(),
        topic: statusTopic,
        payload: JSON.stringify(statusPayload),
        timestamp: Date.now(),
        direction: 'sent',
        qos: 1,
      };
      
      setMessages((prev) => [statusMessage, ...prev]);
      setMessageStats((prev) => ({ ...prev, sent: prev.sent + 1 }));
      
      // Auto-subscribe to default topics
      const defaultTopics = [
        `smart_home/stm32/${deviceId}/control`,
        'smart_home/system/status',
        'smart_home/device/+/sync',
        'smart_home/nl/response',
        'smart_home/scene/control'
      ];
      
      defaultTopics.forEach(topic => {
        client.subscribe(topic, { qos: 1 }, (err: any) => {
          if (!err) {
            console.log(`Successfully subscribed to: ${topic}`);
          } else {
            console.error(`Failed to subscribe to ${topic}:`, err);
          }
        });
      });
      
      setSubscribedTopics(defaultTopics);
    });
    
    client.on('message', (topic: string, message: Buffer) => {
      const payload = message.toString();
      console.log(`Received message on topic ${topic}:`, payload);
      
      const receivedMessage: MQTTMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        topic,
        payload,
        timestamp: Date.now(),
        direction: 'received',
        qos: 1,
      };
      
      setMessages((prev) => [receivedMessage, ...prev]);
      setMessageStats((prev) => ({ ...prev, received: prev.received + 1 }));
      onMessageReceived(receivedMessage);
      
      // Handle specific control messages
      if (topic.includes('/control')) {
        try {
          const controlData = JSON.parse(payload);
          console.log('Processing control command:', controlData);
          // Here you can add device-specific control logic
        } catch (error) {
          console.error('Error parsing control message:', error);
        }
      }
    });
    
    client.on('error', (error: any) => {
      console.error('MQTT client error:', error);
      setConnectionStatus('error');
      setMessageStats((prev) => ({ ...prev, errors: prev.errors + 1 }));
      
      // 如果是连接超时错误，等待更长时间后重连
      if (error.message && (error.message.includes('timeout') || error.message.includes('connack'))) {
        console.log(`Connection timeout detected (attempt ${reconnectAttempts + 1}/${maxReconnectAttempts})`);
        if (reconnectAttempts < maxReconnectAttempts) {
          setTimeout(() => {
            setReconnectAttempts(prev => prev + 1);
            handleConnect();
          }, reconnectDelay * (reconnectAttempts + 1)); // Exponential backoff
        } else {
          console.log('Max reconnection attempts reached, stopping reconnection');
        }
      }
    });
    
    client.on('close', () => {
      console.log('MQTT client disconnected');
      setConnectionStatus('disconnected');
      onConnectionChange(false);
      
      // Attempt reconnection if not manually disconnected and within retry limit
      if (reconnectAttempts < maxReconnectAttempts && connectionStatus !== 'error') {
        const delay = reconnectDelay * Math.pow(2, reconnectAttempts); // Exponential backoff
        setTimeout(() => {
          console.log(`Attempting to reconnect... (${reconnectAttempts + 1}/${maxReconnectAttempts}) after ${delay}ms`);
          setReconnectAttempts(prev => prev + 1);
          handleConnect();
        }, delay);
      } else if (reconnectAttempts >= maxReconnectAttempts) {
        console.log('Max reconnection attempts reached for close event');
      }
    });
    
    client.on('offline', () => {
      console.log('MQTT client went offline');
      setConnectionStatus('disconnected');
      onConnectionChange(false);
    });
  };

  const handleConnect = useCallback(async () => {
    try {
      setConnectionStatus('connecting');
      console.log(`Attempting MQTT connection (attempt ${reconnectAttempts + 1}/${maxReconnectAttempts})...`);
      
      // Disconnect existing client if any
      if (mqttClient && mqttClient.connected) {
        mqttClient.end();
      }
      
      console.log(`Connecting to MQTT broker: ${config.broker}:${config.port}`);
      
      // Create MQTT client with proper configuration
      const brokerUrl = `ws://${config.broker}:${config.port}/mqtt`; // Use WebSocket connection for browser with MQTT path
      const clientOptions = {
        clientId: config.clientId,
        keepalive: config.keepAlive,
        clean: true,
        reconnectPeriod: 0, // Disable automatic reconnection, we handle it manually
        connectTimeout: 30000, // Increase timeout to 30 seconds
        protocol: 'ws' as any, // Use WebSocket protocol
        protocolVersion: 4 as const, // Use MQTT 3.1.1
        encoding: 'utf8' as BufferEncoding,
        reschedulePings: true,
        username: config.username || undefined,
        password: config.password || undefined,
        will: {
          topic: `smart_home/stm32/${deviceId}/status`,
          payload: JSON.stringify({
            device_id: deviceId,
            status: 'offline',
            timestamp: Date.now(),
            client_id: config.clientId,
          }),
          qos: 1 as const,
          retain: false,
        },
      };
      
      console.log('MQTT client options:', clientOptions);
      
      const client = mqtt.connect(brokerUrl, clientOptions);
      setMqttClient(client);
      
      // Setup event handlers
      setupMQTTEventHandlers(client);
      
    } catch (error) {
      console.error('Failed to connect to MQTT broker:', error);
      setConnectionStatus('error');
      onConnectionChange(false);
      setMessageStats((prev) => ({ ...prev, errors: prev.errors + 1 }));
    }
  }, [config, onConnectionChange, deviceId, onMessageReceived, mqttClient, reconnectAttempts, maxReconnectAttempts]);

  const handleDisconnect = useCallback(async () => {
    try {
      setConnectionStatus('disconnected');
      
      if (mqttClient && mqttClient.connected) {
        // Send offline status before disconnecting
        const offlinePayload = JSON.stringify({
          device_id: deviceId,
          status: 'offline',
          timestamp: Date.now(),
          client_id: config.clientId,
        });
        
        mqttClient.publish(
          `smart_home/stm32/${deviceId}/status`,
          offlinePayload,
          { qos: 1, retain: false },
          (error: any) => {
            if (error) {
              console.error('Failed to send offline status:', error);
            } else {
              console.log('Offline status sent successfully');
            }
          }
        );
        
        // Wait a moment for the message to be sent
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Disconnect MQTT client
        mqttClient.end(true);
        setMqttClient(null);
      }
      
      setConnectionStatus('disconnected');
      onConnectionChange(false);
      setSubscribedTopics([]);
      setReconnectAttempts(0);
      console.log('Disconnected from MQTT broker');
    } catch (error) {
      console.error('Error during disconnect:', error);
      setConnectionStatus('error');
      setMessageStats((prev) => ({ ...prev, errors: prev.errors + 1 }));
    }
  }, [config, deviceId, mqttClient, onConnectionChange]);



  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mqttClient && mqttClient.connected) {
        mqttClient.end();
      }
    };
  }, [mqttClient]);

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'text-green-500';
      case 'connecting':
        return 'text-yellow-500';
      case 'error':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'connecting':
        return <Activity className="w-4 h-4 text-yellow-500 animate-spin" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Wifi className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-purple-600" />
          MQTT 通信
        </h3>

      </div>

      {/* 连接状态和控制 */}
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span className={`text-sm font-medium ${getStatusColor()}`}>
            {connectionStatus === 'connected' && '已连接'}
            {connectionStatus === 'connecting' && '连接中...'}
            {connectionStatus === 'disconnected' && '未连接'}
            {connectionStatus === 'error' && '连接错误'}
          </span>
        </div>

        <div className="flex gap-2">
          {connectionStatus === 'disconnected' ||
          connectionStatus === 'error' ? (
            <button
              onClick={() => {
                setReconnectAttempts(0); // Reset reconnection attempts on manual connect
                handleConnect();
              }}
              className="px-3 py-1 bg-green-500 text-white text-sm rounded-lg hover:bg-green-600 transition-colors"
            >
              连接
            </button>
          ) : (
            <button
              onClick={handleDisconnect}
              className="px-3 py-1 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600 transition-colors"
            >
              断开
            </button>
          )}
        </div>
      </div>

      {/* 连接信息和手动连接 */}
      <div className="space-y-2">
        <div className="text-xs text-gray-600 bg-blue-50 p-2 rounded">
          💡 连接地址: ws://localhost:9883 (MQTT云平台)
        </div>
        <div className="text-xs text-gray-500">
          客户端ID: {config.clientId}
        </div>
        {reconnectAttempts > 0 && (
          <div className="text-xs text-orange-600 bg-orange-50 p-2 rounded">
            重连尝试: {reconnectAttempts}/{maxReconnectAttempts}
          </div>
        )}
        <button
          onClick={() => {
            setReconnectAttempts(0);
            handleConnect();
          }}
          disabled={connectionStatus === 'connecting'}
          className="w-full px-3 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {connectionStatus === 'connecting' ? '连接中...' : '立即连接MQTT'}
        </button>
      </div>

      {/* 统计信息 */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-2 bg-blue-50 rounded-lg">
          <div className="text-lg font-semibold text-blue-600">
            {messageStats.sent}
          </div>
          <div className="text-xs text-blue-500">已发送</div>
        </div>
        <div className="text-center p-2 bg-green-50 rounded-lg">
          <div className="text-lg font-semibold text-green-600">
            {messageStats.received}
          </div>
          <div className="text-xs text-green-500">已接收</div>
        </div>
        <div className="text-center p-2 bg-red-50 rounded-lg">
          <div className="text-lg font-semibold text-red-600">
            {messageStats.errors}
          </div>
          <div className="text-xs text-red-500">错误</div>
        </div>
      </div>

      {/* 状态同步信息 */}
      {connectionStatus === 'connected' && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">状态同步</h4>
          <div className="text-xs text-green-600 bg-green-50 p-2 rounded">
            ✅ 已连接到MQTT云平台，设备状态将自动同步
          </div>
          <div className="flex flex-wrap gap-1">
            {subscribedTopics.map((topic) => (
              <span
                key={topic}
                className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 消息历史 */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-700">消息历史</h4>
        <div className="max-h-48 overflow-y-auto space-y-1">
          {messages.slice(0, 10).map((message) => (
            <div
              key={message.id}
              className={`p-2 rounded-lg text-xs ${
                message.direction === 'sent'
                  ? 'bg-blue-50 border-l-2 border-blue-500'
                  : 'bg-green-50 border-l-2 border-green-500'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-700">
                  {message.topic}
                </span>
                <span className="text-gray-500">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-gray-600 break-all">{message.payload}</div>
              <div className="flex items-center justify-between mt-1">
                <span
                  className={`text-xs ${
                    message.direction === 'sent'
                      ? 'text-blue-600'
                      : 'text-green-600'
                  }`}
                >
                  {message.direction === 'sent' ? '发送' : '接收'}
                </span>
                <span className="text-xs text-gray-500">QoS {message.qos}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
