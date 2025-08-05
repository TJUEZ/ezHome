import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings as SettingsIcon, 
  Volume2, 
  VolumeX, 
  Moon, 
  Sun, 
  Smartphone, 
  Monitor, 
  Tablet,
  Wifi,
  Database,
  Shield,
  Bell,
  Palette,
  Zap,
  Info,
  Save,
  RotateCcw
} from 'lucide-react';
import { usePreferencesStore } from '../stores/preferencesStore';

// 移动端触摸优化样式
const mobileStyles = {
  button: 'min-h-[44px] px-4 py-3 text-base font-medium rounded-lg transition-all duration-200 active:scale-95',
  input: 'min-h-[44px] px-4 py-3 text-base border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
  checkbox: 'w-6 h-6 rounded focus:ring-2 focus:ring-blue-500',
  select: 'min-h-[44px] px-4 py-3 text-base border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
  card: 'bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-4',
  sectionTitle: 'text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2'
};

interface SettingsSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
}

const Settings: React.FC = () => {
  const { 
    preferences, 
    updatePreferences, 
    resetToDefaults 
  } = usePreferencesStore();
  
  const [activeSection, setActiveSection] = useState('general');
  const [hasChanges, setHasChanges] = useState(false);
  const [tempPreferences, setTempPreferences] = useState(preferences);
  
  // 检测是否为移动端
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 设置分类
  const settingSections: SettingsSection[] = [
    {
      id: 'general',
      title: '常规设置',
      icon: <SettingsIcon className="w-5 h-5" />,
      description: '基本应用设置和偏好'
    },
    {
      id: 'display',
      title: '显示设置',
      icon: <Monitor className="w-5 h-5" />,
      description: '主题、布局和视觉效果'
    },
    {
      id: 'audio',
      title: '音频设置',
      icon: <Volume2 className="w-5 h-5" />,
      description: '声音反馈和音频配置'
    },
    {
      id: 'device',
      title: '设备适配',
      icon: <Smartphone className="w-5 h-5" />,
      description: '平台特定设置和优化'
    },
    {
      id: 'network',
      title: '网络设置',
      icon: <Wifi className="w-5 h-5" />,
      description: 'MQTT连接和网络配置'
    },
    {
      id: 'privacy',
      title: '隐私安全',
      icon: <Shield className="w-5 h-5" />,
      description: '数据保护和安全设置'
    }
  ];

  // 检测平台类型
  const detectPlatform = () => {
    const userAgent = navigator.userAgent;
    if (/Android/i.test(userAgent)) return 'android';
    if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
    if (/Windows/i.test(userAgent)) return 'windows';
    if (/Mac/i.test(userAgent)) return 'macos';
    return 'web';
  };

  const [currentPlatform] = useState(detectPlatform());

  useEffect(() => {
    setTempPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const hasChanged = JSON.stringify(tempPreferences) !== JSON.stringify(preferences);
    setHasChanges(hasChanged);
  }, [tempPreferences, preferences]);

  const handleSaveSettings = () => {
    updatePreferences(tempPreferences);
    setHasChanges(false);
  };

  const handleResetSettings = () => {
    if (confirm('确定要重置所有设置到默认值吗？')) {
      resetToDefaults();
      setTempPreferences(preferences);
      setHasChanges(false);
    }
  };

  const updateTempPreference = (key: string, value: any) => {
    setTempPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const renderGeneralSettings = () => (
    <div className={isMobile ? 'space-y-4' : 'space-y-6'}>
      {/* 语言设置 */}
      <div className={isMobile ? mobileStyles.card : 'bg-white rounded-lg p-4 shadow-sm'}>
        <h3 className={isMobile ? mobileStyles.sectionTitle : 'font-semibold text-gray-800 mb-3'}>语言设置</h3>
        <select
          value={tempPreferences.language}
          onChange={(e) => updateTempPreference('language', e.target.value)}
          className={isMobile ? `w-full ${mobileStyles.select}` : 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500'}
        >
          <option value="zh-CN">简体中文</option>
          <option value="en-US">English</option>
          <option value="ja-JP">日本語</option>
        </select>
      </div>

      {/* 通知设置 */}
      <div className={isMobile ? mobileStyles.card : 'bg-white rounded-lg p-4 shadow-sm'}>
        <h3 className={isMobile ? mobileStyles.sectionTitle : 'font-semibold text-gray-800 mb-3 flex items-center gap-2'}>
          <Bell className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
          通知设置
        </h3>
        <div className={isMobile ? 'space-y-4' : 'space-y-3'}>
          <label className={`flex items-center justify-between ${isMobile ? 'py-2' : ''}`}>
            <span className={isMobile ? 'text-base text-gray-700' : 'text-gray-700'}>启用通知</span>
            <input
              type="checkbox"
              checked={tempPreferences.notifications}
              onChange={(e) => updateTempPreference('notifications', e.target.checked)}
              className={isMobile ? mobileStyles.checkbox : 'w-4 h-4 text-blue-600 rounded focus:ring-blue-500'}
            />
          </label>
          <label className={`flex items-center justify-between ${isMobile ? 'py-2' : ''}`}>
            <span className={isMobile ? 'text-base text-gray-700' : 'text-gray-700'}>设备状态变化通知</span>
            <input
              type="checkbox"
              checked={tempPreferences.deviceStatusNotifications}
              onChange={(e) => updateTempPreference('deviceStatusNotifications', e.target.checked)}
              className={isMobile ? mobileStyles.checkbox : 'w-4 h-4 text-blue-600 rounded focus:ring-blue-500'}
            />
          </label>
        </div>
      </div>

      {/* 自动保存设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Database className="w-4 h-4" />
          数据设置
        </h3>
        <label className="flex items-center justify-between">
          <span className="text-gray-700">自动保存设备状态</span>
          <input
            type="checkbox"
            checked={tempPreferences.autoSave}
            onChange={(e) => updateTempPreference('autoSave', e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
          />
        </label>
      </div>
    </div>
  );

  const renderDisplaySettings = () => (
    <div className="space-y-6">
      {/* 主题设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Palette className="w-4 h-4" />
          主题设置
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {['light', 'dark', 'auto'].map((theme) => (
            <button
              key={theme}
              onClick={() => updateTempPreference('theme', theme)}
              className={`p-3 rounded-lg border-2 transition-colors ${
                tempPreferences.theme === theme
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                {theme === 'light' && <Sun className="w-5 h-5" />}
                {theme === 'dark' && <Moon className="w-5 h-5" />}
                {theme === 'auto' && <Monitor className="w-5 h-5" />}
                <span className="text-sm">
                  {theme === 'light' ? '浅色' : theme === 'dark' ? '深色' : '自动'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 移动端竖屏模式设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Smartphone className="w-4 h-4" />
          移动端竖屏模式
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">启用移动端竖屏模式</span>
            <input
              type="checkbox"
              checked={tempPreferences.mobilePortraitMode}
              onChange={(e) => updateTempPreference('mobilePortraitMode', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
            <p>启用后，应用将针对手机竖屏使用进行优化，包括：</p>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              <li>调整布局为单列显示</li>
              <li>增大触摸按钮尺寸</li>
              <li>优化导航栏和菜单</li>
              <li>适配手机屏幕比例</li>
            </ul>
          </div>
        </div>
      </div>

      {/* 移动端适配设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Tablet className="w-4 h-4" />
          移动端适配
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">启用移动端优化</span>
            <input
              type="checkbox"
              checked={tempPreferences.mobileOptimization}
              onChange={(e) => updateTempPreference('mobileOptimization', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <div>
            <label className="block text-sm text-gray-600 mb-1">屏幕方向</label>
            <select
              value={tempPreferences.screenOrientation}
              onChange={(e) => updateTempPreference('screenOrientation', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="auto">自动</option>
              <option value="portrait">竖屏</option>
              <option value="landscape">横屏</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">触摸灵敏度</label>
            <select
              value={tempPreferences.touchSensitivity}
              onChange={(e) => updateTempPreference('touchSensitivity', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </div>
        </div>
      </div>

      {/* 动画设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">动画效果</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">启用页面动画</span>
            <input
              type="checkbox"
              checked={tempPreferences.animations}
              onChange={(e) => updateTempPreference('animations', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">减少动画（性能优化）</span>
            <input
              type="checkbox"
              checked={tempPreferences.reducedMotion}
              onChange={(e) => updateTempPreference('reducedMotion', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
        </div>
      </div>

      {/* 布局设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">布局设置</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">卡片大小</label>
            <select
              value={tempPreferences.cardSize}
              onChange={(e) => updateTempPreference('cardSize', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="small">小</option>
              <option value="medium">中</option>
              <option value="large">大</option>
            </select>
          </div>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">紧凑布局</span>
            <input
              type="checkbox"
              checked={tempPreferences.compactLayout}
              onChange={(e) => updateTempPreference('compactLayout', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
        </div>
      </div>
    </div>
  );

  const renderAudioSettings = () => (
    <div className="space-y-6">
      {/* 语音反馈 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          {tempPreferences.voiceFeedback ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          语音反馈
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">启用语音反馈</span>
            <input
              type="checkbox"
              checked={tempPreferences.voiceFeedback}
              onChange={(e) => updateTempPreference('voiceFeedback', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          {tempPreferences.voiceFeedback && (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-1">语音速度</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={tempPreferences.speechRate}
                  onChange={(e) => updateTempPreference('speechRate', parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>慢</span>
                  <span>{tempPreferences.speechRate}x</span>
                  <span>快</span>
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">音量</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={tempPreferences.volume}
                  onChange={(e) => updateTempPreference('volume', parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>静音</span>
                  <span>{Math.round(tempPreferences.volume * 100)}%</span>
                  <span>最大</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 系统音效 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">系统音效</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">按钮点击音效</span>
            <input
              type="checkbox"
              checked={tempPreferences.soundEffects}
              onChange={(e) => updateTempPreference('soundEffects', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">设备状态变化音效</span>
            <input
              type="checkbox"
              checked={tempPreferences.deviceSounds}
              onChange={(e) => updateTempPreference('deviceSounds', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
        </div>
      </div>
    </div>
  );

  const renderDeviceSettings = () => (
    <div className="space-y-6">
      {/* 平台信息 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Info className="w-4 h-4" />
          平台信息
        </h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">当前平台:</span>
            <span className="font-medium">{currentPlatform}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">用户代理:</span>
            <span className="font-mono text-xs truncate max-w-48">{navigator.userAgent}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">屏幕分辨率:</span>
            <span className="font-medium">{screen.width} x {screen.height}</span>
          </div>
        </div>
      </div>

      {/* 性能优化 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4" />
          性能优化
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">低功耗模式</span>
            <input
              type="checkbox"
              checked={tempPreferences.lowPowerMode}
              onChange={(e) => updateTempPreference('lowPowerMode', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">后台数据同步</span>
            <input
              type="checkbox"
              checked={tempPreferences.backgroundSync}
              onChange={(e) => updateTempPreference('backgroundSync', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <div>
            <label className="block text-sm text-gray-600 mb-1">数据更新频率 (秒)</label>
            <input
              type="number"
              min="1"
              max="60"
              value={tempPreferences.updateInterval}
              onChange={(e) => updateTempPreference('updateInterval', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* 手势设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">手势和动作</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">手势识别灵敏度</label>
            <input
              type="range"
              min="0.3"
              max="0.9"
              step="0.1"
              value={tempPreferences.gestureSensitivity}
              onChange={(e) => updateTempPreference('gestureSensitivity', parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>低</span>
              <span>{tempPreferences.gestureSensitivity}</span>
              <span>高</span>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">动作识别灵敏度</label>
            <input
              type="range"
              min="0.3"
              max="0.9"
              step="0.1"
              value={tempPreferences.motionSensitivity}
              onChange={(e) => updateTempPreference('motionSensitivity', parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>低</span>
              <span>{tempPreferences.motionSensitivity}</span>
              <span>高</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNetworkSettings = () => (
    <div className="space-y-6">
      {/* MQTT设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Wifi className="w-4 h-4" />
          MQTT连接
        </h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">服务器地址</label>
            <input
              type="text"
              value={tempPreferences.mqttHost}
              onChange={(e) => updateTempPreference('mqttHost', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="localhost"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">端口</label>
            <input
              type="number"
              value={tempPreferences.mqttPort}
              onChange={(e) => updateTempPreference('mqttPort', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="1883"
            />
          </div>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">自动重连</span>
            <input
              type="checkbox"
              checked={tempPreferences.autoReconnect}
              onChange={(e) => updateTempPreference('autoReconnect', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
        </div>
      </div>

      {/* 连接超时设置 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">连接设置</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">连接超时 (秒)</label>
            <input
              type="number"
              min="5"
              max="60"
              value={tempPreferences.connectionTimeout}
              onChange={(e) => updateTempPreference('connectionTimeout', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">心跳间隔 (秒)</label>
            <input
              type="number"
              min="10"
              max="300"
              value={tempPreferences.keepAliveInterval}
              onChange={(e) => updateTempPreference('keepAliveInterval', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderPrivacySettings = () => (
    <div className="space-y-6">
      {/* 数据收集 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4" />
          数据隐私
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">允许使用统计</span>
            <input
              type="checkbox"
              checked={tempPreferences.analytics}
              onChange={(e) => updateTempPreference('analytics', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">错误报告</span>
            <input
              type="checkbox"
              checked={tempPreferences.crashReporting}
              onChange={(e) => updateTempPreference('crashReporting', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-700">本地数据加密</span>
            <input
              type="checkbox"
              checked={tempPreferences.dataEncryption}
              onChange={(e) => updateTempPreference('dataEncryption', e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
          </label>
        </div>
      </div>

      {/* 权限管理 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">权限管理</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-700">摄像头权限</span>
            <span className="text-sm text-green-600">已授权</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-700">麦克风权限</span>
            <span className="text-sm text-green-600">已授权</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-700">设备运动权限</span>
            <span className="text-sm text-yellow-600">待授权</span>
          </div>
        </div>
      </div>

      {/* 数据清理 */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-3">数据管理</h3>
        <div className="space-y-3">
          <button className="w-full px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors">
            清除缓存数据
          </button>
          <button className="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors">
            清除所有数据
          </button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'general': return renderGeneralSettings();
      case 'display': return renderDisplaySettings();
      case 'audio': return renderAudioSettings();
      case 'device': return renderDeviceSettings();
      case 'network': return renderNetworkSettings();
      case 'privacy': return renderPrivacySettings();
      default: return renderGeneralSettings();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-800 mb-2">系统设置</h1>
          <p className="text-gray-600">个性化您的智能控制体验</p>
        </motion.div>

        <div className={isMobile ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-4 gap-6'}>
          {/* 设置分类导航 */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={isMobile ? '' : 'lg:col-span-1'}
          >
            <div className={isMobile ? 'bg-white rounded-xl shadow-lg p-3' : 'bg-white rounded-xl shadow-lg p-4'}>
              {!isMobile && <h2 className="font-semibold text-gray-800 mb-4">设置分类</h2>}
              <nav className={isMobile ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                {settingSections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`${isMobile ? mobileStyles.button : 'w-full text-left p-3 rounded-lg'} transition-colors ${
                      activeSection === section.id
                        ? 'bg-blue-500 text-white'
                        : 'hover:bg-gray-100 text-gray-700'
                    } ${isMobile ? 'flex flex-col items-center justify-center text-center' : ''}`}
                  >
                    <div className={isMobile ? 'flex flex-col items-center gap-1' : 'flex items-center gap-3'}>
                      {React.cloneElement(section.icon as React.ReactElement, {
                        className: isMobile ? 'w-5 h-5' : 'w-5 h-5'
                      })}
                      <div className={isMobile ? 'text-center' : ''}>
                        <div className={isMobile ? 'text-xs font-medium' : 'font-medium'}>{section.title}</div>
                        {!isMobile && (
                          <div className={`text-xs ${
                            activeSection === section.id ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {section.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </nav>
            </div>
          </motion.div>

          {/* 设置内容 */}
          <motion.div
            initial={{ opacity: 0, x: isMobile ? 0 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            className={isMobile ? '' : 'lg:col-span-3'}
          >
            <div className={isMobile ? 'space-y-4' : 'space-y-6'}>
              {renderContent()}
            </div>
          </motion.div>
        </div>

        {/* 保存/重置按钮 */}
        {hasChanges && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={isMobile ? 'mt-6 space-y-3 px-4 pb-6' : 'fixed bottom-6 right-6 flex gap-3'}
          >
            {isMobile ? (
              <>
                <button
                  onClick={handleResetSettings}
                  className={`${mobileStyles.button} bg-gray-500 hover:bg-gray-600 text-white w-full flex items-center justify-center gap-2 shadow-lg`}
                >
                  <RotateCcw className="w-5 h-5" />
                  重置
                </button>
                <button
                  onClick={handleSaveSettings}
                  className={`${mobileStyles.button} bg-blue-500 hover:bg-blue-600 text-white w-full flex items-center justify-center gap-2 shadow-lg`}
                >
                  <Save className="w-5 h-5" />
                  保存设置
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleResetSettings}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors shadow-lg"
                >
                  <RotateCcw className="w-4 h-4" />
                  重置
                </button>
                <button
                  onClick={handleSaveSettings}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors shadow-lg"
                >
                  <Save className="w-4 h-4" />
                  保存设置
                </button>
              </>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Settings;