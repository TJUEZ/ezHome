import { Link } from 'react-router-dom';
import { Cpu, ArrowLeft, Zap } from 'lucide-react';
import MQTTDevicePanel from '../src/components/MQTTDevicePanel';

export default function MQTTDevices() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Zap className="w-8 h-8 text-green-600" />
              <h1 className="text-xl font-bold text-gray-900">
                MQTT 设备模拟器
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/"
                className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>返回首页</span>
              </Link>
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <MQTTDevicePanel />
      </main>
    </div>
  );
}
