/**
 * 指令配置管理面板
 * 允许用户查看和管理智能指令系统的配置
 */

import React, { useState, useEffect } from 'react';
import { configManager } from '../services/ConfigManager';
import { CommandConfig } from '../services/CommandConfig';
import { SmartCommandManager } from '../services/SmartCommandManager';
import './CommandConfigPanel.css';

interface CommandConfigPanelProps {
  isOpen: boolean;
  onClose: () => void;
  commandManager?: SmartCommandManager;
}

const CommandConfigPanel: React.FC<CommandConfigPanelProps> = ({ isOpen, onClose, commandManager }) => {
  const [config, setConfig] = useState<CommandConfig | null>(null);
  const [activeTab, setActiveTab] = useState<'synonyms' | 'templates' | 'stats' | 'testing'>('synonyms');
  const [editingItem, setEditingItem] = useState<{ type: string; key: string } | null>(null);
  const [newSynonym, setNewSynonym] = useState('');
  const [testCommand, setTestCommand] = useState('');
  const [testResults, setTestResults] = useState<any>(null);
  const [synonymTestResults, setSynonymTestResults] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
  }, [isOpen]);

  const loadConfig = () => {
    const currentConfig = configManager.getConfig();
    setConfig(currentConfig);
  };

  const handleAddSynonym = (type: 'device' | 'room', key: string) => {
    if (!newSynonym.trim() || !config) return;

    const synonyms = type === 'device' 
      ? config.deviceSynonyms[key] || []
      : config.roomSynonyms[key] || [];

    if (!synonyms.includes(newSynonym.trim())) {
      if (type === 'device') {
        configManager.addDeviceSynonym(key, [newSynonym.trim()]);
      } else {
        configManager.addRoomSynonym(key, [newSynonym.trim()]);
      }
      loadConfig();
    }
    
    setNewSynonym('');
    setEditingItem(null);
  };

  const handleTestCommand = () => {
    if (!commandManager || !testCommand.trim()) return;
    
    const debugResults = commandManager.debugCommand(testCommand);
    setTestResults(debugResults);
  };

  const handleRunSynonymTests = () => {
    if (!commandManager) return;
    
    const results = commandManager.testSynonymRecognition();
    setSynonymTestResults(results);
  };

  const handleGenerateGlobalSynonyms = () => {
    if (!commandManager) return;
    
    const synonyms = commandManager.generateGlobalSynonyms();
    console.log('Generated Global Synonyms:', synonyms);
    alert(`生成了 ${synonyms.length} 个全局指令同义词，请查看控制台`);
  };

  const handleRemoveSynonym = (type: 'device' | 'room', key: string, synonym: string) => {
    if (!config) return;

    const currentSynonyms = type === 'device' 
      ? config.deviceSynonyms[key] || []
      : config.roomSynonyms[key] || [];

    const updatedSynonyms = currentSynonyms.filter(s => s !== synonym);
    
    const updates = type === 'device' 
      ? { deviceSynonyms: { ...config.deviceSynonyms, [key]: updatedSynonyms } }
      : { roomSynonyms: { ...config.roomSynonyms, [key]: updatedSynonyms } };

    configManager.updateConfig(updates);
    loadConfig();
  };

  const handleExportConfig = () => {
    const configJson = configManager.exportConfig();
    const blob = new Blob([configJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smart-home-config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportConfig = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (configManager.importConfig(content)) {
        loadConfig();
        alert('配置导入成功！');
      } else {
        alert('配置导入失败，请检查文件格式。');
      }
    };
    reader.readAsText(file);
  };

  const handleResetConfig = () => {
    if (confirm('确定要重置为默认配置吗？这将清除所有自定义设置。')) {
      configManager.resetToDefault();
      loadConfig();
    }
  };

  if (!isOpen || !config) {
    return null;
  }

  return (
    <div className="command-config-overlay">
      <div className="command-config-panel">
        <div className="config-header">
          <h2>智能指令配置</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="config-tabs">
          <button 
            className={`tab ${activeTab === 'synonyms' ? 'active' : ''}`}
            onClick={() => setActiveTab('synonyms')}
          >
            同义词管理
          </button>
          <button 
            className={`tab ${activeTab === 'templates' ? 'active' : ''}`}
            onClick={() => setActiveTab('templates')}
          >
            指令模板
          </button>
          <button 
            className={`tab ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            统计信息
          </button>
          <button 
            className={`tab ${activeTab === 'testing' ? 'active' : ''}`}
            onClick={() => setActiveTab('testing')}
          >
            同义词测试
          </button>
        </div>

        <div className="config-content">
          {activeTab === 'synonyms' && (
            <div className="synonyms-section">
              <div className="synonym-category">
                <h3>设备类型同义词</h3>
                {Object.entries(config.deviceSynonyms).map(([deviceType, synonyms]) => (
                  <div key={deviceType} className="synonym-group">
                    <h4>{deviceType}</h4>
                    <div className="synonym-list">
                      {synonyms.map((synonym, index) => (
                        <span key={index} className="synonym-tag">
                          {synonym}
                          <button 
                            className="remove-synonym"
                            onClick={() => handleRemoveSynonym('device', deviceType, synonym)}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {editingItem?.type === 'device' && editingItem?.key === deviceType ? (
                        <div className="add-synonym">
                          <input
                            type="text"
                            value={newSynonym}
                            onChange={(e) => setNewSynonym(e.target.value)}
                            placeholder="添加同义词"
                            onKeyPress={(e) => e.key === 'Enter' && handleAddSynonym('device', deviceType)}
                          />
                          <button onClick={() => handleAddSynonym('device', deviceType)}>添加</button>
                          <button onClick={() => setEditingItem(null)}>取消</button>
                        </div>
                      ) : (
                        <button 
                          className="add-btn"
                          onClick={() => setEditingItem({ type: 'device', key: deviceType })}
                        >
                          + 添加同义词
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="synonym-category">
                <h3>房间同义词</h3>
                {Object.entries(config.roomSynonyms).map(([roomName, synonyms]) => (
                  <div key={roomName} className="synonym-group">
                    <h4>{roomName}</h4>
                    <div className="synonym-list">
                      {synonyms.map((synonym, index) => (
                        <span key={index} className="synonym-tag">
                          {synonym}
                          <button 
                            className="remove-synonym"
                            onClick={() => handleRemoveSynonym('room', roomName, synonym)}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {editingItem?.type === 'room' && editingItem?.key === roomName ? (
                        <div className="add-synonym">
                          <input
                            type="text"
                            value={newSynonym}
                            onChange={(e) => setNewSynonym(e.target.value)}
                            placeholder="添加同义词"
                            onKeyPress={(e) => e.key === 'Enter' && handleAddSynonym('room', roomName)}
                          />
                          <button onClick={() => handleAddSynonym('room', roomName)}>添加</button>
                          <button onClick={() => setEditingItem(null)}>取消</button>
                        </div>
                      ) : (
                        <button 
                          className="add-btn"
                          onClick={() => setEditingItem({ type: 'room', key: roomName })}
                        >
                          + 添加同义词
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="templates-section">
              <h3>指令模板</h3>
              <div className="template-list">
                {config.commandTemplates.map((template, index) => (
                  <div key={template.id} className="template-item">
                    <div className="template-header">
                      <span className="template-id">{template.id}</span>
                      <span className={`template-type ${template.type}`}>{template.type}</span>
                      <span className={`template-action ${template.action}`}>{template.action}</span>
                    </div>
                    <div className="template-pattern">
                      <code>{template.pattern}</code>
                    </div>
                    <div className="template-variables">
                      {Object.entries(template.variables).map(([varName, values]) => (
                        <div key={varName} className="variable-group">
                          <strong>{varName}:</strong> {values.join(', ')}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="stats-section">
              <h3>配置统计</h3>
              <div className="stats-grid">
                <div className="stat-item">
                  <span className="stat-label">设备类型数量</span>
                  <span className="stat-value">{Object.keys(config.deviceSynonyms).length}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">房间数量</span>
                  <span className="stat-value">{Object.keys(config.roomSynonyms).length}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">指令模板数量</span>
                  <span className="stat-value">{config.commandTemplates.length}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">总同义词数量</span>
                  <span className="stat-value">
                    {Object.values(config.deviceSynonyms).flat().length + 
                     Object.values(config.roomSynonyms).flat().length}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'testing' && (
            <div className="testing-section">
              <div className="test-category">
                <h3>指令测试</h3>
                <div className="test-input-group">
                  <input
                    type="text"
                    value={testCommand}
                    onChange={(e) => setTestCommand(e.target.value)}
                    placeholder="输入要测试的指令，例如：关闭全家的所有设备"
                    className="test-input"
                  />
                  <button 
                    className="test-btn"
                    onClick={handleTestCommand}
                    disabled={!commandManager}
                  >
                    测试指令
                  </button>
                </div>
                
                {testResults && (
                  <div className="test-results">
                    <h4>测试结果</h4>
                    <div className="result-item">
                      <strong>原始指令:</strong> {testResults.originalCommand}
                    </div>
                    <div className="result-item">
                      <strong>标准化指令:</strong> {testResults.normalizedCommand}
                    </div>
                    <div className="result-item">
                      <strong>扩展同义词数量:</strong> {testResults.expandedSynonyms.length}
                    </div>
                    <div className="result-item">
                      <strong>匹配结果数量:</strong> {testResults.parseResults.length}
                    </div>
                    {testResults.bestMatch && (
                      <div className="result-item">
                        <strong>最佳匹配:</strong>
                        <div className="match-details">
                          <div>类型: {testResults.bestMatch.type}</div>
                          <div>动作: {testResults.bestMatch.action}</div>
                          <div>置信度: {(testResults.bestMatch.confidence * 100).toFixed(1)}%</div>
                          <div>模板: {testResults.bestMatch.matchedTemplate}</div>
                        </div>
                      </div>
                    )}
                    {!testResults.bestMatch && (
                      <div className="result-item error">
                        <strong>无法识别该指令</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="test-category">
                <h3>同义词识别测试</h3>
                <div className="test-actions">
                  <button 
                    className="test-btn"
                    onClick={handleRunSynonymTests}
                    disabled={!commandManager}
                  >
                    运行同义词测试
                  </button>
                  <button 
                    className="test-btn"
                    onClick={handleGenerateGlobalSynonyms}
                    disabled={!commandManager}
                  >
                    生成全局同义词
                  </button>
                </div>
                
                {synonymTestResults && (
                  <div className="test-results">
                    <h4>同义词测试结果</h4>
                    <div className="test-summary">
                      <div className="summary-item">
                        <span className="summary-label">总测试数:</span>
                        <span className="summary-value">{synonymTestResults.total}</span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">通过数:</span>
                        <span className="summary-value success">{synonymTestResults.passed}</span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">失败数:</span>
                        <span className="summary-value error">{synonymTestResults.failed}</span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">成功率:</span>
                        <span className="summary-value">
                          {((synonymTestResults.passed / synonymTestResults.total) * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    
                    <div className="test-details">
                      <h5>详细结果 (显示前10个)</h5>
                      {synonymTestResults.details.slice(0, 10).map((detail: any, index: number) => (
                        <div key={index} className={`detail-item ${detail.passed ? 'success' : 'error'}`}>
                          <div className="detail-input">{detail.input}</div>
                          <div className="detail-result">
                            <span className={detail.passed ? 'success' : 'error'}>
                              {detail.passed ? '✓' : '✗'}
                            </span>
                            {detail.actual && (
                              <span className="detail-info">
                                {detail.actual.type}/{detail.actual.action} 
                                ({(detail.confidence * 100).toFixed(1)}%)
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="config-actions">
          <button className="action-btn export" onClick={handleExportConfig}>
            导出配置
          </button>
          <label className="action-btn import">
            导入配置
            <input 
              type="file" 
              accept=".json" 
              onChange={handleImportConfig}
              style={{ display: 'none' }}
            />
          </label>
          <button className="action-btn reset" onClick={handleResetConfig}>
            重置配置
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommandConfigPanel;