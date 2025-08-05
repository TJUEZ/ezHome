import { Link } from 'react-router-dom';
import {
  Cpu,
  Home as HomeIcon,
  Zap,
  Code,
  Download,
  Settings,
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Cpu className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">
                STM32 智能家居系统
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/stm32-simulator"
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Cpu className="w-5 h-5" />
                <span>STM32 模拟器</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* 英雄区域 */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            STM32 家电模拟器
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            可视化设计智能家居布局，自动生成STM32代码，实现家电与硬件的完美映射
          </p>
          <Link
            to="/stm32-simulator"
            className="inline-flex items-center space-x-3 px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-xl hover:bg-blue-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
          >
            <Cpu className="w-6 h-6" />
            <span>开始使用模拟器</span>
          </Link>
        </div>

        {/* 功能特性 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <HomeIcon className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">
                家庭平面图设计
              </h3>
            </div>
            <p className="text-gray-600">
              直观的拖拽界面，轻松创建房间布局，添加各种智能家电设备，支持自定义房间大小和颜色。
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <Cpu className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">
                STM32硬件可视化
              </h3>
            </div>
            <p className="text-gray-600">
              实时显示STM32开发板连接状态，自动映射家电设备到对应的GPIO引脚，可视化展示硬件连接关系。
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Code className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">
                自动代码生成
              </h3>
            </div>
            <p className="text-gray-600">
              根据设备布局自动生成完整的STM32
              C代码，包括GPIO配置、MQTT通信、设备控制逻辑等。
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Zap className="w-6 h-6 text-yellow-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">
                实时状态监控
              </h3>
            </div>
            <p className="text-gray-600">
              LED指示灯和数码管显示设备状态，实时反馈家电工作状态，支持远程控制和状态查询。
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-red-100 rounded-lg">
                <Download className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">
                代码下载导出
              </h3>
            </div>
            <p className="text-gray-600">
              一键下载生成的STM32项目文件，包含完整的源代码、头文件、Makefile等，即刻部署到硬件。
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-indigo-100 rounded-lg">
                <Settings className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">布局管理</h3>
            </div>
            <p className="text-gray-600">
              保存和加载不同的家居布局配置，支持导入导出功能，轻松管理多套智能家居方案。
            </p>
          </div>
        </div>

        {/* 使用流程 */}
        <div className="bg-white rounded-xl p-8 shadow-lg">
          <h3 className="text-2xl font-bold text-gray-900 text-center mb-8">
            使用流程
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                1
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">设计布局</h4>
              <p className="text-sm text-gray-600">
                在左侧画布创建房间，添加智能家电设备
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-green-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                2
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">查看映射</h4>
              <p className="text-sm text-gray-600">
                右侧自动显示STM32硬件连接关系
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                3
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">生成代码</h4>
              <p className="text-sm text-gray-600">
                自动生成完整的STM32控制代码
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-red-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                4
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">部署运行</h4>
              <p className="text-sm text-gray-600">
                下载代码文件，烧录到STM32开发板
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* 页脚 */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600">
            <p>
              &copy; 2024 STM32 智能家居系统. 基于 React + TypeScript +
              TailwindCSS 构建
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
