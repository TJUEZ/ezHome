// gesture-camera.js
// 手势识别摄像头组件

Component({
  properties: {
    show: {
      type: Boolean,
      value: false,
    },
    status: {
      type: String,
      value: '正在初始化...',
    },
  },

  data: {
    cameraReady: false,
  },

  methods: {
    // 摄像头准备就绪
    onCameraReady() {
      console.log('摄像头已准备就绪');
      this.setData({
        cameraReady: true,
      });
      this.triggerEvent('cameraready');
    },

    // 摄像头错误
    onCameraError(error) {
      console.error('摄像头错误:', error);
      this.triggerEvent('cameraerror', error);
    },

    // 摄像头停止
    onCameraStop() {
      console.log('摄像头已停止');
      this.setData({
        cameraReady: false,
      });
      this.triggerEvent('camerastop');
    },

    // 关闭摄像头
    onClose() {
      this.triggerEvent('close');
    },
  },
});
