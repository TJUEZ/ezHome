import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import { STM32Simulator } from './components/STM32Simulator';
import MQTTDevices from './pages/MQTTDevices';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/stm32-simulator" element={<STM32Simulator />} />
        <Route path="/mqtt-devices" element={<MQTTDevices />} />
        <Route
          path="/other"
          element={
            <div className="text-center text-xl">Other Page - Coming Soon</div>
          }
        />
      </Routes>
    </Router>
  );
}
