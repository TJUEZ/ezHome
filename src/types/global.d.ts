// 全局类型声明文件

// 扩展DeviceMotionEvent接口以支持iOS权限请求
interface DeviceMotionEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

// 扩展DeviceOrientationEvent接口以支持iOS权限请求
interface DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}