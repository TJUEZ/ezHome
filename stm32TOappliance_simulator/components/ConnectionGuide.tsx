import React, { useState } from 'react';
import {
  HelpCircle,
  CheckCircle,
  AlertCircle,
  Wifi,
  MessageSquare,

  ExternalLink,
  ChevronDown,
  ChevronUp,
  Play,
  Zap,
} from 'lucide-react';

interface ConnectionGuideProps {
  wifiConnected: boolean;
  mqttConnected: boolean;
  esp32Connected: boolean;
  isSimulationRunning: boolean;
}

export const ConnectionGuide: React.FC<ConnectionGuideProps> = ({
  wifiConnected,
  mqttConnected,

  isSimulationRunning,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      id: 'cloud-platform',
      title: '1. 启动云平台',
      description: '确保MQTT云平台正在运行',
      status: 'completed', // 假设云平台已启动
      details: [
        '云平台应运行在 http://localhost:5000',
        'MQTT Broker 运行在端口 9883',
        '如果未启动，请在云平台目录运行: python app.py',
      ],
      action: {
        label: '打开云平台',
        onClick: () => window.open('http://localhost:5000', '_blank'),
      },
    },
    {
      id: 'wifi-connection',
      title: '2. 连接WiFi网络',
      description: '在ESP32 WiFi标签页连接到云平台网络',
      status: wifiConnected ? 'completed' : 'pending',
      details: [
        '点击"ESP32 WiFi"标签页',
        '点击"扫描WiFi网络"按钮',
        '选择"CloudPlatform_AP"或"IoT_TestNetwork"',
        '连接成功后会自动分配IP地址',
      ],
      action: {
        label: '前往WiFi设置',
        onClick: () => {
          // 这里可以触发切换到WiFi标签页的事件
          const event = new CustomEvent('switchToTab', { detail: 'esp32' });
          window.dispatchEvent(event);
        },
      },
    },
    {
      id: 'mqtt-connection',
      title: '3. 建立MQTT连接',
      description: '在MQTT通信标签页连接到Broker',
      status: mqttConnected ? 'completed' : wifiConnected ? 'pending' : 'disabled',
      details: [
        '点击"MQTT通信"标签页',
        '确认Broker地址为 localhost:9883',
        '点击"连接"按钮建立MQTT连接',
        '连接成功后可以收发消息',
      ],
      action: {
        label: '前往MQTT设置',
        onClick: () => {
          const event = new CustomEvent('switchToTab', { detail: 'mqtt' });
          window.dispatchEvent(event);
        },
      },
    },
    {
      id: 'simulation',
      title: '4. 启动设备模拟',
      description: '开始模拟智能家居设备运行',
      status: isSimulationRunning ? 'completed' : mqttConnected ? 'pending' : 'disabled',
      details: [
        '在任意标签页点击"启动模拟"按钮',
        '模拟器将开始发送设备状态数据',
        '可以通过MQTT消息控制设备',
        '在云平台界面查看设备状态',
      ],
      action: {
        label: '启动模拟',
        onClick: () => {
          const event = new CustomEvent('toggleSimulation');
          window.dispatchEvent(event);
        },
      },
    },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'pending':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'disabled':
        return <AlertCircle className="w-5 h-5 text-gray-400" />;
      default:
        return <HelpCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'border-green-200 bg-green-50';
      case 'pending':
        return 'border-yellow-200 bg-yellow-50';
      case 'disabled':
        return 'border-gray-200 bg-gray-50';
      default:
        return 'border-gray-200 bg-white';
    }
  };

  const completedSteps = steps.filter(step => step.status === 'completed').length;
  const totalSteps = steps.length;
  const progress = (completedSteps / totalSteps) * 100;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* 标题栏 */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-3">
          <HelpCircle className="w-6 h-6 text-blue-500" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">连接指南</h3>
            <p className="text-sm text-gray-600">
              已完成 {completedSteps}/{totalSteps} 步骤
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {/* 进度条 */}
          <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </div>

      {/* 展开内容 */}
      {isExpanded && (
        <div className="border-t border-gray-200">
          <div className="p-4 space-y-4">
            {/* 快速状态概览 */}
            <div className="grid grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-2">
                <Zap className={`w-4 h-4 ${true ? 'text-green-500' : 'text-gray-400'}`} />
                <span className="text-sm font-medium">云平台</span>
                <CheckCircle className="w-4 h-4 text-green-500" />
              </div>
              <div className="flex items-center space-x-2">
                <Wifi className={`w-4 h-4 ${wifiConnected ? 'text-green-500' : 'text-gray-400'}`} />
                <span className="text-sm font-medium">WiFi</span>
                {wifiConnected ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                )}
              </div>
              <div className="flex items-center space-x-2">
                <MessageSquare className={`w-4 h-4 ${mqttConnected ? 'text-green-500' : 'text-gray-400'}`} />
                <span className="text-sm font-medium">MQTT</span>
                {mqttConnected ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                )}
              </div>
              <div className="flex items-center space-x-2">
                <Play className={`w-4 h-4 ${isSimulationRunning ? 'text-green-500' : 'text-gray-400'}`} />
                <span className="text-sm font-medium">模拟</span>
                {isSimulationRunning ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                )}
              </div>
            </div>

            {/* 详细步骤 */}
            <div className="space-y-3">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className={`border rounded-lg p-4 transition-all duration-200 ${
                    getStatusColor(step.status)
                  } ${
                    activeStep === index ? 'ring-2 ring-blue-200' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      {getStatusIcon(step.status)}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 mb-1">
                          {step.title}
                        </h4>
                        <p className="text-sm text-gray-600 mb-2">
                          {step.description}
                        </p>
                        
                        {/* 展开详细信息 */}
                        {activeStep === index && (
                          <div className="mt-3 space-y-2">
                            <ul className="text-sm text-gray-700 space-y-1">
                              {step.details.map((detail, detailIndex) => (
                                <li key={detailIndex} className="flex items-start space-x-2">
                                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                                  <span>{detail}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      {step.status !== 'disabled' && (
                        <button
                          onClick={step.action.onClick}
                          className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                            step.status === 'completed'
                              ? 'bg-green-100 text-green-700 hover:bg-green-200'
                              : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                          }`}
                        >
                          {step.action.label}
                        </button>
                      )}
                      
                      <button
                        onClick={() => setActiveStep(activeStep === index ? -1 : index)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {activeStep === index ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 底部提示 */}
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start space-x-3">
                <HelpCircle className="w-5 h-5 text-blue-500 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">需要帮助？</h4>
                  <p className="text-sm text-blue-700 mb-2">
                    如果遇到连接问题，请检查：
                  </p>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• 云平台是否正在运行（http://localhost:5000）</li>
                    <li>• 防火墙是否阻止了端口 5000 和 9883</li>
                    <li>• 网络连接是否正常</li>
                  </ul>
                  <div className="mt-3">
                    <button
                      onClick={() => window.open('http://localhost:5000', '_blank')}
                      className="inline-flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>打开云平台检查状态</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};