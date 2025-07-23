
        export default function(global, globalThis, window, $app_exports$, $app_evaluate$){
          var org_app_require = $app_require$;
        
          (function(global, globalThis, window, $app_exports$, $app_evaluate$){
            var setTimeout = global.setTimeout;
            var setInterval = global.setInterval;
            var clearTimeout = global.clearTimeout;
            var clearInterval = global.clearInterval;
            var $app_require$ = global.$app_require$ || org_app_require

            // 转换动态 style 的函数
            var $translateStyle$ = function (value) {
              if (typeof value === 'string') {
                return Object.fromEntries(value.split(';').filter(item => Boolean(item && item.trim())).map(
                  item => {
                    const matchs = item.match(/([^:]+):(.*)/)
                    if (matchs && matchs.length> 2) {
                      return [matchs[1].trim().replace(/-([a-z])/g, (_, match) => match.toUpperCase()), matchs[2].trim()]
                    }
                    return []
                  }))}
              return value
            }
        
            var createPageHandler = function() {
              return (() => { // webpackBootstrap
var __webpack_modules__ = ({});
/************************************************************************/
// The module cache
var __webpack_module_cache__ = {};

// The require function
function __webpack_require__(moduleId) {

// Check if module is in cache
var cachedModule = __webpack_module_cache__[moduleId];
if (cachedModule !== undefined) {
return cachedModule.exports;
}
// Create a new module (and put it into the cache)
var module = (__webpack_module_cache__[moduleId] = {
exports: {}
});
// Execute the module function
__webpack_modules__[moduleId](module, module.exports, __webpack_require__);

// Return the exports of the module
return module.exports;

}

/************************************************************************/
// webpack/runtime/rspack_version
(() => {
__webpack_require__.rv = () => ("1.4.6")
})();
// webpack/runtime/rspack_unique_id
(() => {
__webpack_require__.ruid = "bundler=rspack@1.4.6";

})();
/************************************************************************/

/*!****************************************************!*\
  !*** ./src/pages/settings/settings.ux?uxType=page ***!
  \****************************************************/
var $app_style$ = [[[[0,"settings-page"]],{"width":"100%","height":"100%","backgroundColor":"#000000","color":"#ffffff","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"30px"}],[[[0,"back-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center"}],[[[0,"reset-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center"}],[[[0,"back-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"reset-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"title"]],{"fontSize":"20px","fontWeight":"bold","color":"#ffffff"}],[[[0,"user-section"]],{"marginBottom":"30px"}],[[[0,"user-card"]],{"display":"flex","alignItems":"center","backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"user-avatar"]],{"width":"50px","height":"50px","borderRadius":"25px","backgroundColor":"#333333","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"avatar-text"]],{"fontSize":"24px"}],[[[0,"user-info"]],{"flex":1,"flexDirection":"column"}],[[[0,"user-name"]],{"fontSize":"16px","color":"#ffffff","marginBottom":"3px"}],[[[0,"user-id"]],{"fontSize":"12px","color":"#888888"}],[[[0,"edit-profile-btn"]],{"paddingTop":"8px","paddingRight":"15px","paddingBottom":"8px","paddingLeft":"15px","backgroundColor":"#38a169","borderRadius":"6px"}],[[[0,"edit-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"settings-groups"]],{"flexDirection":"column"}],[[[0,"settings-group"]],{"marginBottom":"25px"}],[[[0,"group-header"]],{"marginBottom":"10px"}],[[[0,"group-title"]],{"fontSize":"14px","fontWeight":"bold","color":"#38a169","marginLeft":"5px"}],[[[0,"setting-item"]],{"display":"flex","alignItems":"center","backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","marginBottom":"8px"}],[[[0,"setting-icon"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"icon-text"]],{"fontSize":"18px"}],[[[0,"setting-content"]],{"flex":1,"flexDirection":"column"}],[[[0,"setting-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"setting-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"setting-action"]],{"width":"30px","height":"30px","justifyContent":"center","alignItems":"center"}],[[[0,"action-arrow"]],{"fontSize":"16px","color":"#888888"}],[[[0,"setting-switch"]],{"width":"50px","height":"30px"}],[[[0,"brightness-slider"]],{"width":"100px","height":"20px","marginLeft":"10px"}],[[[0,"vibration-slider"]],{"width":"100px","height":"20px","marginLeft":"10px"}],[[[0,"touch-slider"]],{"width":"100px","height":"20px","marginLeft":"10px"}],[[[0,"timeout-selector"]],{"display":"flex","gap":"8px"}],[[[0,"timeout-btn"]],{"paddingTop":"6px","paddingRight":"12px","paddingBottom":"6px","paddingLeft":"12px","backgroundColor":"#333333","borderRadius":"4px","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"timeout-btn"],[0,"active"]],{"backgroundColor":"#38a169","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169"}],[[[0,"timeout-text"]],{"fontSize":"10px","color":"#ffffff"}],[[[0,"reset-dialog"]],{"position":"fixed","top":0,"left":0,"width":"100%","height":"100%","backgroundColor":"#cc000000","justifyContent":"center","alignItems":"center"}],[[[0,"dialog-content"]],{"width":"80%","backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"dialog-header"]],{"marginBottom":"15px"}],[[[0,"dialog-title"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff","textAlign":"center"}],[[[0,"dialog-body"]],{"marginBottom":"20px","flexDirection":"column","alignItems":"center"}],[[[0,"dialog-message"]],{"fontSize":"14px","color":"#ffffff","textAlign":"center","marginBottom":"5px"}],[[[0,"dialog-warning"]],{"fontSize":"12px","color":"#e53e3e","textAlign":"center"}],[[[0,"dialog-actions"]],{"display":"flex","gap":"15px"}],[[[0,"dialog-btn"]],{"flex":1,"height":"40px","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"dialog-btn"],[0,"cancel"]],{"backgroundColor":"#666666"}],[[[0,"dialog-btn"],[0,"confirm"]],{"backgroundColor":"#e53e3e"}],[[[0,"btn-text"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"device-modal"]],{"position":"fixed","top":0,"left":0,"width":"100%","height":"100%","backgroundColor":"#cc000000","justifyContent":"center","alignItems":"center"}],[[[0,"modal-content"]],{"width":"90%","maxHeight":"80%","backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"modal-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"20px"}],[[[0,"modal-title"]],{"fontSize":"18px","fontWeight":"bold","color":"#ffffff"}],[[[0,"close-btn"]],{"width":"30px","height":"30px","justifyContent":"center","alignItems":"center"}],[[[0,"close-text"]],{"fontSize":"20px","color":"#888888"}],[[[0,"device-list"]],{"maxHeight":"300px","overflowY":"auto","marginBottom":"20px"}],[[[0,"device-item"]],{"display":"flex","alignItems":"center","backgroundColor":"#333333","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","marginBottom":"10px"}],[[[0,"device-icon"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"device-icon-text"]],{"fontSize":"20px"}],[[[0,"device-info"]],{"flex":1,"flexDirection":"column"}],[[[0,"device-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"device-status"]],{"fontSize":"12px","color":"#888888"}],[[[0,"device-action"]],{"width":"60px"}],[[[0,"connect-btn"]],{"width":"100%","height":"30px","backgroundColor":"#38a169","borderRadius":"6px","justifyContent":"center","alignItems":"center"}],[[[0,"connect-btn"],[0,"connected"]],{"backgroundColor":"#666666"}],[[[0,"connect-text"]],{"fontSize":"10px","color":"#ffffff"}],[[[0,"scan-section"]],{"borderTopWidth":"1px","borderTopStyle":"solid","borderTopColor":"#333333","paddingTop":"15px"}],[[[0,"scan-btn"]],{"width":"100%","height":"40px","backgroundColor":"#3182ce","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"scan-btn"],[0,"scanning"]],{"backgroundColor":"#dd6b20"}],[[[0,"scan-text"]],{"fontSize":"14px","color":"#ffffff"}]]
var $app_script$ = function __scriptModule__(module, exports, $app_require$) {	"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _system = _interopRequireDefault($app_require$("@app-module/system.router"));
var _system2 = _interopRequireDefault($app_require$("@app-module/system.device"));
var _system3 = _interopRequireDefault($app_require$("@app-module/system.battery"));
var _system4 = _interopRequireDefault($app_require$("@app-module/system.storage"));
var _system5 = _interopRequireDefault($app_require$("@app-module/system.vibrator"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
var _default = exports.default = {
  private: {
    // 用户信息
    userName: '智能家居用户',
    userId: '12345678',
    // 连接状态
    connectedDevices: 3,
    wifiEnabled: true,
    wifiStatus: '已连接到 Home_WiFi',
    bluetoothEnabled: true,
    bluetoothStatus: '已连接',
    // 显示设置
    brightness: 75,
    screenTimeout: 30,
    nightMode: false,
    // 交互设置
    vibrationIntensity: 3,
    soundEnabled: true,
    touchSensitivity: 3,
    wakeOnRaise: true,
    // 隐私安全
    dataSyncEnabled: true,
    // 系统信息
    deviceModel: 'Smart Watch Pro',
    batteryLevel: 85,
    batteryStatus: '正常',
    usedStorage: 128,
    totalStorage: 512,
    appVersion: '1.2.3',
    updateStatus: '已是最新版本',
    // 弹窗状态
    showResetConfirm: false,
    showDeviceModal: false,
    isScanning: false,
    // 设备列表
    deviceList: [{
      id: 'light_001',
      name: '客厅智能灯',
      icon: '💡',
      status: '在线',
      connected: true
    }, {
      id: 'ac_001',
      name: '卧室空调',
      icon: '❄️',
      status: '在线',
      connected: true
    }, {
      id: 'curtain_001',
      name: '阳台窗帘',
      icon: '🪟',
      status: '在线',
      connected: true
    }, {
      id: 'tv_001',
      name: '客厅电视',
      icon: '📺',
      status: '离线',
      connected: false
    }]
  },
  onInit() {
    this.loadSettings();
    this.updateSystemInfo();
  },
  goBack() {
    _system.default.back();
  },
  editProfile() {
    console.log('编辑用户资料');
    // 这里可以跳转到用户资料编辑页面
  },
  showDeviceList() {
    this.showDeviceModal = true;
  },
  hideDeviceList() {
    this.showDeviceModal = false;
  },
  toggleDevice(device, index) {
    this.deviceList[index].connected = !this.deviceList[index].connected;
    if (this.deviceList[index].connected) {
      console.log('连接设备:', device.name);
      this.connectedDevices++;
    } else {
      console.log('断开设备:', device.name);
      this.connectedDevices--;
    }

    // 震动反馈
    _system5.default.vibrate({
      mode: 'short'
    });
  },
  toggleScan() {
    this.isScanning = !this.isScanning;
    if (this.isScanning) {
      console.log('开始扫描设备');
      // 模拟扫描过程
      setTimeout(() => {
        this.isScanning = false;
        console.log('扫描完成');
      }, 3000);
    }
  },
  toggleWifi(e) {
    this.wifiEnabled = e.checked;
    this.wifiStatus = e.checked ? '已连接到 Home_WiFi' : '未连接';
    console.log('WiFi:', e.checked ? '开启' : '关闭');
  },
  toggleBluetooth(e) {
    this.bluetoothEnabled = e.checked;
    this.bluetoothStatus = e.checked ? '已连接' : '未连接';
    console.log('蓝牙:', e.checked ? '开启' : '关闭');
  },
  setBrightness(e) {
    this.brightness = e.progress;
    console.log('设置亮度:', this.brightness + '%');

    // 这里应该调用系统API设置屏幕亮度
    try {
      _system2.default.setScreenBrightness({
        value: this.brightness / 100
      });
    } catch (error) {
      console.log('设置亮度失败:', error);
    }
  },
  setScreenTimeout(timeout) {
    this.screenTimeout = timeout;
    console.log('设置息屏时间:', timeout + '秒');
  },
  toggleNightMode(e) {
    this.nightMode = e.checked;
    console.log('夜间模式:', e.checked ? '开启' : '关闭');
  },
  setVibrationIntensity(e) {
    this.vibrationIntensity = e.progress;
    console.log('设置震动强度:', this.vibrationIntensity + '级');

    // 测试震动
    _system5.default.vibrate({
      mode: this.vibrationIntensity > 3 ? 'long' : 'short'
    });
  },
  toggleSound(e) {
    this.soundEnabled = e.checked;
    console.log('提示音:', e.checked ? '开启' : '关闭');
  },
  setTouchSensitivity(e) {
    this.touchSensitivity = e.progress;
    console.log('设置触摸灵敏度:', this.touchSensitivity + '级');
  },
  toggleWakeOnRaise(e) {
    this.wakeOnRaise = e.checked;
    console.log('抬腕亮屏:', e.checked ? '开启' : '关闭');
  },
  showPrivacySettings() {
    console.log('显示隐私设置');
    // 这里可以跳转到隐私设置页面
  },
  toggleDataSync(e) {
    this.dataSyncEnabled = e.checked;
    console.log('数据同步:', e.checked ? '开启' : '关闭');
  },
  clearData() {
    console.log('清除本地数据');
    // 这里应该清除应用的本地缓存数据
    try {
      _system4.default.clear({
        success: () => {
          console.log('数据清除成功');
          _system5.default.vibrate({
            mode: 'short'
          });
        },
        fail: error => {
          console.log('数据清除失败:', error);
        }
      });
    } catch (error) {
      console.log('清除数据失败:', error);
    }
  },
  checkUpdate() {
    console.log('检查应用更新');
    this.updateStatus = '检查中...';

    // 模拟检查更新
    setTimeout(() => {
      this.updateStatus = '已是最新版本';
    }, 2000);
  },
  showResetDialog() {
    this.showResetConfirm = true;
  },
  hideResetDialog() {
    this.showResetConfirm = false;
  },
  resetSettings() {
    // 重置所有设置到默认值
    this.brightness = 75;
    this.screenTimeout = 30;
    this.nightMode = false;
    this.vibrationIntensity = 3;
    this.soundEnabled = true;
    this.touchSensitivity = 3;
    this.wakeOnRaise = true;
    this.dataSyncEnabled = true;
    console.log('设置已重置到默认值');
    this.hideResetDialog();

    // 震动反馈
    _system5.default.vibrate({
      mode: 'long'
    });

    // 保存重置后的设置
    this.saveSettings();
  },
  updateSystemInfo() {
    // 更新系统信息
    try {
      // 获取电池信息
      _system3.default.getStatus({
        success: data => {
          this.batteryLevel = Math.round(data.level * 100);
          this.batteryStatus = data.charging ? '充电中' : '正常';
        },
        fail: error => {
          console.log('获取电池信息失败:', error);
        }
      });

      // 获取存储信息
      _system4.default.getInfo({
        success: data => {
          this.usedStorage = Math.round(data.usedSize / 1024 / 1024);
          this.totalStorage = Math.round(data.totalSize / 1024 / 1024);
        },
        fail: error => {
          console.log('获取存储信息失败:', error);
        }
      });

      // 获取设备信息
      _system2.default.getInfo({
        success: data => {
          this.deviceModel = data.model || 'Smart Watch Pro';
        },
        fail: error => {
          console.log('获取设备信息失败:', error);
        }
      });
    } catch (error) {
      console.log('更新系统信息失败:', error);
    }
  },
  loadSettings() {
    // 从本地存储加载设置
    try {
      _system4.default.get({
        key: 'app_settings',
        success: data => {
          if (data) {
            const settings = JSON.parse(data);
            Object.assign(this, settings);
          }
        },
        fail: error => {
          console.log('加载设置失败:', error);
        }
      });
    } catch (error) {
      console.log('加载设置失败:', error);
    }
  },
  saveSettings() {
    // 保存设置到本地存储
    const settings = {
      brightness: this.brightness,
      screenTimeout: this.screenTimeout,
      nightMode: this.nightMode,
      vibrationIntensity: this.vibrationIntensity,
      soundEnabled: this.soundEnabled,
      touchSensitivity: this.touchSensitivity,
      wakeOnRaise: this.wakeOnRaise,
      dataSyncEnabled: this.dataSyncEnabled,
      wifiEnabled: this.wifiEnabled,
      bluetoothEnabled: this.bluetoothEnabled
    };
    try {
      _system4.default.set({
        key: 'app_settings',
        value: JSON.stringify(settings),
        success: () => {
          console.log('设置保存成功');
        },
        fail: error => {
          console.log('设置保存失败:', error);
        }
      });
    } catch (error) {
      console.log('保存设置失败:', error);
    }
  }
};


  const moduleOwn = exports.default || module.exports
  const accessors = ['public', 'protected', 'private']

  if (moduleOwn.data && accessors.some(function (acc) { return moduleOwn[acc] })) {
    throw new Error('页面VM对象中的属性data不可与"' + accessors.join(',') + '"同时存在，请使用private替换data名称')
  }
  else if (!moduleOwn.data) {
    moduleOwn.data = {}
    moduleOwn._descriptor = {}
    accessors.forEach(function (acc) {
      const accType = typeof moduleOwn[acc]
      if (accType === 'object') {
        moduleOwn.data = Object.assign(moduleOwn.data, moduleOwn[acc])
        for (const name in moduleOwn[acc]) {
          moduleOwn._descriptor[name] = { access: acc }
        }
      }
      else if (accType === 'function') {
        console.warn('页面VM对象中的属性' + acc + '的值不能是函数，请使用对象')
      }
    })
  }

}
var $app_template$ = function (vm) {
      const _vm_ = vm || this
      return aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-btn"],
"events":{"click":function(evt) { return _vm_.goBack(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["back-icon"],
"value":"‹"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["title"],
"value":"设置"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["reset-btn"],
"events":{"click":function(evt) { return _vm_.showResetDialog(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["reset-icon"],
"value":"↻"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["user-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["user-card"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["user-avatar"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["avatar-text"],
"value":"👤"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["user-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["user-name"],
"value":function() { return _vm_.userName }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["user-id"],
"value":function() { return "ID: " + (_vm_.userId) }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["edit-profile-btn"],
"events":{"click":function(evt) { return _vm_.editProfile(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["edit-text"],
"value":"编辑"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-groups"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["group-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["group-title"],
"value":"设备连接"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"],
"events":{"click":function(evt) { return _vm_.showDeviceList(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"📱"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"连接设备"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return (_vm_.connectedDevices) + "台设备已连接" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-action"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["action-arrow"],
"value":"›"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"📶"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"WiFi连接"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return _vm_.wifiStatus }}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.wifiEnabled },
"events":{"change":function(evt) { return _vm_.toggleWifi(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔵"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"蓝牙"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return _vm_.bluetoothStatus }}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.bluetoothEnabled },
"events":{"change":function(evt) { return _vm_.toggleBluetooth(evt) }}}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["group-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["group-title"],
"value":"显示设置"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"☀️"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"屏幕亮度"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return (_vm_.brightness) + "%" }}}, [])]),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["brightness-slider"],
"min":"10",
"max":"100",
"value":function() { return _vm_.brightness },
"events":{"change":function(evt) { return _vm_.setBrightness(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"⏰"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"息屏时间"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return (_vm_.screenTimeout) + "秒后息屏" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["timeout-selector"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("timeout-btn " + (_vm_.screenTimeout===15?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScreenTimeout(15, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["timeout-text"],
"value":"15s"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("timeout-btn " + (_vm_.screenTimeout===30?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScreenTimeout(30, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["timeout-text"],
"value":"30s"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("timeout-btn " + (_vm_.screenTimeout===60?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setScreenTimeout(60, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["timeout-text"],
"value":"60s"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🌙"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"夜间模式"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":"自动调整屏幕色温"}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.nightMode },
"events":{"change":function(evt) { return _vm_.toggleNightMode(evt) }}}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["group-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["group-title"],
"value":"交互设置"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"📳"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"震动强度"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return (_vm_.vibrationIntensity) + "级" }}}, [])]),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["vibration-slider"],
"min":"1",
"max":"5",
"value":function() { return _vm_.vibrationIntensity },
"events":{"change":function(evt) { return _vm_.setVibrationIntensity(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔊"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"提示音"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":"操作反馈音效"}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.soundEnabled },
"events":{"change":function(evt) { return _vm_.toggleSound(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"👆"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"触摸灵敏度"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return (_vm_.touchSensitivity) + "级" }}}, [])]),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["touch-slider"],
"min":"1",
"max":"5",
"value":function() { return _vm_.touchSensitivity },
"events":{"change":function(evt) { return _vm_.setTouchSensitivity(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔄"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"抬腕亮屏"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":"抬起手腕自动亮屏"}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.wakeOnRaise },
"events":{"change":function(evt) { return _vm_.toggleWakeOnRaise(evt) }}}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["group-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["group-title"],
"value":"隐私安全"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"],
"events":{"click":function(evt) { return _vm_.showPrivacySettings(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔒"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"隐私设置"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":"数据收集和使用权限"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-action"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["action-arrow"],
"value":"›"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"📊"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"数据同步"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":"自动同步到云端"}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.dataSyncEnabled },
"events":{"change":function(evt) { return _vm_.toggleDataSync(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"],
"events":{"click":function(evt) { return _vm_.clearData(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🗑️"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"清除数据"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":"清除本地缓存数据"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-action"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["action-arrow"],
"value":"›"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-group"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["group-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["group-title"],
"value":"系统信息"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"📱"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"设备型号"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return _vm_.deviceModel }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔋"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"电池状态"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return (_vm_.batteryLevel) + "% " + (_vm_.batteryStatus) }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"💾"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"存储空间"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return "已用 " + (_vm_.usedStorage) + "MB / " + (_vm_.totalStorage) + "MB" }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"ℹ️"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"应用版本"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return "v" + (_vm_.appVersion) }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"],
"events":{"click":function(evt) { return _vm_.checkUpdate(evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔄"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-name"],
"value":"检查更新"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-desc"],
"value":function() { return _vm_.updateStatus }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-action"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["action-arrow"],
"value":"›"}}, [])])])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showResetConfirm); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["reset-dialog"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-title"],
"value":"重置设置"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-body"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-message"],
"value":"确定要重置所有设置到默认值吗？"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-warning"],
"value":"此操作不可撤销"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-actions"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-btn","cancel"],
"events":{"click":function(evt) { return _vm_.hideResetDialog(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["btn-text"],
"value":"取消"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["dialog-btn","confirm"],
"events":{"click":function(evt) { return _vm_.resetSettings(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["btn-text"],
"value":"重置"}}, [])])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showDeviceModal); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-modal"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["modal-title"],
"value":"连接设备"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-btn"],
"events":{"click":function(evt) { return _vm_.hideDeviceList(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["close-text"],
"value":"×"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.deviceList },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-icon-text"],
"value":function() { return $item.icon }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-name"],
"value":function() { return $item.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["device-status"],
"value":function() { return $item.status }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["device-action"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("connect-btn " + ($item.connected?"connected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleDevice($item, $idx, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["connect-text"],
"value":function() { return $item.connected?"\u5DF2\u8FDE\u63A5":"\u8FDE\u63A5" }}}, [])])])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["scan-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("scan-btn " + (_vm_.isScanning?"scanning":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleScan(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["scan-text"],
"value":function() { return _vm_.isScanning?"\u626B\u63CF\u4E2D...":"\u626B\u63CF\u8BBE\u5907" }}}, [])])])])])]
        })])

    }
$app_exports$['entry'] = function ($app_exports$) {
$app_script$({}, $app_exports$, $app_require$);
$app_exports$.default.template = $app_template$;
$app_exports$.default.style = $app_style$;
}
})()
;
            }
        
            return createPageHandler();
          })(global, globalThis, window, $app_exports$, $app_evaluate$)
        }
//# sourceMappingURL=settings.js.map