import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, Wifi, Server, Zap, RefreshCw } from 'lucide-react';

interface ServiceStatus {
  name: string;
  url: string;
  status: 'checking' | 'online' | 'offline';
  description: string;
}

interface ConnectionSetupGuideProps {
  onAutoConnect?: () => void;
  mqttConnected?: boolean;
  wifiConnected?: boolean;
}

export const ConnectionSetupGuide: React.FC<ConnectionSetupGuideProps> = ({
  onAutoConnect,
  mqttConnected = false,
  wifiConnected = false,
}) => {
  const [services, setServices] = useState<ServiceStatus[]>([
    {
      name: '云平台服务',
      url: 'http://localhost:5000',
      status: 'checking',
      description: 'MQTT代理和WiFi扫描服务',
    },
    {
      name: 'MQTT代理',
      url: 'localhost:9883',
      status: 'checking',
      description: 'MQTT消息通信服务',
    },
  ]);

  const [isAutoConnecting, setIsAutoConnecting] = useState(false);
  const [connectionStep, setConnectionStep] = useState(0);

  // 检查服务状态
  const checkServiceStatus = async () => {
    const updatedServices = await Promise.all(
      services.map(async (service) => {
        try {
          if (service.name === '云平台服务') {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);
            
            const response = await fetch(`${service.url}/api/status`, {
              method: 'GET',
              signal: controller.signal,
            });
            
            clearTimeout(timeoutId);
            return {
              ...service,
              status: response.ok ? 'online' : 'offline',
            } as ServiceStatus;
          } else if (service.name === 'MQTT代理') {
            // 检查MQTT代理是否在运行
            try {
               const response = await fetch('http://localhost:5000/api/status');
               if (response.ok) {
                 // 如果云平台在线，MQTT代理也应该在线
                 return {
                   ...service,
                   status: 'online',
                 } as ServiceStatus;
               }
             } catch (error) {
               // 如果云平台不可达，MQTT代理也离线
             }
            return {
              ...service,
              status: 'offline',
            } as ServiceStatus;
          }
        } catch (error) {
          return {
            ...service,
            status: 'offline',
          } as ServiceStatus;
        }
        return service;
      })
    );
    setServices(updatedServices);
  };

  // 自动连接流程
  const handleAutoConnect = async () => {
    setIsAutoConnecting(true);
    setConnectionStep(1);

    try {
      // 步骤1: 检查服务状态
      await checkServiceStatus();
      setConnectionStep(2);

      // 步骤2: 连接WiFi（模拟）
      if (!wifiConnected) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        // 触发WiFi连接到云平台网络
        const wifiConnectEvent = new CustomEvent('autoConnectWifi', {
          detail: {
            ssid: 'CloudPlatform_AP',
            password: '',
          },
        });
        window.dispatchEvent(wifiConnectEvent);
      }
      setConnectionStep(3);

      // 步骤3: 连接MQTT
      if (!mqttConnected) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        // 触发MQTT连接
        if (onAutoConnect) {
          onAutoConnect();
        }
      }
      setConnectionStep(4);

      // 完成
      await new Promise((resolve) => setTimeout(resolve, 500));
      setConnectionStep(0);
    } catch (error) {
      console.error('自动连接失败:', error);
    } finally {
      setIsAutoConnecting(false);
    }
  };

  // 组件挂载时检查服务状态
  useEffect(() => {
    checkServiceStatus();
    const interval = setInterval(checkServiceStatus, 10000); // 每10秒检查一次
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'offline':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'checking':
        return <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'online':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">在线</span>;
      case 'offline':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">离线</span>;
      case 'checking':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">检查中</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">未知</span>;
    }
  };

  const allServicesOnline = services.every((service) => service.status === 'online');
  const hasOfflineServices = services.some((service) => service.status === 'offline');

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-lg shadow-md">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Zap className="w-5 h-5" />
          连接设置指南
        </h2>
      </div>
      <div className="p-6 space-y-6">
        {/* 服务状态检查 */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">服务状态检查</h3>
          {services.map((service, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="flex items-center gap-3">
                {getStatusIcon(service.status)}
                <div>
                  <div className="font-medium">{service.name}</div>
                  <div className="text-sm text-gray-500">{service.description}</div>
                  <div className="text-xs text-gray-400">{service.url}</div>
                </div>
              </div>
              {getStatusBadge(service.status)}
            </div>
          ))}
        </div>

        {/* 连接状态 */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">连接状态</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Wifi className={`w-5 h-5 ${wifiConnected ? 'text-green-500' : 'text-gray-400'}`} />
              <div>
                <div className="font-medium">WiFi连接</div>
                <div className="text-sm text-gray-500">
                  {wifiConnected ? '已连接到云平台网络' : '未连接'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Server className={`w-5 h-5 ${mqttConnected ? 'text-green-500' : 'text-gray-400'}`} />
              <div>
                <div className="font-medium">MQTT连接</div>
                <div className="text-sm text-gray-500">
                  {mqttConnected ? '已连接到MQTT代理' : '未连接'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 自动连接流程 */}
        {isAutoConnecting && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">自动连接进度</h3>
            <div className="space-y-2">
              {[
                '检查服务状态',
                '连接WiFi网络',
                '建立MQTT连接',
                '连接完成',
              ].map((step, index) => (
                <div
                  key={index}
                  className={`flex items-center gap-2 p-2 rounded ${
                    connectionStep > index
                      ? 'bg-green-50 text-green-800'
                      : connectionStep === index + 1
                      ? 'bg-blue-50 text-blue-800'
                      : 'bg-gray-50 text-gray-500'
                  }`}
                >
                  {connectionStep > index ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : connectionStep === index + 1 ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  )}
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 操作按钮和提示 */}
        <div className="space-y-4">
          {hasOfflineServices && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
              <div className="text-sm text-red-800">
                检测到服务离线。请确保云平台服务正在运行。
                <br />
                <strong>启动命令：</strong> 在 cloud-platform 目录下运行 <code className="bg-red-100 px-1 rounded">python app.py</code>
              </div>
            </div>
          )}

          {allServicesOnline && !mqttConnected && (
            <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-yellow-500 mt-0.5" />
              <div className="text-sm text-yellow-800">
                服务已就绪，但MQTT未连接。点击下方按钮开始自动连接流程。
              </div>
            </div>
          )}

          {allServicesOnline && mqttConnected && wifiConnected && (
            <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
              <div className="text-sm text-green-800">
                所有连接已建立！您现在可以正常使用STM32模拟器的所有功能。
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleAutoConnect}
              disabled={isAutoConnecting || !allServicesOnline}
              className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAutoConnecting ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  连接中...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  一键自动连接
                </>
              )}
            </button>
            <button 
              onClick={checkServiceStatus}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              刷新状态
            </button>
          </div>
        </div>

        {/* 手动操作指南 */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">手动操作指南</h3>
          <div className="text-sm space-y-2 text-gray-600">
            <div><strong>1. 启动云平台：</strong> 在 cloud-platform 目录运行 <code>python app.py</code></div>
            <div><strong>2. WiFi连接：</strong> 在ESP32 WiFi模块中选择 "CloudPlatform_AP" 网络</div>
            <div><strong>3. MQTT配置：</strong> 使用代理地址 localhost:9883</div>
            <div><strong>4. 验证连接：</strong> 查看MQTT设备页面的连接状态</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnectionSetupGuide;