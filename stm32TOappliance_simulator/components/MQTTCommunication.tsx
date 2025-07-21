import React, { useState, useEffect, useCallback } from 'react';
import { Wifi, Send, MessageSquare, AlertCircle, CheckCircle, Activity, Settings } from 'lucide-react';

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
  isConnected: boolean;
  onConnectionChange: (connected: boolean) => void;
  onMessageReceived: (message: MQTTMessage) => void;
  deviceId?: string;
}

export const MQTTCommunication: React.FC<MQTTCommunicationProps> = ({
  isConnected,
  onConnectionChange,
  onMessageReceived,
  deviceId = "esp32-001"
}) => {
  const [config, setConfig] = useState<MQTTConfig>({
    broker: 'localhost',
    port: 1883,
    clientId: `esp32_${deviceId}_${Date.now()}`,
    username: '',
    password: '',
    keepAlive: 60
  });
  
  const [messages, setMessages] = useState<MQTTMessage[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [subscribedTopics, setSubscribedTopics] = useState<string[]>([]);
  const [newTopic, setNewTopic] = useState('');
  const [publishTopic, setPublishTopic] = useState('');
  const [publishPayload, setPublishPayload] = useState('');
  const [publishQos, setPublishQos] = useState<0 | 1 | 2>(0);
  const [showConfig, setShowConfig] = useState(false);
  const [messageStats, setMessageStats] = useState({
    sent: 0,
    received: 0,
    errors: 0
  });

  // 模拟MQTT连接
  const handleConnect = useCallback(() => {
    setConnectionStatus('connecting');
    
    // 模拟连接延迟
    setTimeout(() => {
      try {
        setConnectionStatus('connected');
        onConnectionChange(true);
        
        // 自动订阅默认主题
        const defaultTopics = [
          `device/${deviceId}/command`,
          `device/${deviceId}/status`,
          `system/broadcast`,
          `home/+/control`
        ];
        setSubscribedTopics(defaultTopics);
        
        // 发送连接成功消息
        const connectMessage: MQTTMessage = {
          id: Date.now().toString(),
          topic: `device/${deviceId}/status`,
          payload: JSON.stringify({ status: 'online', timestamp: Date.now() }),
          timestamp: Date.now(),
          direction: 'sent',
          qos: 1
        };
        setMessages(prev => [connectMessage, ...prev]);
        setMessageStats(prev => ({ ...prev, sent: prev.sent + 1 }));
        
      } catch (error) {
        setConnectionStatus('error');
        setMessageStats(prev => ({ ...prev, errors: prev.errors + 1 }));
      }
    }, 2000);
  }, [deviceId, onConnectionChange]);

  const handleDisconnect = useCallback(() => {
    setConnectionStatus('disconnected');
    onConnectionChange(false);
    setSubscribedTopics([]);
    
    // 发送离线消息
    const disconnectMessage: MQTTMessage = {
      id: Date.now().toString(),
      topic: `device/${deviceId}/status`,
      payload: JSON.stringify({ status: 'offline', timestamp: Date.now() }),
      timestamp: Date.now(),
      direction: 'sent',
      qos: 1
    };
    setMessages(prev => [disconnectMessage, ...prev]);
  }, [deviceId, onConnectionChange]);

  // 订阅主题
  const handleSubscribe = () => {
    if (newTopic && !subscribedTopics.includes(newTopic)) {
      setSubscribedTopics(prev => [...prev, newTopic]);
      setNewTopic('');
      
      const subscribeMessage: MQTTMessage = {
        id: Date.now().toString(),
        topic: 'system/subscribe',
        payload: JSON.stringify({ topic: newTopic, qos: 1 }),
        timestamp: Date.now(),
        direction: 'sent',
        qos: 1
      };
      setMessages(prev => [subscribeMessage, ...prev]);
      setMessageStats(prev => ({ ...prev, sent: prev.sent + 1 }));
    }
  };

  // 发布消息
  const handlePublish = () => {
    if (publishTopic && publishPayload) {
      const message: MQTTMessage = {
        id: Date.now().toString(),
        topic: publishTopic,
        payload: publishPayload,
        timestamp: Date.now(),
        direction: 'sent',
        qos: publishQos
      };
      
      setMessages(prev => [message, ...prev]);
      setMessageStats(prev => ({ ...prev, sent: prev.sent + 1 }));
      onMessageReceived(message);
      
      setPublishPayload('');
    }
  };

  // 模拟接收消息
  useEffect(() => {
    if (connectionStatus === 'connected') {
      const interval = setInterval(() => {
        // 随机生成接收的消息
        const mockMessages = [
          {
            topic: `device/${deviceId}/command`,
            payload: JSON.stringify({ action: 'toggle', device: 'light-1' })
          },
          {
            topic: `home/livingroom/control`,
            payload: JSON.stringify({ temperature: 22, humidity: 45 })
          },
          {
            topic: 'system/broadcast',
            payload: JSON.stringify({ message: 'System update available' })
          }
        ];
        
        if (Math.random() > 0.7) { // 30% 概率接收消息
          const mockMessage = mockMessages[Math.floor(Math.random() * mockMessages.length)];
          const receivedMessage: MQTTMessage = {
            id: Date.now().toString(),
            topic: mockMessage.topic,
            payload: mockMessage.payload,
            timestamp: Date.now(),
            direction: 'received',
            qos: 1
          };
          
          setMessages(prev => [receivedMessage, ...prev]);
          setMessageStats(prev => ({ ...prev, received: prev.received + 1 }));
          onMessageReceived(receivedMessage);
        }
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [connectionStatus, deviceId, onMessageReceived]);

  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'text-green-500';
      case 'connecting': return 'text-yellow-500';
      case 'error': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'connecting': return <Activity className="w-4 h-4 text-yellow-500 animate-spin" />;
      case 'error': return <AlertCircle className="w-4 h-4 text-red-500" />;
      default: return <Wifi className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-purple-600" />
          MQTT 通信
        </h3>
        <button
          onClick={() => setShowConfig(!showConfig)}
          className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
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
          {connectionStatus === 'disconnected' || connectionStatus === 'error' ? (
            <button
              onClick={handleConnect}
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

      {/* 连接配置 */}
      {showConfig && (
        <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700">MQTT配置</h4>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Broker地址"
              value={config.broker}
              onChange={(e) => setConfig(prev => ({ ...prev, broker: e.target.value }))}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="number"
              placeholder="端口"
              value={config.port}
              onChange={(e) => setConfig(prev => ({ ...prev, port: parseInt(e.target.value) || 1883 }))}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="text"
              placeholder="客户端ID"
              value={config.clientId}
              onChange={(e) => setConfig(prev => ({ ...prev, clientId: e.target.value }))}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="number"
              placeholder="Keep Alive"
              value={config.keepAlive}
              onChange={(e) => setConfig(prev => ({ ...prev, keepAlive: parseInt(e.target.value) || 60 }))}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>
      )}

      {/* 统计信息 */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-2 bg-blue-50 rounded-lg">
          <div className="text-lg font-semibold text-blue-600">{messageStats.sent}</div>
          <div className="text-xs text-blue-500">已发送</div>
        </div>
        <div className="text-center p-2 bg-green-50 rounded-lg">
          <div className="text-lg font-semibold text-green-600">{messageStats.received}</div>
          <div className="text-xs text-green-500">已接收</div>
        </div>
        <div className="text-center p-2 bg-red-50 rounded-lg">
          <div className="text-lg font-semibold text-red-600">{messageStats.errors}</div>
          <div className="text-xs text-red-500">错误</div>
        </div>
      </div>

      {/* 订阅主题 */}
      {connectionStatus === 'connected' && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">订阅主题</h4>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="输入主题名称"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              onKeyPress={(e) => e.key === 'Enter' && handleSubscribe()}
            />
            <button
              onClick={handleSubscribe}
              className="px-3 py-2 bg-purple-500 text-white text-sm rounded-lg hover:bg-purple-600 transition-colors"
            >
              订阅
            </button>
          </div>
          
          <div className="flex flex-wrap gap-1">
            {subscribedTopics.map(topic => (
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

      {/* 发布消息 */}
      {connectionStatus === 'connected' && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">发布消息</h4>
          <div className="space-y-2">
            <input
              type="text"
              placeholder="主题"
              value={publishTopic}
              onChange={(e) => setPublishTopic(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <div className="flex gap-2">
              <textarea
                placeholder="消息内容 (JSON格式)"
                value={publishPayload}
                onChange={(e) => setPublishPayload(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                rows={2}
              />
              <div className="flex flex-col gap-1">
                <select
                  value={publishQos}
                  onChange={(e) => setPublishQos(parseInt(e.target.value) as 0 | 1 | 2)}
                  className="px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value={0}>QoS 0</option>
                  <option value={1}>QoS 1</option>
                  <option value={2}>QoS 2</option>
                </select>
                <button
                  onClick={handlePublish}
                  className="px-3 py-1 bg-purple-500 text-white text-xs rounded hover:bg-purple-600 transition-colors flex items-center gap-1"
                >
                  <Send className="w-3 h-3" />
                  发送
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 消息历史 */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-700">消息历史</h4>
        <div className="max-h-48 overflow-y-auto space-y-1">
          {messages.slice(0, 10).map(message => (
            <div
              key={message.id}
              className={`p-2 rounded-lg text-xs ${
                message.direction === 'sent' 
                  ? 'bg-blue-50 border-l-2 border-blue-500' 
                  : 'bg-green-50 border-l-2 border-green-500'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-700">{message.topic}</span>
                <span className="text-gray-500">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-gray-600 break-all">{message.payload}</div>
              <div className="flex items-center justify-between mt-1">
                <span className={`text-xs ${
                  message.direction === 'sent' ? 'text-blue-600' : 'text-green-600'
                }`}>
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