import React, { useState, useEffect } from 'react';
import {
  Save,
  FolderOpen,
  Trash2,
  Download,
  Upload,

  Edit3,
  Calendar,
  Home,
} from 'lucide-react';

interface Device {
  id: string;
  type: 'light' | 'air_conditioner' | 'fan' | 'tv' | 'sensor' | 'door' | 'window' | 'camera' | 'outlet';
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

interface LayoutConfig {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  devices: Device[];
  rooms: Room[];
  metadata: {
    deviceCount: number;
    roomCount: number;
    version: string;
  };
}

interface LayoutManagerProps {
  devices: Device[];
  rooms: Room[];
  onLoadLayout: (devices: Device[], rooms: Room[]) => void;
}

export const LayoutManager: React.FC<LayoutManagerProps> = ({
  devices,
  rooms,
  onLoadLayout,
}) => {
  const [savedLayouts, setSavedLayouts] = useState<LayoutConfig[]>([]);
  const [selectedLayout, setSelectedLayout] = useState<string | null>(null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [saveForm, setSaveForm] = useState({
    name: '',
    description: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'date'>('date');

  useEffect(() => {
    loadSavedLayouts();
  }, []);

  const loadSavedLayouts = () => {
    try {
      const saved = localStorage.getItem('stm32_home_layouts');
      if (saved) {
        const layouts = JSON.parse(saved) as LayoutConfig[];
        setSavedLayouts(layouts);
      }
    } catch (error) {
      console.error('Failed to load saved layouts:', error);
    }
  };

  const saveCurrentLayout = () => {
    if (!saveForm.name.trim()) {
      alert('请输入布局名称');
      return;
    }

    const newLayout: LayoutConfig = {
      id: Date.now().toString(),
      name: saveForm.name.trim(),
      description: saveForm.description.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      devices: [...devices],
      rooms: [...rooms],
      metadata: {
        deviceCount: devices.length,
        roomCount: rooms.length,
        version: '1.0.0',
      },
    };

    const updatedLayouts = [...savedLayouts, newLayout];
    setSavedLayouts(updatedLayouts);

    try {
      localStorage.setItem(
        'stm32_home_layouts',
        JSON.stringify(updatedLayouts)
      );
      setShowSaveDialog(false);
      setSaveForm({ name: '', description: '' });
      alert('布局保存成功！');
    } catch (error) {
      console.error('Failed to save layout:', error);
      alert('保存失败，请检查存储空间');
    }
  };

  const loadLayout = (layout: LayoutConfig) => {
    onLoadLayout(layout.devices, layout.rooms);
    setShowLoadDialog(false);
    setSelectedLayout(null);
    alert(`布局 "${layout.name}" 加载成功！`);
  };

  const deleteLayout = (layoutId: string) => {
    if (confirm('确定要删除这个布局吗？此操作不可撤销。')) {
      const updatedLayouts = savedLayouts.filter(
        (layout) => layout.id !== layoutId
      );
      setSavedLayouts(updatedLayouts);
      localStorage.setItem(
        'stm32_home_layouts',
        JSON.stringify(updatedLayouts)
      );
    }
  };

  const exportLayout = (layout: LayoutConfig) => {
    const dataStr = JSON.stringify(layout, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layout.name.replace(/[^a-zA-Z0-9]/g, '_')}_layout.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importLayout = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const layout = JSON.parse(content) as LayoutConfig;

        // 验证布局数据结构
        if (!layout.devices || !layout.rooms || !layout.name) {
          throw new Error('Invalid layout file format');
        }

        // 生成新的ID避免冲突
        layout.id = Date.now().toString();
        layout.updatedAt = new Date().toISOString();

        const updatedLayouts = [...savedLayouts, layout];
        setSavedLayouts(updatedLayouts);
        localStorage.setItem(
          'stm32_home_layouts',
          JSON.stringify(updatedLayouts)
        );

        alert(`布局 "${layout.name}" 导入成功！`);
      } catch (error) {
        console.error('Failed to import layout:', error);
        alert('导入失败，请检查文件格式');
      }
    };
    reader.readAsText(file);

    // 清空input值，允许重复导入同一文件
    event.target.value = '';
  };

  const filteredLayouts = savedLayouts
    .filter(
      (layout) =>
        layout.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        layout.description.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      } else {
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      }
    });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="h-full flex bg-white">
      {/* 左侧：操作面板 */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            布局管理器
          </h2>

          {/* 当前布局信息 */}
          <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
            <h3 className="font-medium text-gray-800 mb-2">当前布局</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <div className="flex items-center space-x-2">
                <Home className="w-4 h-4" />
                <span>房间: {rooms.length}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Edit3 className="w-4 h-4" />
                <span>设备: {devices.length}</span>
              </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="space-y-3">
            <button
              onClick={() => setShowSaveDialog(true)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Save className="w-5 h-5" />
              <span>保存当前布局</span>
            </button>

            <button
              onClick={() => setShowLoadDialog(true)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <FolderOpen className="w-5 h-5" />
              <span>加载已保存布局</span>
            </button>

            <div className="relative">
              <input
                type="file"
                accept=".json"
                onChange={importLayout}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                id="import-layout"
              />
              <label
                htmlFor="import-layout"
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
              >
                <Upload className="w-5 h-5" />
                <span>导入布局文件</span>
              </label>
            </div>
          </div>
        </div>

        {/* 快速统计 */}
        <div className="p-6">
          <h3 className="font-medium text-gray-800 mb-3">统计信息</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {savedLayouts.length}
              </div>
              <div className="text-sm text-blue-600">已保存布局</div>
            </div>
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-green-600">
                {savedLayouts.reduce(
                  (sum, layout) => sum + layout.metadata.deviceCount,
                  0
                )}
              </div>
              <div className="text-sm text-green-600">总设备数</div>
            </div>
          </div>
        </div>
      </div>

      {/* 右侧：布局预览 */}
      <div className="flex-1 flex flex-col">
        <div className="p-6 border-b border-gray-200 bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">布局预览</h3>

          {devices.length > 0 || rooms.length > 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="grid grid-cols-2 gap-6">
                {/* 房间列表 */}
                <div>
                  <h4 className="font-medium text-gray-700 mb-3">
                    房间 ({rooms.length})
                  </h4>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {rooms.map((room) => (
                      <div
                        key={room.id}
                        className="flex items-center space-x-3 p-2 bg-gray-50 rounded"
                      >
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: room.color }}
                        />
                        <span className="text-sm text-gray-700">
                          {room.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 设备列表 */}
                <div>
                  <h4 className="font-medium text-gray-700 mb-3">
                    设备 ({devices.length})
                  </h4>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {devices.map((device) => {
                      const room = rooms.find((r) => r.id === device.roomId);
                      return (
                        <div
                          key={device.id}
                          className="flex items-center space-x-3 p-2 bg-gray-50 rounded"
                        >
                          <div
                            className={`w-3 h-3 rounded-full ${
                              device.status === 'on'
                                ? 'bg-green-500'
                                : 'bg-gray-400'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-gray-700 truncate">
                              {device.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {room?.name || '未分配'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <Home className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-500 mb-2">当前没有房间和设备</p>
              <p className="text-sm text-gray-400">
                请先在家庭平面图中添加房间和设备
              </p>
            </div>
          )}
        </div>

        {/* 最近保存的布局 */}
        <div className="flex-1 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            最近保存的布局
          </h3>

          {savedLayouts.length > 0 ? (
            <div className="space-y-3">
              {savedLayouts.slice(0, 3).map((layout) => (
                <div
                  key={layout.id}
                  className="bg-white rounded-lg border border-gray-200 p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-800">
                        {layout.name}
                      </h4>
                      {layout.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {layout.description}
                        </p>
                      )}
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(layout.updatedAt)}</span>
                        </span>
                        <span>{layout.metadata.roomCount} 房间</span>
                        <span>{layout.metadata.deviceCount} 设备</span>
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => loadLayout(layout)}
                        className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                      >
                        加载
                      </button>
                      <button
                        onClick={() => exportLayout(layout)}
                        className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                      >
                        导出
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {savedLayouts.length > 3 && (
                <button
                  onClick={() => setShowLoadDialog(true)}
                  className="w-full py-2 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                >
                  查看全部 {savedLayouts.length} 个布局 →
                </button>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Save className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-500 mb-2">还没有保存的布局</p>
              <p className="text-sm text-gray-400">保存当前布局以便后续使用</p>
            </div>
          )}
        </div>
      </div>

      {/* 保存对话框 */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              保存布局
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  布局名称 *
                </label>
                <input
                  type="text"
                  value={saveForm.name}
                  onChange={(e) =>
                    setSaveForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="输入布局名称"
                  maxLength={50}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  描述信息
                </label>
                <textarea
                  value={saveForm.description}
                  onChange={(e) =>
                    setSaveForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="输入布局描述（可选）"
                  rows={3}
                  maxLength={200}
                />
              </div>

              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-sm text-gray-600">
                  <div>房间数量: {rooms.length}</div>
                  <div>设备数量: {devices.length}</div>
                </div>
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  setSaveForm({ name: '', description: '' });
                }}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                取消
              </button>
              <button
                onClick={saveCurrentLayout}
                disabled={!saveForm.name.trim()}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 加载对话框 */}
      {showLoadDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-4/5 max-w-4xl max-h-4/5 mx-4 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">加载布局</h3>
              <button
                onClick={() => setShowLoadDialog(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {/* 搜索和排序 */}
            <div className="flex space-x-4 mb-4">
              <div className="flex-1">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="搜索布局名称或描述..."
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'date')}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="date">按时间排序</option>
                <option value="name">按名称排序</option>
              </select>
            </div>

            {/* 布局列表 */}
            <div className="flex-1 overflow-y-auto">
              {filteredLayouts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredLayouts.map((layout) => (
                    <div
                      key={layout.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                        selectedLayout === layout.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedLayout(layout.id)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-gray-800">
                          {layout.name}
                        </h4>
                        <div className="flex space-x-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              exportLayout(layout);
                            }}
                            className="p-1 text-gray-500 hover:text-green-600 transition-colors"
                            title="导出"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteLayout(layout.id);
                            }}
                            className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {layout.description && (
                        <p className="text-sm text-gray-600 mb-3">
                          {layout.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          <span>{layout.metadata.roomCount} 房间</span>
                          <span>{layout.metadata.deviceCount} 设备</span>
                        </div>
                        <span>{formatDate(layout.updatedAt)}</span>
                      </div>

                      {selectedLayout === layout.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            loadLayout(layout);
                          }}
                          className="w-full mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          加载此布局
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FolderOpen className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-500">
                    {searchTerm ? '没有找到匹配的布局' : '还没有保存的布局'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
