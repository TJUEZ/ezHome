import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Zap,
  ZapOff,

  Download,
  Play,
  Square,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

interface Device {
  id: string;
  type: 'light' | 'air_conditioner' | 'fan' | 'tv' | 'sensor' | 'outlet' | 'door' | 'window' | 'camera';
  name: string;
  roomId: string;
  x: number;
  y: number;
  status: 'on' | 'off';
  properties?: {
    temperature?: number;
    [key: string]: any;
  };
}

interface Room {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

interface STM32HardwarePanelProps {
  devices: Device[];
  rooms: Room[];
  selectedDevice?: Device | null;
  onDeviceUpdate?: (deviceId: string, updates: Partial<Device>) => void;
  isSimulationRunning: boolean;
  onToggleSimulation: () => void;
  onDeviceStatusChange: (deviceId: string, status: 'on' | 'off') => void;
}

interface HardwareComponent {
  id: string;
  type: 'led' | 'relay' | 'sensor' | 'display';
  pin: string;
  deviceId: string;
  x: number;
  y: number;
  status: boolean;
}

// 按顺序分配的GPIO引脚（扩展更多引脚）
const STM32_PINS_SEQUENCE = [
  'PA0',
  'PA1',
  'PA2',
  'PA3',
  'PA4',
  'PA5',
  'PA6',
  'PA7',
  'PA8',
  'PA9',
  'PA10',
  'PA11',
  'PA12',
  'PA13',
  'PA14',
  'PA15',
  'PB0',
  'PB1',
  'PB2',
  'PB3',
  'PB4',
  'PB5',
  'PB6',
  'PB7',
  'PB8',
  'PB9',
  'PB10',
  'PB11',
  'PB12',
  'PB13',
  'PB14',
  'PB15',
  'PC0',
  'PC1',
  'PC2',
  'PC3',
  'PC4',
  'PC5',
  'PC6',
  'PC7',
  'PC8',
  'PC9',
  'PC10',
  'PC11',
  'PC12',
  'PC13',
  'PC14',
  'PC15',
  'PD0',
  'PD1',
  'PD2',
  'PD3',
  'PD4',
  'PD5',
  'PD6',
  'PD7',
  'PD8',
  'PD9',
  'PD10',
  'PD11',
  'PD12',
  'PD13',
  'PD14',
  'PD15',
  'PE0',
  'PE1',
  'PE2',
  'PE3',
  'PE4',
  'PE5',
  'PE6',
  'PE7',
  'PE8',
  'PE9',
  'PE10',
  'PE11',
  'PE12',
  'PE13',
  'PE14',
  'PE15',
];

const DEVICE_TO_HARDWARE = {
  light: { type: 'led', color: '#fbbf24' },
  air_conditioner: { type: 'relay', color: '#60a5fa' },
  fan: { type: 'relay', color: '#34d399' },
  tv: { type: 'relay', color: '#a78bfa' },
  sensor: { type: 'sensor', color: '#f87171' },
  outlet: { type: 'relay', color: '#f59e0b' },
  door: { type: 'relay', color: '#8b5cf6' },
  window: { type: 'relay', color: '#06b6d4' },
  camera: { type: 'sensor', color: '#ef4444' },
};

export const STM32HardwarePanel: React.FC<STM32HardwarePanelProps> = ({
  devices,
  rooms,
  selectedDevice,
  onDeviceUpdate,
  isSimulationRunning,
  onToggleSimulation,
  onDeviceStatusChange,
}) => {
  const [hardwareComponents, setHardwareComponents] = useState<
    HardwareComponent[]
  >([]);
  // 使用传入的isSimulationRunning状态
  const [connectionLines, setConnectionLines] = useState<
    Array<{
      from: { x: number; y: number };
      to: { x: number; y: number };
      color: string;
      path: string;
    }>
  >([]);
  // 缩放相关状态
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // 缩放控制函数
  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 0.2, 0.5));
  };

  const handleResetView = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // 鼠标拖拽处理
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // 鼠标滚轮缩放
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoomLevel((prev) => Math.max(0.5, Math.min(3, prev + delta)));
  };

  // 刺猬式布局算法 - 设备直接放在垂直延伸线的末端，山脉山谷式长度变化
  const calculateDevicePosition = (pinIndex: number) => {
    const boardCenterX = 400;
    const boardCenterY = 300;
    const boardWidth = 320;
    const boardHeight = 224;

    // 确定引脚在开发板的哪一边，大幅增加引脚间距
    const pinsPerSide = 6; // 进一步减少每边引脚数量以大幅增加间距
    const sideIndex = Math.floor(pinIndex / pinsPerSide);
    const positionOnSide = pinIndex % pinsPerSide;

    // 获取引脚位置，增加间距
    let pinX, pinY;

    switch (sideIndex) {
      case 0: // 顶部
        pinX =
          boardCenterX -
          boardWidth / 2 +
          (positionOnSide + 1) * (boardWidth / (pinsPerSide + 1));
        pinY = boardCenterY - boardHeight / 2;
        break;
      case 1: // 右侧
        pinX = boardCenterX + boardWidth / 2;
        pinY =
          boardCenterY -
          boardHeight / 2 +
          (positionOnSide + 1) * (boardHeight / (pinsPerSide + 1));
        break;
      case 2: // 底部
        pinX =
          boardCenterX +
          boardWidth / 2 -
          (positionOnSide + 1) * (boardWidth / (pinsPerSide + 1));
        pinY = boardCenterY + boardHeight / 2;
        break;
      case 3: // 左侧
      default:
        pinX = boardCenterX - boardWidth / 2;
        pinY =
          boardCenterY +
          boardHeight / 2 -
          (positionOnSide + 1) * (boardHeight / (pinsPerSide + 1));
        break;
    }

    // 山脉山谷式延伸距离 - 一长一短交替，增加基础距离
    const baseDistance = 70; // 进一步增加基础距离
    const variationDistance = 130; // 进一步增加变化距离
    const extensionDistance =
      baseDistance + (positionOnSide % 2 === 0 ? variationDistance : 0);

    let deviceX, deviceY;

    switch (sideIndex) {
      case 0: // 顶部边 - 垂直向上延伸
        deviceX = pinX;
        deviceY = pinY - extensionDistance;
        break;
      case 1: // 右侧边 - 垂直向右延伸
        deviceX = pinX + extensionDistance;
        deviceY = pinY;
        break;
      case 2: // 底部边 - 垂直向下延伸
        deviceX = pinX;
        deviceY = pinY + extensionDistance;
        break;
      case 3: // 左侧边 - 垂直向左延伸
      default:
        deviceX = pinX - extensionDistance;
        deviceY = pinY;
        break;
    }

    return { x: deviceX, y: deviceY };
  };

  // 获取开发板引脚的实际位置
  const getBoardPinPosition = (pinIndex: number) => {
    const boardCenterX = 400;
    const boardCenterY = 300;
    const boardWidth = 320; // 开发板宽度
    const boardHeight = 224; // 开发板高度

    // 将引脚分布在开发板四个边上，大幅增加间距
    const pinsPerSide = 6; // 进一步减少每边引脚数量以大幅增加间距
    const sideIndex = Math.floor(pinIndex / pinsPerSide);
    const positionOnSide = pinIndex % pinsPerSide;

    let pinX, pinY;

    switch (sideIndex) {
      case 0: // 顶部
        pinX =
          boardCenterX -
          boardWidth / 2 +
          (positionOnSide + 1) * (boardWidth / (pinsPerSide + 1));
        pinY = boardCenterY - boardHeight / 2;
        break;
      case 1: // 右侧
        pinX = boardCenterX + boardWidth / 2;
        pinY =
          boardCenterY -
          boardHeight / 2 +
          (positionOnSide + 1) * (boardHeight / (pinsPerSide + 1));
        break;
      case 2: // 底部
        pinX =
          boardCenterX +
          boardWidth / 2 -
          (positionOnSide + 1) * (boardWidth / (pinsPerSide + 1));
        pinY = boardCenterY + boardHeight / 2;
        break;
      case 3: // 左侧
      default:
        pinX = boardCenterX - boardWidth / 2;
        pinY =
          boardCenterY +
          boardHeight / 2 -
          (positionOnSide + 1) * (boardHeight / (pinsPerSide + 1));
        break;
    }

    return { x: pinX, y: pinY };
  };

  // 计算连接路径（直线连接，刺猬状）
  const calculateConnectionPath = (
    from: { x: number; y: number },
    to: { x: number; y: number }
  ) => {
    // 直接从引脚连接到设备位置，形成完美的刺猬状
    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  };

  // 根据设备自动生成硬件组件
  useEffect(() => {
    const components: HardwareComponent[] = [];
    const lines: Array<{
      from: { x: number; y: number };
      to: { x: number; y: number };
      color: string;
      path: string;
    }> = [];

    devices.forEach((device, index) => {
      const hardwareInfo = DEVICE_TO_HARDWARE[device.type];

      // 按顺序分配引脚，从PA0开始
      if (index < STM32_PINS_SEQUENCE.length) {
        const pin = STM32_PINS_SEQUENCE[index];

        // 使用刺猬式布局算法计算设备位置
        const devicePosition = calculateDevicePosition(index);

        const component: HardwareComponent = {
          id: `hw_${device.id}`,
          type: hardwareInfo.type as HardwareComponent['type'],
          pin: pin,
          deviceId: device.id,
          x: devicePosition.x,
          y: devicePosition.y,
          status: device.status === 'on',
        };

        components.push(component);

        // 获取开发板引脚的实际位置
        const pinPosition = getBoardPinPosition(index);

        // 创建连接线
        const connectionPath = calculateConnectionPath(
          pinPosition,
          devicePosition
        );

        lines.push({
          from: pinPosition,
          to: devicePosition,
          color: hardwareInfo.color,
          path: connectionPath,
        });
      }
    });

    setHardwareComponents(components);
    setConnectionLines(lines);
  }, [devices]);

  const handleDeviceToggle = (deviceId: string) => {
    const device = devices.find((d) => d.id === deviceId);
    if (device) {
      const newStatus = device.status === 'on' ? 'off' : 'on';
      onDeviceStatusChange(deviceId, newStatus);
      onDeviceUpdate?.(deviceId, { status: newStatus });
    }
  };

  const handleTemperatureChange = (deviceId: string, temperature: number) => {
    onDeviceUpdate?.(deviceId, {
      properties: {
        ...devices.find((d) => d.id === deviceId)?.properties,
        temperature,
      },
    });
  };

  const handleToggleSimulation = () => {
    onToggleSimulation();
    console.log(
      isSimulationRunning
        ? 'Stopping STM32 simulation...'
        : 'Starting STM32 simulation...'
    );
  };

  const generateCode = () => {
    // 生成STM32代码的逻辑
    const code = generateSTM32Code(devices, hardwareComponents);
    downloadCode(code);
  };

  const generateSTM32Code = (
    devices: Device[],
    components: HardwareComponent[]
  ) => {
    const includes = `#include "stm32f4xx_hal.h"
#include "main.h"
#include "mqtt_client.h"

`;

    const defines =
      components
        .map(
          (comp) =>
            `#define ${comp.pin}_PIN GPIO_PIN_${comp.pin.slice(-1)}
#define ${comp.pin}_PORT GPIO${comp.pin.charAt(1)}`
        )
        .join('\n') + '\n\n';

    const initCode = `void GPIO_Init(void) {
  GPIO_InitTypeDef GPIO_InitStruct = {0};
  
${components
  .map(
    (
      comp
    ) => `  // ${comp.pin} for ${devices.find((d) => d.id === comp.deviceId)?.name}
  GPIO_InitStruct.Pin = ${comp.pin}_PIN;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(${comp.pin}_PORT, &GPIO_InitStruct);`
  )
  .join('\n\n')}
}\n\n`;

    const controlCode = `void device_control(const char* device_id, const char* command) {
${components
  .map((comp) => {
    const device = devices.find((d) => d.id === comp.deviceId);
    return `  if (strcmp(device_id, "${device?.id}") == 0) {
    if (strcmp(command, "on") == 0) {
      HAL_GPIO_WritePin(${comp.pin}_PORT, ${comp.pin}_PIN, GPIO_PIN_SET);
    } else if (strcmp(command, "off") == 0) {
      HAL_GPIO_WritePin(${comp.pin}_PORT, ${comp.pin}_PIN, GPIO_PIN_RESET);
    }
  }`;
  })
  .join('\n')}
}\n\n`;

    const mainCode = `int main(void) {
  HAL_Init();
  SystemClock_Config();
  GPIO_Init();
  MQTT_Init();
  
  while (1) {
    MQTT_Process();
    HAL_Delay(100);
  }
}`;

    return includes + defines + initCode + controlCode + mainCode;
  };

  const downloadCode = (code: string) => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stm32_smart_home.c';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getRoomName = (roomId: string) => {
    return rooms.find((room) => room.id === roomId)?.name || '未知房间';
  };

  return (
    <div className="h-full flex flex-col bg-gray-800 text-white">
      {/* 标题栏 */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Cpu className="w-6 h-6 text-blue-400" />
            <h2 className="text-lg font-semibold">STM32硬件仿真面板</h2>
          </div>
          <div className="flex space-x-2">
            {/* 缩放控制按钮 */}
            <div className="flex items-center space-x-1 bg-gray-700 rounded-lg p-1">
              <button
                onClick={handleZoomOut}
                className="p-1 hover:bg-gray-600 rounded transition-colors"
                title="缩小"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs px-2 text-gray-300">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="p-1 hover:bg-gray-600 rounded transition-colors"
                title="放大"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={handleResetView}
                className="p-1 hover:bg-gray-600 rounded transition-colors"
                title="重置视图"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={handleToggleSimulation}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                isSimulationRunning
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {isSimulationRunning ? (
                <Square className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{isSimulationRunning ? '停止' : '启动'}仿真</span>
            </button>
            <button
              onClick={generateCode}
              className="flex items-center space-x-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>下载代码</span>
            </button>
          </div>
        </div>
      </div>

      {/* 硬件可视化区域 */}
      <div className="flex-1 p-4 overflow-hidden">
        <div
          className="relative w-full h-full bg-gray-900 rounded-lg border border-gray-600 cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.15) 1px, transparent 0)',
            backgroundSize: `${20 * zoomLevel}px ${20 * zoomLevel}px`,
            backgroundPosition: `${panOffset.x}px ${panOffset.y}px`,
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          {/* 缩放和平移容器 */}
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
              transformOrigin: 'center center',
            }}
          >
            {/* STM32开发板 - 居中显示 */}
            <div className="absolute" style={{ left: 240, top: 188 }}>
              <div className="relative">
                {/* 主板PCB */}
                <div
                  className="w-80 h-56 bg-green-800 rounded-lg border-2 border-green-600 shadow-lg"
                  style={{
                    background:
                      'linear-gradient(135deg, #065f46 0%, #047857 50%, #059669 100%)',
                  }}
                >
                  {/* USB接口 */}
                  <div className="absolute -left-3 top-12 w-6 h-12 bg-gray-300 border border-gray-400 rounded-sm">
                    <div className="w-full h-3 bg-black mt-4"></div>
                  </div>

                  {/* 电源LED */}
                  <div className="absolute top-6 right-6 flex space-x-3">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  </div>

                  {/* 主芯片 */}
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <div className="w-20 h-20 bg-gray-800 border border-gray-600 flex flex-col items-center justify-center">
                      <Cpu className="w-8 h-8 text-gray-300" />
                      <div className="text-white text-xs font-mono mt-1">
                        STM32
                      </div>
                    </div>
                  </div>

                  {/* ESP32通讯模块 */}
                  <div className="absolute top-4 left-16">
                    <div className="relative">
                      <div className="w-20 h-12 bg-gradient-to-br from-blue-800 to-blue-900 border border-blue-600 rounded-md shadow-lg">
                        <div className="text-white text-xs font-bold text-center mt-1">
                          ESP32
                        </div>
                        <div className="text-white text-xs text-center">
                          WiFi/BT
                        </div>
                        {/* ESP32状态指示灯 */}
                        <div className="absolute top-1 right-1 flex space-x-1">
                          <div
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSimulationRunning
                                ? 'bg-green-400 animate-pulse'
                                : 'bg-gray-600'
                            }`}
                            title="WiFi连接状态"
                          ></div>
                          <div
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSimulationRunning
                                ? 'bg-blue-400 animate-pulse'
                                : 'bg-gray-600'
                            }`}
                            title="MQTT连接状态"
                          ></div>
                        </div>
                        {/* ESP32天线 */}
                        <div className="absolute -top-1 -right-1 w-3 h-1 bg-yellow-500 rounded-full"></div>
                      </div>
                      {/* ESP32连接线到主芯片 */}
                      <svg
                        className="absolute top-6 left-20 w-8 h-4"
                        viewBox="0 0 32 16"
                      >
                        <path
                          d="M0 8 L32 8"
                          stroke="#60a5fa"
                          strokeWidth="1"
                          strokeDasharray="2,2"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* 晶振 */}
                  <div className="absolute top-8 left-8 w-6 h-8 bg-gray-400 rounded-sm flex items-center justify-center">
                    <div className="text-xs font-mono">8MHz</div>
                  </div>

                  {/* GPIO引脚标识 - 只显示使用的引脚 */}
                  {devices
                    .slice(0, STM32_PINS_SEQUENCE.length)
                    .map((_device, index) => {
                      const pinPosition = getBoardPinPosition(index);
                      const pin = STM32_PINS_SEQUENCE[index];
                      const boardCenterX = 400;
                      const boardCenterY = 300;

                      // 计算相对于开发板的位置
                      const relativeX = pinPosition.x - boardCenterX + 160; // 160是开发板宽度的一半
                      const relativeY = pinPosition.y - boardCenterY + 112; // 112是开发板高度的一半

                      return (
                        <div
                          key={`pin-${index}`}
                          className="absolute"
                          style={{ left: relativeX - 8, top: relativeY - 8 }}
                        >
                          <div className="w-4 h-4 bg-yellow-400 rounded-full border border-yellow-600 shadow-inner flex items-center justify-center">
                            <div className="w-2 h-2 bg-yellow-600 rounded-full"></div>
                          </div>
                          <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-white text-xs font-mono bg-black bg-opacity-70 px-1 rounded whitespace-nowrap">
                            {pin}
                          </div>
                        </div>
                      );
                    })}

                  {/* 板子标识 */}
                  <div className="absolute bottom-3 left-3 text-white font-bold">
                    <div className="text-sm">STM32F407VGT6</div>
                    <div className="text-xs text-green-300">
                      Development Board
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 连接线 - 杜邦线样式 */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {connectionLines.map((line, index) => {
                return (
                  <g key={index}>
                    {/* 杜邦线外层 */}
                    <path
                      d={line.path}
                      stroke="#1f2937"
                      strokeWidth="6"
                      fill="none"
                      opacity="0.8"
                    />
                    {/* 杜邦线内层 */}
                    <path
                      d={line.path}
                      stroke={line.color}
                      strokeWidth="3"
                      fill="none"
                      strokeDasharray={isSimulationRunning ? '8,4' : 'none'}
                      className={isSimulationRunning ? 'animate-pulse' : ''}
                    />
                    {/* 连接点 */}
                    <circle
                      cx={line.from.x}
                      cy={line.from.y}
                      r="3"
                      fill="#374151"
                      stroke="#6b7280"
                      strokeWidth="1"
                    />
                    <circle
                      cx={line.to.x}
                      cy={line.to.y}
                      r="3"
                      fill="#374151"
                      stroke="#6b7280"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}
            </svg>

            {/* 硬件组件 */}
            {hardwareComponents.map((component) => {
              const device = devices.find((d) => d.id === component.deviceId);
              const hardwareInfo = DEVICE_TO_HARDWARE[device?.type || 'light'];

              return (
                <div
                  key={component.id}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2"
                  style={{ left: component.x, top: component.y }}
                >
                  {/* 面包板基座 */}
                  <div className="relative">
                    <div className="w-16 h-12 bg-yellow-100 border border-yellow-300 rounded-sm shadow-md">
                      {/* 面包板孔位 */}
                      <div className="grid grid-cols-8 grid-rows-6 gap-0.5 p-1">
                        {Array.from({ length: 48 }).map((_, i) => (
                          <div
                            key={i}
                            className="w-0.5 h-0.5 bg-yellow-300 rounded-full"
                          ></div>
                        ))}
                      </div>
                    </div>

                    {/* 实际组件 */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                      {component.type === 'led' && (
                        <div
                          className="relative cursor-pointer transition-all duration-300"
                          onClick={() =>
                            device && handleDeviceToggle(device.id)
                          }
                        >
                          {/* LED外壳 */}
                          <div className="w-6 h-8 bg-gray-200 rounded-t-full border border-gray-400 shadow-sm">
                            {/* LED发光部分 */}
                            <div
                              className={`w-4 h-4 rounded-full mx-auto mt-1 transition-all duration-300 ${
                                component.status ? 'animate-pulse' : ''
                              }`}
                              style={{
                                backgroundColor: component.status
                                  ? hardwareInfo.color
                                  : '#6b7280',
                                boxShadow: component.status
                                  ? `0 0 15px ${hardwareInfo.color}, 0 0 30px ${hardwareInfo.color}`
                                  : 'none',
                              }}
                            ></div>
                          </div>
                          {/* LED引脚 */}
                          <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 flex space-x-1">
                            <div className="w-0.5 h-2 bg-gray-600"></div>
                            <div className="w-0.5 h-2 bg-gray-600"></div>
                          </div>
                        </div>
                      )}

                      {component.type === 'relay' && (
                        <div className="relative">
                          <div
                            className="cursor-pointer transition-all"
                            onClick={() =>
                              device && handleDeviceToggle(device.id)
                            }
                          >
                            {/* 继电器外壳 */}
                            <div className="w-8 h-6 bg-blue-900 border border-blue-700 rounded-sm shadow-md">
                              <div className="text-white text-xs font-bold text-center leading-6">
                                RELAY
                              </div>
                              {/* 状态指示 */}
                              <div
                                className={`absolute top-0 right-0 w-2 h-2 rounded-full ${
                                  component.status
                                    ? 'bg-green-400'
                                    : 'bg-red-400'
                                }`}
                              ></div>
                            </div>
                            {/* 继电器引脚 */}
                            <div className="absolute -bottom-1 left-0 right-0 flex justify-around">
                              {Array.from({ length: 4 }).map((_, i) => (
                                <div
                                  key={i}
                                  className="w-0.5 h-2 bg-gray-600"
                                ></div>
                              ))}
                            </div>
                          </div>

                          {/* 空调温度控制 */}
                          {device?.type === 'air_conditioner' &&
                            component.status && (
                              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-80 text-white text-xs px-2 py-1 rounded flex items-center space-x-1">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const currentTemp =
                                      device.properties?.temperature || 24;
                                    if (currentTemp > 16) {
                                      handleTemperatureChange(
                                        device.id,
                                        currentTemp - 1
                                      );
                                    }
                                  }}
                                  className="w-4 h-4 bg-blue-600 hover:bg-blue-700 rounded text-center leading-none"
                                >
                                  -
                                </button>
                                <span className="min-w-6 text-center">
                                  {device.properties?.temperature || 24}°
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const currentTemp =
                                      device.properties?.temperature || 24;
                                    if (currentTemp < 30) {
                                      handleTemperatureChange(
                                        device.id,
                                        currentTemp + 1
                                      );
                                    }
                                  }}
                                  className="w-4 h-4 bg-red-600 hover:bg-red-700 rounded text-center leading-none"
                                >
                                  +
                                </button>
                              </div>
                            )}
                        </div>
                      )}

                      {component.type === 'sensor' && (
                        <div className="relative">
                          {/* 传感器模块 */}
                          <div className="w-8 h-8 bg-green-800 border border-green-600 rounded-sm shadow-md">
                            <div className="text-white text-xs font-bold text-center leading-8">
                              DHT
                            </div>
                            {/* 传感器孔 */}
                            <div className="absolute top-1 right-1 w-2 h-2 bg-black rounded-full"></div>
                          </div>
                          {/* 传感器引脚 */}
                          <div className="absolute -bottom-1 left-0 right-0 flex justify-around">
                            {Array.from({ length: 3 }).map((_, i) => (
                              <div
                                key={i}
                                className="w-0.5 h-2 bg-gray-600"
                              ></div>
                            ))}
                          </div>
                        </div>
                      )}

                      {component.type === 'display' && (
                        <div className="relative">
                          {/* 数码管显示 */}
                          <div className="w-10 h-8 bg-black border border-gray-600 rounded-sm shadow-md">
                            {/* 7段数码管 */}
                            <div className="relative w-full h-full p-1">
                              <div
                                className={`w-full h-full flex items-center justify-center text-lg font-mono ${
                                  component.status
                                    ? 'text-red-500'
                                    : 'text-gray-700'
                                }`}
                              >
                                8
                              </div>
                            </div>
                          </div>
                          {/* 显示器引脚 */}
                          <div className="absolute -bottom-1 left-0 right-0 flex justify-around">
                            {Array.from({ length: 6 }).map((_, i) => (
                              <div
                                key={i}
                                className="w-0.5 h-2 bg-gray-600"
                              ></div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 组件标签和连接线 */}
                  <div className="mt-4 text-center">
                    <div className="bg-gray-800 px-2 py-1 rounded border border-gray-600">
                      <div className="text-xs font-medium text-yellow-400">
                        {component.pin}
                      </div>
                      <div className="text-xs text-gray-300">
                        {getRoomName(device?.roomId || '')}-{device?.name}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 设备状态面板 */}
      <div className="p-4 border-t border-gray-700">
        <h3 className="text-sm font-semibold mb-3 text-gray-300">设备状态</h3>
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {devices.map((device) => {
            const component = hardwareComponents.find(
              (c) => c.deviceId === device.id
            );
            const hardwareInfo = DEVICE_TO_HARDWARE[device.type];

            return (
              <div
                key={device.id}
                className={`flex items-center justify-between p-2 rounded-lg border ${
                  selectedDevice?.id === device.id
                    ? 'border-blue-500 bg-blue-900/30'
                    : 'border-gray-600 bg-gray-700'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor:
                        device.status === 'on' ? hardwareInfo.color : '#6b7280',
                    }}
                  />
                  <div>
                    <div className="text-sm font-medium">{device.name}</div>
                    <div className="text-xs text-gray-400">
                      {getRoomName(device.roomId)} • {component?.pin || 'N/A'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDeviceToggle(device.id)}
                  className={`p-1 rounded transition-colors ${
                    device.status === 'on'
                      ? 'text-yellow-400 hover:text-yellow-300'
                      : 'text-gray-500 hover:text-gray-400'
                  }`}
                >
                  {device.status === 'on' ? (
                    <Zap className="w-4 h-4" />
                  ) : (
                    <ZapOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {devices.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Cpu className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>暂无设备</p>
            <p className="text-xs">
              在左侧添加设备后，这里将显示对应的硬件连接
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
