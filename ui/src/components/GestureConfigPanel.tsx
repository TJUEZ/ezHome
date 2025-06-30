import React, { useState, useEffect, useRef } from 'react';
import './GestureConfigPanel.css';
import { GestureBindingManager, GestureBinding, GestureLearningSession } from '../services/GestureBindingManager';
import { SmartCommandManager } from '../services/SmartCommandManager';

interface GestureConfigPanelProps {
  isOpen: boolean;
  onClose: () => void;
  gestureBindingManager: GestureBindingManager;
  commandManager: SmartCommandManager;
  onStartLearning: (gestureName: string, command: string) => void;
  onStopLearning: () => void;
}

const GestureConfigPanel: React.FC<GestureConfigPanelProps> = ({
  isOpen,
  onClose,
  gestureBindingManager,
  commandManager,
  onStartLearning,
  onStopLearning
}) => {
  const [activeTab, setActiveTab] = useState<'bindings' | 'learn' | 'stats'>('bindings');
  const [bindings, setBindings] = useState<GestureBinding[]>([]);
  const [learningSession, setLearningSession] = useState<GestureLearningSession | null>(null);
  const [newGestureName, setNewGestureName] = useState('');
  const [newCommand, setNewCommand] = useState('');
  const [selectedPredefinedGesture, setSelectedPredefinedGesture] = useState('');
  const [commandSuggestions, setCommandSuggestions] = useState<string[]>([]);
  const [isLearningMode, setIsLearningMode] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  
  // 预定义手势类型
  const predefinedGestures = [
    { type: 'open_palm', name: '张开手掌', description: '五指张开的手掌' },
    { type: 'fist', name: '握拳', description: '紧握的拳头' },
    { type: 'thumbs_up', name: '竖拇指', description: '竖起大拇指' },
    { type: 'peace', name: 'V字手势', description: '食指和中指呈V字' },
    { type: 'snap', name: '打响指', description: '拇指和中指打响指' },
    { type: 'wave', name: '挥手', description: '左右挥手动作' },
    { type: 'point', name: '指向', description: '食指指向前方' },
    { type: 'ok', name: 'OK手势', description: '拇指和食指形成圆圈' }
  ];

  // 常用指令模板
  const commandTemplates = [
    '关闭所有设备',
    '打开客厅灯',
    '关闭客厅灯',
    '打开空调',
    '关闭空调',
    '设置温度25度',
    '关闭卧室所有设备',
    '打开卧室所有设备',
    '切换客厅灯状态',
    '切换空调状态'
  ];

  useEffect(() => {
    if (isOpen) {
      refreshData();
    }
  }, [isOpen]);

  useEffect(() => {
    // 监听学习会话状态变化
    const checkLearningSession = () => {
      const session = gestureBindingManager.getCurrentLearningSession();
      setLearningSession(session);
      setIsLearningMode(!!session);
    };

    const interval = setInterval(checkLearningSession, 1000);
    return () => clearInterval(interval);
  }, [gestureBindingManager]);

  useEffect(() => {
    // 根据输入的指令获取建议
    if (newCommand.length > 2) {
      const suggestions = commandManager.getCommandSuggestions(newCommand);
      setCommandSuggestions(suggestions);
    } else {
      setCommandSuggestions([]);
    }
  }, [newCommand, commandManager]);

  const refreshData = () => {
    setBindings(gestureBindingManager.getAllBindings());
    setStats(gestureBindingManager.getBindingStats());
  };

  const handleCreatePredefinedBinding = () => {
    if (!selectedPredefinedGesture || !newCommand.trim()) {
      alert('请选择手势类型并输入指令');
      return;
    }

    const gestureInfo = predefinedGestures.find(g => g.type === selectedPredefinedGesture);
    if (!gestureInfo) return;

    gestureBindingManager.bindPredefinedGesture(
      selectedPredefinedGesture,
      gestureInfo.name,
      newCommand.trim()
    );

    setSelectedPredefinedGesture('');
    setNewCommand('');
    refreshData();
    alert(`成功绑定手势: ${gestureInfo.name}`);
  };

  const handleStartCustomLearning = () => {
    if (!newGestureName.trim() || !newCommand.trim()) {
      alert('请输入手势名称和指令');
      return;
    }

    onStartLearning(newGestureName.trim(), newCommand.trim());
    setActiveTab('learn');
    setNewGestureName('');
    setNewCommand('');
  };

  const handleStopLearning = () => {
    gestureBindingManager.cancelLearningSession();
    onStopLearning();
    setIsLearningMode(false);
    setLearningSession(null);
  };

  const handleDeleteBinding = (bindingId: string) => {
    gestureBindingManager.deleteBinding(bindingId);
    refreshData();
    setShowDeleteConfirm(null);
  };

  const handleToggleBinding = (bindingId: string) => {
    gestureBindingManager.toggleBinding(bindingId);
    refreshData();
  };

  const handleUpdateCommand = (bindingId: string, newCmd: string) => {
    if (newCmd.trim()) {
      gestureBindingManager.updateBindingCommand(bindingId, newCmd.trim());
      refreshData();
    }
  };

  const handleExportBindings = () => {
    const data = gestureBindingManager.exportBindings();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gesture_bindings_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBindings = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const success = gestureBindingManager.importBindings(content);
        if (success) {
          refreshData();
          alert('导入成功！');
        } else {
          alert('导入失败，请检查文件格式');
        }
      } catch (error) {
        alert('导入失败，文件格式错误');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // 清空input
  };

  const formatDate = (date: Date) => {
    return date.toLocaleString('zh-CN');
  };

  if (!isOpen) return null;

  return (
    <div className="gesture-config-overlay">
      <div className="gesture-config-panel">
        {/* 头部 */}
        <div className="config-header">
          <h2>手势配置</h2>
          <button className="close-btn" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* 标签页导航 */}
        <div className="config-tabs">
          <button 
            className={`tab-btn ${activeTab === 'bindings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bindings')}
          >
            手势绑定
          </button>
          <button 
            className={`tab-btn ${activeTab === 'learn' ? 'active' : ''}`}
            onClick={() => setActiveTab('learn')}
          >
            学习手势
          </button>
          <button 
            className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            统计信息
          </button>
        </div>

        {/* 内容区域 */}
        <div className="config-content">
          {/* 手势绑定标签页 */}
          {activeTab === 'bindings' && (
            <div className="bindings-tab">
              <div className="section">
                <h3>预定义手势绑定</h3>
                <div className="predefined-gesture-form">
                  <div className="form-row">
                    <select 
                      value={selectedPredefinedGesture}
                      onChange={(e) => setSelectedPredefinedGesture(e.target.value)}
                      className="gesture-select"
                    >
                      <option value="">选择手势类型</option>
                      {predefinedGestures.map(gesture => (
                        <option key={gesture.type} value={gesture.type}>
                          {gesture.name} - {gesture.description}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <input
                      type="text"
                      value={newCommand}
                      onChange={(e) => setNewCommand(e.target.value)}
                      placeholder="输入要执行的指令"
                      className="command-input"
                      list="command-suggestions"
                    />
                    <datalist id="command-suggestions">
                      {commandTemplates.map((cmd, index) => (
                        <option key={index} value={cmd} />
                      ))}
                      {commandSuggestions.map((cmd, index) => (
                        <option key={`suggestion-${index}`} value={cmd} />
                      ))}
                    </datalist>
                  </div>
                  <button 
                    onClick={handleCreatePredefinedBinding}
                    className="create-binding-btn"
                    disabled={!selectedPredefinedGesture || !newCommand.trim()}
                  >
                    创建绑定
                  </button>
                </div>
              </div>

              <div className="section">
                <h3>自定义手势学习</h3>
                <div className="custom-gesture-form">
                  <div className="form-row">
                    <input
                      type="text"
                      value={newGestureName}
                      onChange={(e) => setNewGestureName(e.target.value)}
                      placeholder="输入手势名称"
                      className="gesture-name-input"
                      disabled={isLearningMode}
                    />
                  </div>
                  <div className="form-row">
                    <input
                      type="text"
                      value={newCommand}
                      onChange={(e) => setNewCommand(e.target.value)}
                      placeholder="输入要执行的指令"
                      className="command-input"
                      list="command-suggestions"
                      disabled={isLearningMode}
                    />
                  </div>
                  <button 
                    onClick={handleStartCustomLearning}
                    className="start-learning-btn"
                    disabled={!newGestureName.trim() || !newCommand.trim() || isLearningMode}
                  >
                    开始学习
                  </button>
                </div>
              </div>

              <div className="section">
                <div className="section-header">
                  <h3>已绑定手势 ({bindings.length})</h3>
                  <div className="section-actions">
                    <button onClick={handleExportBindings} className="export-btn">
                      导出
                    </button>
                    <label className="import-btn">
                      导入
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportBindings}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                </div>
                
                <div className="bindings-list">
                  {bindings.length === 0 ? (
                    <div className="empty-state">
                      <p>还没有绑定任何手势</p>
                      <p>请先创建手势绑定或学习自定义手势</p>
                    </div>
                  ) : (
                    bindings.map(binding => (
                      <div key={binding.id} className={`binding-item ${!binding.isActive ? 'disabled' : ''}`}>
                        <div className="binding-info">
                          <div className="binding-header">
                            <span className="gesture-name">{binding.gestureName}</span>
                            <span className={`gesture-type ${binding.gestureType}`}>
                              {binding.gestureType === 'custom' ? '自定义' : '预定义'}
                            </span>
                          </div>
                          <div className="binding-command">
                            <input
                              type="text"
                              value={binding.command}
                              onChange={(e) => handleUpdateCommand(binding.id, e.target.value)}
                              className="command-edit"
                            />
                          </div>
                          <div className="binding-meta">
                            <span>使用次数: {binding.useCount}</span>
                            <span>创建时间: {formatDate(binding.createdAt)}</span>
                            {binding.lastUsed && (
                              <span>最后使用: {formatDate(binding.lastUsed)}</span>
                            )}
                          </div>
                        </div>
                        <div className="binding-actions">
                          <button
                            onClick={() => handleToggleBinding(binding.id)}
                            className={`toggle-btn ${binding.isActive ? 'active' : 'inactive'}`}
                            title={binding.isActive ? '禁用' : '启用'}
                          >
                            {binding.isActive ? '启用' : '禁用'}
                          </button>
                          <button
                            onClick={() => setShowDeleteConfirm(binding.id)}
                            className="delete-btn"
                            title="删除"
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 学习手势标签页 */}
          {activeTab === 'learn' && (
            <div className="learn-tab">
              {learningSession ? (
                <div className="learning-session">
                  <div className="session-info">
                    <h3>正在学习手势: {learningSession.gestureName}</h3>
                    <p>指令: {learningSession.command}</p>
                    <p>已收集样本: {learningSession.samples.length}/3</p>
                  </div>
                  
                  <div className="learning-instructions">
                    <h4>学习步骤:</h4>
                    <ol>
                      <li>确保摄像头能清楚看到您的手部</li>
                      <li>重复做您想要绑定的手势动作</li>
                      <li>每次做手势时，系统会自动记录</li>
                      <li>收集3个样本后，学习将自动完成</li>
                    </ol>
                  </div>

                  <div className="learning-progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${(learningSession.samples.length / 3) * 100}%` }}
                      ></div>
                    </div>
                    <p>{learningSession.samples.length}/3 样本已收集</p>
                  </div>

                  <button onClick={handleStopLearning} className="stop-learning-btn">
                    停止学习
                  </button>
                </div>
              ) : (
                <div className="no-learning-session">
                  <h3>当前没有学习会话</h3>
                  <p>请在"手势绑定"标签页中开始学习新的自定义手势</p>
                  <button onClick={() => setActiveTab('bindings')} className="goto-bindings-btn">
                    前往手势绑定
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 统计信息标签页 */}
          {activeTab === 'stats' && (
            <div className="stats-tab">
              {stats && (
                <div className="stats-content">
                  <div className="stats-overview">
                    <div className="stat-card">
                      <h4>总绑定数</h4>
                      <span className="stat-value">{stats.totalBindings}</span>
                    </div>
                    <div className="stat-card">
                      <h4>活跃绑定</h4>
                      <span className="stat-value">{stats.activeBindings}</span>
                    </div>
                    <div className="stat-card">
                      <h4>自定义手势</h4>
                      <span className="stat-value">{stats.customGestures}</span>
                    </div>
                    <div className="stat-card">
                      <h4>预定义手势</h4>
                      <span className="stat-value">{stats.predefinedGestures}</span>
                    </div>
                  </div>

                  <div className="most-used-gestures">
                    <h4>最常用手势</h4>
                    {stats.mostUsedGestures.length > 0 ? (
                      <div className="gesture-usage-list">
                        {stats.mostUsedGestures.map((gesture: any, index: number) => (
                          <div key={index} className="usage-item">
                            <span className="gesture-name">{gesture.name}</span>
                            <span className="usage-count">{gesture.useCount} 次</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p>还没有使用过任何手势</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 删除确认对话框 */}
      {showDeleteConfirm && (
        <div className="delete-confirm-overlay">
          <div className="delete-confirm-dialog">
            <h3>确认删除</h3>
            <p>确定要删除这个手势绑定吗？此操作无法撤销。</p>
            <div className="dialog-actions">
              <button 
                onClick={() => setShowDeleteConfirm(null)}
                className="cancel-btn"
              >
                取消
              </button>
              <button 
                onClick={() => handleDeleteBinding(showDeleteConfirm)}
                className="confirm-delete-btn"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestureConfigPanel;