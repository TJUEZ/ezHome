import React, { useState, useRef, useCallback } from 'react';
import {
  Plus,
  Edit,
  Trash2,

  Lightbulb,
  Wind,
  Tv,
  Thermometer,
  Zap,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { InputModal } from './InputModal';

interface Device {
  id: string;
  name: string;
  type:
    | 'light'
    | 'fan'
    | 'air_conditioner'
    | 'tv'
    | 'door'
    | 'window'
    | 'camera'
    | 'sensor'
    | 'outlet';
  x: number;
  y: number;
  status: 'on' | 'off';
  roomId: string;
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

interface HomeLayoutEditorProps {
  rooms: Room[];
  devices: Device[];
  selectedDevice?: Device | null;
  onAddDevice: (device: Device) => void;
  onUpdateDevice: (deviceId: string, updates: Partial<Device>) => void;
  onDeleteDevice: (deviceId: string) => void;
  onDeviceSelect?: (device: Device | null) => void;
  onAddRoom: (room: Room) => void;
  onUpdateRoom: (roomId: string, updates: Partial<Room>) => void;
  onDeleteRoom: (roomId: string) => void;
  onDeviceStatusChange?: (deviceId: string, status: 'on' | 'off') => void;
}

const DEVICE_ICONS = {
  light: Lightbulb,
  air_conditioner: Wind,
  fan: Wind,
  tv: Tv,
  sensor: Thermometer,
  outlet: Zap,
  door: Zap,
  window: Zap,
  camera: Thermometer,
};

const DEVICE_TYPES = [
  { type: 'light', label: '灯具', color: '#fbbf24' },
  { type: 'air_conditioner', label: '空调', color: '#60a5fa' },
  { type: 'fan', label: '风扇', color: '#34d399' },
  { type: 'tv', label: '电视', color: '#a78bfa' },
  { type: 'sensor', label: '传感器', color: '#f87171' },
  { type: 'outlet', label: '插座', color: '#f59e0b' },
];

export const HomeLayoutEditor: React.FC<HomeLayoutEditorProps> = ({
  rooms,
  devices,
  selectedDevice,
  onAddDevice,
  onUpdateDevice,
  onDeleteDevice,
  onDeviceSelect,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  onDeviceStatusChange,
}) => {
  const [isAddingRoom, setIsAddingRoom] = useState(false);
  const [selectedDeviceType, setSelectedDeviceType] = useState<string | null>(
    null
  );
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [previewRoom, setPreviewRoom] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // 缩放和平移状态
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 });

  // 模态框状态
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState<{
    title: string;
    placeholder: string;
    defaultValue: string;
    onConfirm: (value: string) => void;
  } | null>(null);

  // 设备控制面板显示状态
  const [showControlPanel, setShowControlPanel] = useState<string | null>(null);

  // 打开输入模态框的辅助函数
  const openInputModal = (
    title: string,
    placeholder: string,
    defaultValue: string,
    onConfirm: (value: string) => void
  ) => {
    setModalConfig({ title, placeholder, defaultValue, onConfirm });
    setIsModalOpen(true);
  };

  // 关闭模态框
  const closeModal = () => {
    setIsModalOpen(false);
    setModalConfig(null);
  };

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent) => {
      if (!canvasRef.current || isPanning) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left - panOffset.x) / zoomLevel;
      const y = (e.clientY - rect.top - panOffset.y) / zoomLevel;

      if (isAddingRoom && dragStart) {
        // 完成房间添加
        const width = Math.abs(x - dragStart.x);
        const height = Math.abs(y - dragStart.y);
        const roomX = Math.min(x, dragStart.x);
        const roomY = Math.min(y, dragStart.y);

        if (width > 50 && height > 50) {
          const newRoom: Room = {
            id: `room_${Date.now()}`,
            name: `房间${rooms.length + 1}`,
            x: roomX,
            y: roomY,
            width,
            height,
            color: '#f3f4f6',
          };
          onAddRoom(newRoom);
        }

        setIsAddingRoom(false);
        setDragStart(null);
      } else if (selectedDeviceType) {
        // 添加设备
        const targetRoom = rooms.find(
          (room) =>
            x >= room.x &&
            x <= room.x + room.width &&
            y >= room.y &&
            y <= room.y + room.height
        );

        if (targetRoom) {
          const deviceType = DEVICE_TYPES.find(
            (dt) => dt.type === selectedDeviceType
          );
          const newDevice: Device = {
            id: `device_${Date.now()}`,
            type: selectedDeviceType as Device['type'],
            name: `${deviceType?.label || '设备'}${devices.filter((d) => d.type === selectedDeviceType).length + 1}`,
            roomId: targetRoom.id,
            x: x - targetRoom.x,
            y: y - targetRoom.y,
            status: 'off',
            properties: {},
          };
          onAddDevice(newDevice);
          setSelectedDeviceType(null);
        }
      } else {
        // 取消选择
        onDeviceSelect?.(null);
      }
    },
    [
      isAddingRoom,
      dragStart,
      selectedDeviceType,
      rooms,
      devices,
      onAddRoom,
      onAddDevice,
      onDeviceSelect,
    ]
  );

  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;

      // 检查是否按住空格键进行平移
      if (e.ctrlKey || e.metaKey) {
        setIsPanning(true);
        setLastPanPoint({ x: clientX, y: clientY });
        return;
      }

      if (isAddingRoom) {
        const x = (clientX - panOffset.x) / zoomLevel;
        const y = (clientY - panOffset.y) / zoomLevel;
        setDragStart({ x, y });
      }
    },
    [isAddingRoom, panOffset, zoomLevel]
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;

      // 处理平移
      if (isPanning) {
        const deltaX = clientX - lastPanPoint.x;
        const deltaY = clientY - lastPanPoint.y;
        setPanOffset((prev) => ({
          x: prev.x + deltaX,
          y: prev.y + deltaY,
        }));
        setLastPanPoint({ x: clientX, y: clientY });
        return;
      }

      if (!isAddingRoom || !dragStart) return;

      const x = (clientX - panOffset.x) / zoomLevel;
      const y = (clientY - panOffset.y) / zoomLevel;

      // 更新预览房间
      const width = Math.abs(x - dragStart.x);
      const height = Math.abs(y - dragStart.y);

      if (width > 10 && height > 10) {
        setPreviewRoom({
          x: Math.min(dragStart.x, x),
          y: Math.min(dragStart.y, y),
          width,
          height,
        });
      } else {
        setPreviewRoom(null);
      }
    },
    [isAddingRoom, dragStart, isPanning, lastPanPoint, panOffset, zoomLevel]
  );

  const handleCanvasMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning) {
        setIsPanning(false);
        return;
      }

      if (!isAddingRoom || !dragStart) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = (e.clientX - rect.left - panOffset.x) / zoomLevel;
      const y = (e.clientY - rect.top - panOffset.y) / zoomLevel;

      const width = Math.abs(x - dragStart.x);
      const height = Math.abs(y - dragStart.y);

      if (width > 50 && height > 50) {
        const newRoom: Room = {
          id: `room_${Date.now()}`,
          name: `房间${rooms.length + 1}`,
          x: Math.min(dragStart.x, x),
          y: Math.min(dragStart.y, y),
          width,
          height,
          color: '#f3f4f6',
        };
        onAddRoom(newRoom);
      }

      setDragStart(null);
      setPreviewRoom(null);
      setIsAddingRoom(false);
    },
    [
      isAddingRoom,
      dragStart,
      rooms.length,
      onAddRoom,
      panOffset,
      zoomLevel,
      isPanning,
    ]
  );

  const handleCanvasMouseLeave = useCallback(() => {
    if (isAddingRoom) {
      setDragStart(null);
      setPreviewRoom(null);
      setIsAddingRoom(false);
    }
    setIsPanning(false);
  }, [isAddingRoom]);

  const [isDraggingDevice, setIsDraggingDevice] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const handleDeviceClick = useCallback(
    (device: Device, e: React.MouseEvent) => {
      e.stopPropagation();

      // 如果按住Ctrl键，则切换设备状态
      if (e.ctrlKey) {
        const newStatus = device.status === 'on' ? 'off' : 'on';
        onUpdateDevice(device.id, { status: newStatus });
        onDeviceStatusChange?.(device.id, newStatus);
        return;
      }

      // 普通点击显示/隐藏控制面板
      setShowControlPanel((prev) => (prev === device.id ? null : device.id));
      onDeviceSelect?.(device);
    },
    [onDeviceSelect, onUpdateDevice, onDeviceStatusChange]
  );

  const handleDeviceToggle = useCallback(
    (device: Device, e: React.MouseEvent) => {
      e.stopPropagation();
      const newStatus = device.status === 'on' ? 'off' : 'on';
      onUpdateDevice(device.id, { status: newStatus });
      onDeviceStatusChange?.(device.id, newStatus);
    },
    [onUpdateDevice, onDeviceStatusChange]
  );

  const handleTemperatureChange = useCallback(
    (device: Device, temperature: number) => {
      onUpdateDevice(device.id, {
        properties: {
          ...device.properties,
          temperature,
        },
      });
    },
    [onUpdateDevice]
  );

  const handleDeviceMouseDown = useCallback(
    (device: Device, e: React.MouseEvent) => {
      e.stopPropagation();
      setIsDraggingDevice(device.id);

      const room = rooms.find((r) => r.id === device.roomId);
      if (room) {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          const mouseX = (e.clientX - rect.left - panOffset.x) / zoomLevel;
          const mouseY = (e.clientY - rect.top - panOffset.y) / zoomLevel;
          const deviceAbsX = room.x + device.x;
          const deviceAbsY = room.y + device.y;

          setDragOffset({
            x: mouseX - deviceAbsX,
            y: mouseY - deviceAbsY,
          });
        }
      }
    },
    [rooms, panOffset, zoomLevel]
  );

  const handleDeviceMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDraggingDevice || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX =
        (e.clientX - rect.left - panOffset.x) / zoomLevel - dragOffset.x;
      const mouseY =
        (e.clientY - rect.top - panOffset.y) / zoomLevel - dragOffset.y;

      // 找到设备所在的房间
      const targetRoom = rooms.find(
        (room) =>
          mouseX >= room.x &&
          mouseX <= room.x + room.width &&
          mouseY >= room.y &&
          mouseY <= room.y + room.height
      );

      if (targetRoom) {
        const newX = mouseX - targetRoom.x;
        const newY = mouseY - targetRoom.y;

        // 确保设备在房间边界内
        const clampedX = Math.max(16, Math.min(targetRoom.width - 16, newX));
        const clampedY = Math.max(16, Math.min(targetRoom.height - 16, newY));

        onUpdateDevice(isDraggingDevice, {
          roomId: targetRoom.id,
          x: clampedX,
          y: clampedY,
        });
      }
    },
    [isDraggingDevice, dragOffset, rooms, onUpdateDevice, panOffset, zoomLevel]
  );

  const handleDeviceMouseUp = useCallback(() => {
    setIsDraggingDevice(null);
    setDragOffset({ x: 0, y: 0 });
  }, []);

  const handleDeleteDevice = useCallback(
    (deviceId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const device = devices.find((d) => d.id === deviceId);
      if (device && confirm(`确定删除设备 "${device.name}" 吗？`)) {
        onDeleteDevice(deviceId);
      }
    },
    [devices, onDeleteDevice]
  );

  const startAddingRoom = () => {
    setIsAddingRoom(true);
    setSelectedDeviceType(null);
  };

  const selectDeviceType = (type: string) => {
    setSelectedDeviceType(type);
    setIsAddingRoom(false);
  };

  // 缩放控制函数
  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev * 1.2, 3));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev / 1.2, 0.3));
  };

  const handleResetView = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // 鼠标滚轮缩放
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoomLevel((prev) => Math.max(0.3, Math.min(3, prev * delta)));
  }, []);

  return (
    <div className="h-full flex flex-col bg-white">
      {/* 工具栏 */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            家庭平面图编辑器
          </h2>
          <div className="flex items-center space-x-2">
            {/* 缩放控制 */}
            <div className="flex items-center space-x-1 bg-white border border-gray-300 rounded-lg p-1">
              <button
                onClick={handleZoomOut}
                className="p-1 hover:bg-gray-100 rounded"
                title="缩小"
              >
                <ZoomOut className="w-4 h-4 text-gray-600" />
              </button>
              <span className="text-xs text-gray-600 px-2 min-w-[3rem] text-center">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="p-1 hover:bg-gray-100 rounded"
                title="放大"
              >
                <ZoomIn className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={handleResetView}
                className="p-1 hover:bg-gray-100 rounded"
                title="重置视图"
              >
                <RotateCcw className="w-4 h-4 text-gray-600" />
              </button>
            </div>
            <button
              onClick={startAddingRoom}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                isAddingRoom
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>添加房间</span>
            </button>
          </div>
        </div>

        {/* 设备类型选择 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            选择设备类型：
          </label>
          <div className="flex flex-wrap gap-2">
            {DEVICE_TYPES.map((deviceType) => {
              const Icon =
                DEVICE_ICONS[deviceType.type as keyof typeof DEVICE_ICONS];
              return (
                <button
                  key={deviceType.type}
                  onClick={() => selectDeviceType(deviceType.type)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-colors ${
                    selectedDeviceType === deviceType.type
                      ? 'bg-blue-100 border-blue-300 text-blue-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Icon
                    className="w-4 h-4"
                    style={{ color: deviceType.color }}
                  />
                  <span className="text-sm">{deviceType.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedDeviceType && (
          <div className="mt-2 p-2 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">
              点击房间内的位置来添加
              {DEVICE_TYPES.find((dt) => dt.type === selectedDeviceType)?.label}
            </p>
          </div>
        )}

        {isAddingRoom && (
          <div className="mt-2 p-2 bg-green-50 rounded-lg">
            <p className="text-sm text-green-700">按住鼠标左键拖拽来创建房间</p>
          </div>
        )}

        <div className="mt-2 p-2 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-600">
            提示：按住 Ctrl/Cmd + 鼠标拖拽可平移视图，滚轮可缩放
          </p>
        </div>
      </div>

      {/* 画布区域 */}
      <div className="flex-1 overflow-hidden relative">
        <div
          ref={canvasRef}
          className="w-full h-full bg-gray-100 relative overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(circle, #d1d5db 1px, transparent 1px)',
            backgroundSize: `${20 * zoomLevel}px ${20 * zoomLevel}px`,
            backgroundPosition: `${panOffset.x}px ${panOffset.y}px`,
            cursor: isPanning
              ? 'grabbing'
              : isAddingRoom
                ? 'crosshair'
                : 'default',
          }}
          onClick={(e) => {
            handleCanvasClick(e);
            setShowControlPanel(null);
          }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={(e) => {
            handleCanvasMouseMove(e);
            handleDeviceMouseMove(e);
          }}
          onMouseUp={(e) => {
            handleCanvasMouseUp(e);
            handleDeviceMouseUp();
          }}
          onMouseLeave={() => {
            handleCanvasMouseLeave();
            handleDeviceMouseUp();
          }}
          onWheel={handleWheel}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
              transformOrigin: '0 0',
            }}
          >
            {/* 渲染房间 */}
            {rooms.map((room) => (
              <div
                key={room.id}
                className="absolute border-2 border-gray-400 bg-gray-100 bg-opacity-50"
                style={{
                  left: room.x,
                  top: room.y,
                  width: room.width,
                  height: room.height,
                  backgroundColor: room.color,
                }}
              >
                {/* 房间标签 */}
                <div className="absolute top-2 left-2 bg-white px-2 py-1 rounded shadow-sm border">
                  <span className="text-sm font-medium text-gray-700">
                    {room.name}
                  </span>
                </div>

                {/* 房间操作按钮 */}
                <div className="absolute top-2 right-2 flex space-x-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openInputModal(
                        '修改房间名称',
                        '请输入房间名称',
                        room.name,
                        (newName) => {
                          if (newName && newName !== room.name) {
                            onUpdateRoom(room.id, { name: newName });
                          }
                        }
                      );
                    }}
                    className="p-1 bg-white rounded shadow-sm border hover:bg-gray-50"
                  >
                    <Edit className="w-3 h-3 text-gray-600" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`确定删除房间 "${room.name}" 吗？`)) {
                        onDeleteRoom(room.id);
                      }
                    }}
                    className="p-1 bg-white rounded shadow-sm border hover:bg-red-50"
                  >
                    <Trash2 className="w-3 h-3 text-red-600" />
                  </button>
                </div>

                {/* 渲染房间内的设备 */}
                {devices
                  .filter((device) => device.roomId === room.id)
                  .map((device) => {
                    const Icon = DEVICE_ICONS[device.type];
                    const deviceType = DEVICE_TYPES.find(
                      (dt) => dt.type === device.type
                    );
                    const isSelected = selectedDevice?.id === device.id;
                    const isDragging = isDraggingDevice === device.id;

                    return (
                      <div
                        key={device.id}
                        className={`absolute group transition-all ${
                          isSelected ? 'z-20' : isDragging ? 'z-30' : 'z-10'
                        }`}
                        style={{
                          left: device.x - 16,
                          top: device.y - 16,
                        }}
                      >
                        {/* 设备图标 */}
                        <div
                          className={`w-8 h-8 rounded-full border-2 cursor-move transition-all ${
                            isSelected
                              ? 'border-blue-500 bg-blue-100 scale-110'
                              : isDragging
                                ? 'border-green-500 bg-green-100 scale-110 shadow-lg'
                                : 'border-gray-400 bg-white hover:scale-105'
                          }`}
                          style={{
                            backgroundColor:
                              device.status === 'on'
                                ? deviceType?.color
                                : 'white',
                          }}
                          onClick={(e) => handleDeviceClick(device, e)}
                          onMouseDown={(e) => handleDeviceMouseDown(device, e)}
                          title={device.name}
                        >
                          <Icon
                            className="w-4 h-4 m-2"
                            style={{
                              color:
                                device.status === 'on'
                                  ? 'white'
                                  : deviceType?.color,
                            }}
                          />
                        </div>

                        {/* 设备控制面板 - 点击显示 */}
                        {showControlPanel === device.id && (
                          <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-white border rounded shadow-lg p-2 z-50 min-w-max">
                            <div className="text-xs font-semibold mb-1 text-center">
                              {device.name}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => handleDeviceToggle(device, e)}
                                className={`px-2 py-1 text-xs rounded transition-colors ${
                                  device.status === 'on'
                                    ? 'bg-green-500 text-white hover:bg-green-600'
                                    : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                                }`}
                              >
                                {device.status === 'on' ? '开' : '关'}
                              </button>

                              {/* 空调温度控制 */}
                              {device.type === 'air_conditioner' &&
                                device.status === 'on' && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const currentTemp =
                                          device.properties?.temperature || 24;
                                        if (currentTemp > 16) {
                                          handleTemperatureChange(
                                            device,
                                            currentTemp - 1
                                          );
                                        }
                                      }}
                                      className="w-4 h-4 bg-blue-500 hover:bg-blue-600 text-white rounded text-center leading-none text-xs flex items-center justify-center"
                                    >
                                      -
                                    </button>
                                    <span className="text-xs min-w-6 text-center">
                                      {device.properties?.temperature || 24}°
                                    </span>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const currentTemp =
                                          device.properties?.temperature || 24;
                                        if (currentTemp < 30) {
                                          handleTemperatureChange(
                                            device,
                                            currentTemp + 1
                                          );
                                        }
                                      }}
                                      className="w-4 h-4 bg-red-500 hover:bg-red-600 text-white rounded text-center leading-none text-xs flex items-center justify-center"
                                    >
                                      +
                                    </button>
                                  </div>
                                )}
                            </div>
                          </div>
                        )}

                        {/* 设备操作按钮 - 仅在选中或悬停时显示 */}
                        {(isSelected || isDragging) && (
                          <div className="absolute -top-8 -right-2 flex space-x-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openInputModal(
                                  '修改设备名称',
                                  '请输入设备名称',
                                  device.name,
                                  (newName) => {
                                    if (newName && newName !== device.name) {
                                      onUpdateDevice(device.id, {
                                        name: newName,
                                      });
                                    }
                                  }
                                );
                              }}
                              className="p-1 bg-white rounded shadow-sm border hover:bg-gray-50 text-xs"
                              title="重命名设备"
                            >
                              <Edit className="w-3 h-3 text-gray-600" />
                            </button>
                            <button
                              onClick={(e) => handleDeleteDevice(device.id, e)}
                              className="p-1 bg-white rounded shadow-sm border hover:bg-red-50 text-xs"
                              title="删除设备"
                            >
                              <Trash2 className="w-3 h-3 text-red-600" />
                            </button>
                          </div>
                        )}

                        {/* 设备名称标签 */}
                        <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          {device.name}
                        </div>
                      </div>
                    );
                  })}
              </div>
            ))}

            {/* 拖拽预览 */}
            {previewRoom && (
              <div
                className="absolute border-2 border-dashed border-blue-500 bg-blue-100 bg-opacity-30"
                style={{
                  left: previewRoom.x,
                  top: previewRoom.y,
                  width: previewRoom.width,
                  height: previewRoom.height,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* 底部状态栏 */}
      <div className="p-2 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>房间数量: {rooms.length}</span>
          <span>设备数量: {devices.length}</span>
          {selectedDevice && (
            <span className="text-blue-600">已选择: {selectedDevice.name}</span>
          )}
        </div>
      </div>

      {/* 输入模态框 */}
      {isModalOpen && modalConfig && (
        <InputModal
          isOpen={isModalOpen}
          title={modalConfig.title}
          placeholder={modalConfig.placeholder}
          defaultValue={modalConfig.defaultValue}
          onConfirm={(value) => {
            modalConfig.onConfirm(value);
            closeModal();
          }}
          onCancel={closeModal}
        />
      )}
    </div>
  );
};
