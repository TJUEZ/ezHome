// settings.ts
Component({
  data: {
    deviceConfig: {
      deviceName: 'd1',
      productId: 'lR2YZECFrm',
    },
    connectionStatus: 'disconnected',
    voiceEnabled: true,
    gestureEnabled: true,
    motionEnabled: true,
  },

  lifetimes: {
    attached() {
      this.loadSettings();
    },
  },

  methods: {
    loadSettings() {
      try {
        const settings = wx.getStorageSync('iot_settings');
        if (settings) {
          this.setData({
            voiceEnabled: settings.voiceEnabled !== false,
            gestureEnabled: settings.gestureEnabled !== false,
            motionEnabled: settings.motionEnabled !== false,
          });
        }
      } catch (error) {
        console.error('加载设置失败:', error);
      }
    },

    saveSettings() {
      try {
        const settings = {
          voiceEnabled: this.data.voiceEnabled,
          gestureEnabled: this.data.gestureEnabled,
          motionEnabled: this.data.motionEnabled,
        };
        wx.setStorageSync('iot_settings', settings);
      } catch (error) {
        console.error('保存设置失败:', error);
      }
    },

    onVoiceToggle(e: any) {
      this.setData({
        voiceEnabled: e.detail.value,
      });
      this.saveSettings();
    },

    onGestureToggle(e: any) {
      this.setData({
        gestureEnabled: e.detail.value,
      });
      this.saveSettings();
    },

    onMotionToggle(e: any) {
      this.setData({
        motionEnabled: e.detail.value,
      });
      this.saveSettings();
    },
  },
});
