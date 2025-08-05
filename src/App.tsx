import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Home, Settings, Mic, Hand, Smartphone, Wifi, WifiOff, Database } from 'lucide-react';
import { DeviceControlPanel } from './components/device/DeviceControlPanel';
import VoiceControl from './pages/VoiceControl';
import GestureControl from './pages/GestureControl';
import MotionControl from './pages/MotionControl';
import DeviceManagement from './pages/DeviceManagement';
import SettingsPage from './pages/Settings';
import { useAppStore } from './stores/appStore';
import { usePreferencesStore } from './stores/preferencesStore';
import './App.css';
import './styles/mobile.css';

type TabType = 'home' | 'voice' | 'gesture' | 'motion' | 'devices' | 'settings';

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const { isConnected } = useAppStore();
  const { preferences } = usePreferencesStore();
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  // 检测设备类型和屏幕方向
  useEffect(() => {
    const checkDevice = () => {
      const userAgent = navigator.userAgent;
      const isMobileDevice = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
      const isSmallScreen = window.innerWidth <= 768;
      const isPortraitMode = window.innerHeight > window.innerWidth;
      
      setIsMobile(isMobileDevice || isSmallScreen);
      setIsPortrait(isPortraitMode);
    };

    checkDevice();
    window.addEventListener('resize', checkDevice);
    window.addEventListener('orientationchange', checkDevice);

    return () => {
      window.removeEventListener('resize', checkDevice);
      window.removeEventListener('orientationchange', checkDevice);
    };
  }, []);

  // 判断是否启用移动端竖屏模式
  const shouldUseMobileMode = preferences.mobilePortraitMode && isMobile && isPortrait;

  const tabs = [
    { id: 'home' as TabType, label: '设备控制', icon: Home },
    { id: 'voice' as TabType, label: '语音控制', icon: Mic },
    { id: 'gesture' as TabType, label: '手势控制', icon: Hand },
    { id: 'motion' as TabType, label: '动作控制', icon: Smartphone },
    { id: 'devices' as TabType, label: '设备管理', icon: Database },
    { id: 'settings' as TabType, label: '系统设置', icon: Settings }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <DeviceControlPanel className="w-full" />;
      case 'voice':
        return <VoiceControl />;
      case 'gesture':
        return <GestureControl />;
      case 'motion':
        return <MotionControl />;
      case 'devices':
        return <DeviceManagement />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DeviceControlPanel className="w-full" />;
    }
  };

  if (shouldUseMobileMode) {
    // 移动端竖屏模式布局
    return (
      <div className="mobile-portrait-mode">
        <div className="mobile-container">
          {/* 移动端顶部导航栏 */}
          <header className="mobile-header">
            <div className="mobile-header-content">
              <div className="mobile-header-title">
                <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Smartphone className="w-4 h-4 text-white" />
                </div>
                <h1>智能控制</h1>
              </div>
              
              <div className="flex items-center space-x-2">
                {isConnected ? (
                  <Wifi className="w-4 h-4 text-green-500" />
                ) : (
                  <WifiOff className="w-4 h-4 text-red-500" />
                )}
                <span className={`text-xs ${
                  isConnected ? 'text-green-600' : 'text-red-600'
                }`}>
                  {isConnected ? '已连接' : '未连接'}
                </span>
              </div>
            </div>
          </header>

          {/* 移动端主内容区域 */}
          <main className="mobile-main">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </main>

          {/* 移动端底部导航栏 */}
          <nav className="mobile-bottom-nav">
            <div className="mobile-nav-grid">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <motion.button
                    key={tab.id}
                    className={`mobile-nav-item ${
                      activeTab === tab.id ? 'active' : ''
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Icon />
                    <span>{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    );
  }

  // 桌面端布局
  return (
    <div className="min-h-screen bg-gray-100">
      {/* 顶部导航栏 */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">智能控制中心</h1>
            </div>
            
            <div className="flex items-center space-x-2">
              {isConnected ? (
                <Wifi className="w-5 h-5 text-green-500" />
              ) : (
                <WifiOff className="w-5 h-5 text-red-500" />
              )}
              <span className={`text-sm ${
                isConnected ? 'text-green-600' : 'text-red-600'
              }`}>
                {isConnected ? '已连接' : '未连接'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 主要内容区域 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* 侧边导航 */}
          <nav className="lg:w-64 flex-shrink-0 desktop-nav">
            <div className="bg-white rounded-lg shadow-lg p-4">
              <div className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <motion.button
                      key={tab.id}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                        activeTab === tab.id
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                      onClick={() => setActiveTab(tab.id)}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{tab.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </nav>

          {/* 内容区域 */}
          <div className="flex-1">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {renderContent()}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
