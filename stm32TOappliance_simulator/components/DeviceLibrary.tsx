import React, { useState } from 'react';
import { Lightbulb, Wind, Tv, Thermometer, Search, Filter } from 'lucide-react';

interface DeviceLibraryProps {
  onDeviceSelect: (deviceType: string) => void;
}

interface DeviceTemplate {
  type: string;
  name: string;
  category: string;
  description: string;
  icon: React.ComponentType<any>;
  color: string;
  specifications: {
    power?: string;
    voltage?: string;
    protocol?: string;
    pins?: string[];
  };
  features: string[];
}

const DEVICE_TEMPLATES: DeviceTemplate[] = [
  {
    type: 'light',
    name: 'LED灯具',
    category: '照明设备',
    description: '可调光LED灯，支持开关和亮度控制',
    icon: Lightbulb,
    color: '#fbbf24',
    specifications: {
      power: '5-12W',
      voltage: '3.3V/5V',
      protocol: 'GPIO/PWM',
      pins: ['PA0', 'PA1', 'PA2', 'PA3'],
    },
    features: ['开关控制', '亮度调节', '低功耗', 'PWM调光'],
  },
  {
    type: 'air_conditioner',
    name: '空调系统',
    category: '环境控制',
    description: '智能空调控制器，支持温度和模式调节',
    icon: Wind,
    color: '#60a5fa',
    specifications: {
      power: '100-200W',
      voltage: '220V',
      protocol: 'Relay/MQTT',
      pins: ['PB0', 'PB1', 'PB2'],
    },
    features: ['温度控制', '模式切换', '定时功能', '远程控制'],
  },
  {
    type: 'fan',
    name: '智能风扇',
    category: '环境控制',
    description: '可调速风扇，支持多档位速度控制',
    icon: Wind,
    color: '#34d399',
    specifications: {
      power: '20-50W',
      voltage: '12V/24V',
      protocol: 'PWM/Relay',
      pins: ['PB3', 'PB4', 'PB5'],
    },
    features: ['速度调节', '摆头控制', '定时关闭', '静音模式'],
  },
  {
    type: 'tv',
    name: '智能电视',
    category: '娱乐设备',
    description: '智能电视控制器，支持开关和音量控制',
    icon: Tv,
    color: '#a78bfa',
    specifications: {
      power: '80-150W',
      voltage: '220V',
      protocol: 'IR/MQTT',
      pins: ['PC0', 'PC1'],
    },
    features: ['开关控制', '音量调节', '频道切换', '智能推荐'],
  },
  {
    type: 'sensor',
    name: '环境传感器',
    category: '监测设备',
    description: '多功能环境传感器，监测温湿度、光照等',
    icon: Thermometer,
    color: '#f87171',
    specifications: {
      power: '1-3W',
      voltage: '3.3V',
      protocol: 'I2C/SPI',
      pins: ['PC2', 'PC3', 'PC4'],
    },
    features: ['温度监测', '湿度监测', '光照检测', '数据记录'],
  },
  {
    type: 'outlet',
    name: '智能插座',
    category: '电源控制',
    description: '智能控制插座，支持远程开关和功率监测',
    icon: Thermometer,
    color: '#f59e0b',
    specifications: {
      power: '2500W',
      voltage: '220V',
      protocol: 'Relay/MQTT',
      pins: ['PD0', 'PD1'],
    },
    features: ['远程控制', '功率监测', '定时开关', '过载保护'],
  },
];

const CATEGORIES = [
  '全部',
  '照明设备',
  '环境控制',
  '娱乐设备',
  '监测设备',
  '电源控制',
];

export const DeviceLibrary: React.FC<DeviceLibraryProps> = ({
  onDeviceSelect,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDevice, setSelectedDevice] = useState<DeviceTemplate | null>(
    null
  );

  const filteredDevices = DEVICE_TEMPLATES.filter((device) => {
    const matchesCategory =
      selectedCategory === '全部' || device.category === selectedCategory;
    const matchesSearch =
      device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleDeviceClick = (device: DeviceTemplate) => {
    setSelectedDevice(device);
  };

  const handleUseDevice = (deviceType: string) => {
    onDeviceSelect(deviceType);
  };

  return (
    <div className="h-full flex bg-white">
      {/* 左侧：设备列表 */}
      <div className="w-1/2 border-r border-gray-200 flex flex-col">
        {/* 搜索和筛选 */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">设备库</h2>

          {/* 搜索框 */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索设备..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* 分类筛选 */}
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedCategory === category
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 设备列表 */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid gap-4">
            {filteredDevices.map((device) => {
              const Icon = device.icon;
              return (
                <div
                  key={device.type}
                  onClick={() => handleDeviceClick(device)}
                  className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                    selectedDevice?.type === device.type
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: device.color + '20' }}
                    >
                      <Icon
                        className="w-6 h-6"
                        style={{ color: device.color }}
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">
                        {device.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">
                        {device.description}
                      </p>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                          {device.category}
                        </span>
                        <span className="text-xs text-gray-500">
                          {device.specifications.power}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredDevices.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>未找到匹配的设备</p>
              <p className="text-sm">尝试调整搜索条件或分类筛选</p>
            </div>
          )}
        </div>
      </div>

      {/* 右侧：设备详情 */}
      <div className="w-1/2 flex flex-col">
        {selectedDevice ? (
          <>
            {/* 设备详情头部 */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-start space-x-4">
                <div
                  className="w-16 h-16 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: selectedDevice.color + '20' }}
                >
                  <selectedDevice.icon
                    className="w-8 h-8"
                    style={{ color: selectedDevice.color }}
                  />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    {selectedDevice.name}
                  </h2>
                  <p className="text-gray-600 mb-3">
                    {selectedDevice.description}
                  </p>
                  <div className="flex items-center space-x-3">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full">
                      {selectedDevice.category}
                    </span>
                    <button
                      onClick={() => handleUseDevice(selectedDevice.type)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      使用此设备
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 技术规格 */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                技术规格
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(selectedDevice.specifications).map(
                  ([key, value]) => (
                    <div key={key} className="bg-gray-50 p-3 rounded-lg">
                      <div className="text-sm text-gray-600 capitalize">
                        {key === 'power' && '功耗'}
                        {key === 'voltage' && '电压'}
                        {key === 'protocol' && '通信协议'}
                        {key === 'pins' && '可用引脚'}
                      </div>
                      <div className="font-medium text-gray-800">
                        {Array.isArray(value) ? value.join(', ') : value}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* 功能特性 */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                功能特性
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {selectedDevice.features.map((feature, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full" />
                    <span className="text-gray-700">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* STM32连接预览 */}
            <div className="flex-1 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                STM32连接预览
              </h3>
              <div className="bg-gray-900 rounded-lg p-4 h-48 flex items-center justify-center">
                <div className="text-center text-white">
                  <div className="w-16 h-12 bg-green-700 rounded mx-auto mb-2 flex items-center justify-center">
                    <span className="text-xs font-bold">STM32</span>
                  </div>
                  <div className="text-sm text-gray-300 mb-2">
                    将连接到引脚:{' '}
                    {selectedDevice.specifications.pins?.[0] || 'GPIO'}
                  </div>
                  <div
                    className="w-8 h-8 rounded-full mx-auto"
                    style={{ backgroundColor: selectedDevice.color }}
                  />
                  <div className="text-xs text-gray-400 mt-1">
                    {selectedDevice.name}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Filter className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-lg font-medium mb-2">选择设备查看详情</p>
              <p className="text-sm">点击左侧设备卡片查看详细信息和技术规格</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
