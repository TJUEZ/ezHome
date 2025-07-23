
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

/*!**************************************************!*\
  !*** ./src/pages/gesture/gesture.ux?uxType=page ***!
  \**************************************************/
var $app_style$ = [[[[0,"gesture-page"]],{"width":"100%","height":"100%","backgroundColor":"#000000","color":"#ffffff","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"30px"}],[[[0,"back-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center"}],[[[0,"help-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center"}],[[[0,"back-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"help-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"title"]],{"fontSize":"20px","fontWeight":"bold","color":"#ffffff"}],[[[0,"gesture-status"]],{"marginBottom":"30px","flexDirection":"column","alignItems":"center","gap":"10px"}],[[[0,"status-card"]],{"display":"flex","alignItems":"center","backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"status-indicator"]],{"width":"50px","height":"50px","borderRadius":"25px","backgroundColor":"#333333","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"status-indicator"],[0,"active"]],{"backgroundColor":"#38a169"}],[[[0,"status-icon"]],{"fontSize":"24px"}],[[[0,"status-info"]],{"flex":1}],[[[0,"status-title"]],{"fontSize":"16px","color":"#ffffff","marginBottom":"3px"}],[[[0,"status-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"status-switch"]],{"width":"50px","height":"30px"}],[[[0,"preset-gestures"]],{"marginBottom":"30px"}],[[[0,"custom-gestures"]],{"marginBottom":"30px"}],[[[0,"head-motion-section"]],{"marginBottom":"30px"}],[[[0,"section-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"15px"}],[[[0,"section-title"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff"}],[[[0,"section-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"add-gesture-btn"]],{"paddingTop":"8px","paddingRight":"15px","paddingBottom":"8px","paddingLeft":"15px","backgroundColor":"#38a169","borderRadius":"6px"}],[[[0,"add-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"gesture-list"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px"}],[[[0,"custom-list"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px"}],[[[0,"motion-list"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px"}],[[[0,"gesture-item"]],{"display":"flex","alignItems":"center","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#333333","borderRadius":"8px","marginBottom":"10px"}],[[[0,"custom-item"]],{"display":"flex","alignItems":"center","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#333333","borderRadius":"8px","marginBottom":"10px"}],[[[0,"motion-item"]],{"display":"flex","alignItems":"center","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#333333","borderRadius":"8px","marginBottom":"10px"}],[[[0,"gesture-icon"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"custom-icon"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"motion-icon"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"icon-text"]],{"fontSize":"20px"}],[[[0,"custom-icon-text"]],{"fontSize":"20px"}],[[[0,"motion-icon-text"]],{"fontSize":"20px"}],[[[0,"gesture-info"]],{"flex":1,"flexDirection":"column"}],[[[0,"custom-info"]],{"flex":1,"flexDirection":"column"}],[[[0,"motion-info"]],{"flex":1,"flexDirection":"column"}],[[[0,"gesture-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"custom-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"motion-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"gesture-desc"]],{"fontSize":"12px","color":"#888888","marginBottom":"3px"}],[[[0,"motion-desc"]],{"fontSize":"12px","color":"#888888","marginBottom":"3px"}],[[[0,"gesture-command"]],{"fontSize":"10px","color":"#38a169"}],[[[0,"custom-command"]],{"fontSize":"10px","color":"#38a169"}],[[[0,"accuracy-badge"]],{"paddingTop":"4px","paddingRight":"8px","paddingBottom":"4px","paddingLeft":"8px","backgroundColor":"#38a169","borderRadius":"4px"}],[[[0,"accuracy-text"]],{"fontSize":"10px","color":"#ffffff"}],[[[0,"gesture-switch"]],{"width":"40px","height":"24px"}],[[[0,"motion-switch"]],{"width":"40px","height":"24px"}],[[[0,"custom-actions"]],{"display":"flex","gap":"8px"}],[[[0,"edit-btn"]],{"paddingTop":"6px","paddingRight":"12px","paddingBottom":"6px","paddingLeft":"12px","borderRadius":"4px","backgroundColor":"#e53e3e"}],[[[0,"delete-btn"]],{"paddingTop":"6px","paddingRight":"12px","paddingBottom":"6px","paddingLeft":"12px","borderRadius":"4px","backgroundColor":"#e53e3e"}],[[[0,"edit-text"]],{"fontSize":"10px","color":"#ffffff"}],[[[0,"delete-text"]],{"fontSize":"10px","color":"#ffffff"}],[[[0,"motion-controls"]],{"flexDirection":"column","alignItems":"center","gap":"8px"}],[[[0,"sensitivity-label"]],{"fontSize":"10px","color":"#888888"}],[[[0,"motion-slider"]],{"width":"80px","height":"16px"}],[[[0,"empty-custom"]],{"flexDirection":"column","alignItems":"center","paddingTop":"40px","paddingRight":"20px","paddingBottom":"40px","paddingLeft":"20px"}],[[[0,"empty-text"]],{"fontSize":"14px","color":"#888888","marginBottom":"5px"}],[[[0,"empty-desc"]],{"fontSize":"12px","color":"#666666"}],[[[0,"training-modal"]],{"position":"fixed","top":0,"left":0,"width":"100%","height":"100%","backgroundColor":"#cc000000","justifyContent":"center","alignItems":"center"}],[[[0,"help-modal"]],{"position":"fixed","top":0,"left":0,"width":"100%","height":"100%","backgroundColor":"#cc000000","justifyContent":"center","alignItems":"center"}],[[[0,"modal-content"]],{"width":"90%","maxHeight":"85%","backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"modal-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"20px"}],[[[0,"modal-title"]],{"fontSize":"18px","fontWeight":"bold","color":"#ffffff"}],[[[0,"close-btn"]],{"width":"30px","height":"30px","justifyContent":"center","alignItems":"center"}],[[[0,"close-text"]],{"fontSize":"20px","color":"#888888"}],[[[0,"training-content"]],{"maxHeight":"500px","overflowY":"auto"}],[[[0,"gesture-input"]],{"marginBottom":"20px"}],[[[0,"input-row"]],{"marginBottom":"15px"}],[[[0,"input-label"]],{"fontSize":"12px","color":"#888888","marginBottom":"5px"}],[[[0,"gesture-name-input"]],{"width":"100%","height":"40px","backgroundColor":"#333333","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px","borderRadius":"6px","paddingTop":"0","paddingRight":"10px","paddingBottom":"0","paddingLeft":"10px","color":"#ffffff","fontSize":"14px"}],[[[0,"gesture-command-input"]],{"width":"100%","height":"40px","backgroundColor":"#333333","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px","borderRadius":"6px","paddingTop":"0","paddingRight":"10px","paddingBottom":"0","paddingLeft":"10px","color":"#ffffff","fontSize":"14px"}],[[[0,"icon-selector"]],{"display":"flex","flexWrap":"wrap","gap":"8px"}],[[[0,"icon-option"]],{"width":"40px","height":"40px","backgroundColor":"#333333","borderTopColor":"transparent","borderRightColor":"transparent","borderBottomColor":"transparent","borderLeftColor":"transparent","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px","borderRadius":"6px","justifyContent":"center","alignItems":"center"}],[[[0,"icon-option"],[0,"selected"]],{"borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169","backgroundColor":"#2d5a3d"}],[[[0,"option-icon"]],{"fontSize":"18px"}],[[[0,"training-steps"]],{"marginBottom":"20px"}],[[[0,"steps-title"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"10px"}],[[[0,"step-indicator"]],{"display":"flex","alignItems":"center","justifyContent":"center","marginBottom":"10px"}],[[[0,"step-dot"]],{"width":"12px","height":"12px","borderRadius":"6px","backgroundColor":"#333333"}],[[[0,"step-dot"],[0,"completed"]],{"backgroundColor":"#38a169"}],[[[0,"step-line"]],{"width":"30px","height":"2px","backgroundColor":"#333333"}],[[[0,"step-instruction"]],{"fontSize":"12px","color":"#888888","textAlign":"center"}],[[[0,"training-area"]],{"backgroundColor":"#333333","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","marginBottom":"20px"}],[[[0,"sensor-display"]],{"display":"flex","justifyContent":"space-around","marginBottom":"15px"}],[[[0,"sensor-data"]],{"flexDirection":"column","alignItems":"center"}],[[[0,"sensor-label"]],{"fontSize":"12px","color":"#888888","marginBottom":"5px"}],[[[0,"sensor-value"]],{"fontSize":"10px","color":"#ffffff","marginBottom":"2px"}],[[[0,"training-controls"]],{"flexDirection":"column","alignItems":"center"}],[[[0,"record-btn"]],{"width":"120px","height":"40px","backgroundColor":"#38a169","borderRadius":"8px","justifyContent":"center","alignItems":"center","marginBottom":"10px"}],[[[0,"record-btn"],[0,"recording"]],{"backgroundColor":"#e53e3e"}],[[[0,"record-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"progress-bar"]],{"width":"200px","height":"6px","backgroundColor":"#555555","borderRadius":"3px","overflow":"hidden"}],[[[0,"progress-fill"]],{"height":"100%","backgroundColor":"#38a169"}],[[[0,"training-result"]],{"backgroundColor":"#2d5a3d","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","marginBottom":"20px"}],[[[0,"result-title"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"5px"}],[[[0,"result-accuracy"]],{"fontSize":"16px","color":"#38a169","marginBottom":"5px"}],[[[0,"result-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"modal-actions"]],{"display":"flex","justifyContent":"space-between","gap":"15px"}],[[[0,"action-btn"]],{"flex":1,"height":"40px","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"action-btn"],[0,"cancel"]],{"backgroundColor":"#666666"}],[[[0,"action-btn"],[0,"save"]],{"backgroundColor":"#38a169"}],[[[0,"action-btn"],[0,"disabled"]],{"backgroundColor":"#333333","opacity":0.5}],[[[0,"action-text"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"help-content"]],{"maxHeight":"400px","overflowY":"auto"}],[[[0,"help-section"]],{"marginBottom":"20px"}],[[[0,"help-title"]],{"fontSize":"14px","fontWeight":"bold","color":"#38a169","marginBottom":"10px"}],[[[0,"help-item"]],{"display":"flex","justifyContent":"space-between","marginBottom":"8px","paddingTop":"8px","paddingRight":"8px","paddingBottom":"8px","paddingLeft":"8px","backgroundColor":"#333333","borderRadius":"6px"}],[[[0,"help-gesture"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"help-description"]],{"fontSize":"12px","color":"#888888"}],[[[0,"help-tip"]],{"fontSize":"12px","color":"#888888","marginBottom":"5px"}]]
var $app_script$ = function __scriptModule__(module, exports, $app_require$) {	"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _system = _interopRequireDefault($app_require$("@app-module/system.router"));
var _system2 = _interopRequireDefault($app_require$("@app-module/system.sensor"));
var _system3 = _interopRequireDefault($app_require$("@app-module/system.vibrator"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), !0).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
var _default = exports.default = {
  private: {
    gestureEnabled: true,
    // 预设手势
    presetGestures: [{
      id: 'snap',
      name: '响指',
      icon: '👌',
      description: '快速响指动作',
      command: '开灯',
      accuracy: 92,
      enabled: true
    }, {
      id: 'shake',
      name: '摇晃',
      icon: '🤝',
      description: '左右摇晃手腕',
      command: '关灯',
      accuracy: 88,
      enabled: true
    }, {
      id: 'tap',
      name: '轻击',
      icon: '👆',
      description: '轻击手表表面',
      command: '调亮度',
      accuracy: 85,
      enabled: false
    }, {
      id: 'twist',
      name: '扭动',
      icon: '🌀',
      description: '顺时针扭动手腕',
      command: '调温度',
      accuracy: 90,
      enabled: true
    }],
    // 自定义手势
    customGestures: [],
    // 头部动作
    headMotions: [{
      id: 'nod',
      name: '点头',
      icon: '👇',
      description: '上下点头确认',
      sensitivity: 5,
      enabled: true
    }, {
      id: 'shake_head',
      name: '摇头',
      icon: '👈',
      description: '左右摇头拒绝',
      sensitivity: 5,
      enabled: true
    }, {
      id: 'tilt',
      name: '侧头',
      icon: '🤔',
      description: '向左或右侧头',
      sensitivity: 6,
      enabled: false
    }],
    // 训练相关
    showTrainingModal: false,
    showHelpModal: false,
    isEditing: false,
    currentGesture: {
      name: '',
      command: '',
      icon: '✋'
    },
    trainingStep: 1,
    stepInstructions: ['请做出您想要训练的手势动作', '请重复相同的手势动作', '最后一次，请再次做出手势'],
    isRecording: false,
    recordingProgress: 0,
    trainingResult: null,
    canSave: false,
    // 传感器数据
    sensorData: {
      accel: {
        x: 0,
        y: 0,
        z: 0
      },
      gyro: {
        x: 0,
        y: 0,
        z: 0
      }
    },
    // 手势图标选项
    gestureIcons: ['✋', '👌', '🤝', '👆', '🌀', '👋', '🤏', '✊', '👍', '👎'],
    // 帮助信息
    gestureHelp: [{
      gesture: '响指 👌',
      description: '拇指和中指快速弹响'
    }, {
      gesture: '摇晃 🤝',
      description: '手腕左右快速摇晃2-3次'
    }, {
      gesture: '轻击 👆',
      description: '用手指轻击手表屏幕'
    }, {
      gesture: '扭动 🌀',
      description: '手腕顺时针或逆时针转动'
    }],
    // 传感器监听器
    accelListener: null,
    gyroListener: null,
    recordingTimer: null,
    trainingData: []
  },
  onInit() {
    this.initSensors();
    this.loadGestureSettings();
  },
  onDestroy() {
    this.stopSensors();
  },
  goBack() {
    _system.default.back();
  },
  initSensors() {
    try {
      // 初始化加速度计
      this.accelListener = _system2.default.subscribeAccelerometer({
        interval: 'normal',
        success: data => {
          this.sensorData.accel = {
            x: data.x,
            y: data.y,
            z: data.z
          };
        },
        fail: error => {
          console.log('加速度计初始化失败:', error);
        }
      });

      // 初始化陀螺仪
      this.gyroListener = _system2.default.subscribeGyroscope({
        interval: 'normal',
        success: data => {
          this.sensorData.gyro = {
            x: data.x,
            y: data.y,
            z: data.z
          };
        },
        fail: error => {
          console.log('陀螺仪初始化失败:', error);
        }
      });
    } catch (error) {
      console.log('传感器初始化失败:', error);
    }
  },
  stopSensors() {
    if (this.accelListener) {
      _system2.default.unsubscribeAccelerometer();
    }
    if (this.gyroListener) {
      _system2.default.unsubscribeGyroscope();
    }
  },
  toggleGestureRecognition(e) {
    this.gestureEnabled = e.checked;
    console.log('手势识别:', e.checked ? '启用' : '禁用');

    // 震动反馈
    _system3.default.vibrate({
      mode: 'short'
    });
  },
  selectGesture(gesture, index) {
    console.log('选择手势:', gesture.name);
    // 这里可以显示手势详情或进行测试
  },
  toggleGesture(gesture, index) {
    this.presetGestures[index].enabled = !this.presetGestures[index].enabled;
    console.log('切换手势状态:', gesture.name, this.presetGestures[index].enabled);
  },
  toggleMotion(motion, index) {
    this.headMotions[index].enabled = !this.headMotions[index].enabled;
    console.log('切换动作状态:', motion.name, this.headMotions[index].enabled);
  },
  setMotionSensitivity(motion, index, e) {
    this.headMotions[index].sensitivity = e.progress;
    console.log('设置动作灵敏度:', motion.name, e.progress);
  },
  startCustomGesture() {
    this.isEditing = false;
    this.currentGesture = {
      name: '',
      command: '',
      icon: '✋'
    };
    this.resetTraining();
    this.showTrainingModal = true;
  },
  editCustomGesture(gesture, index) {
    this.isEditing = true;
    this.currentGesture = _objectSpread({}, gesture);
    this.resetTraining();
    this.showTrainingModal = true;
  },
  deleteCustomGesture(index) {
    this.customGestures.splice(index, 1);
    console.log('删除自定义手势');
  },
  closeTraining() {
    this.showTrainingModal = false;
    this.stopRecording();
    this.resetTraining();
  },
  resetTraining() {
    this.trainingStep = 1;
    this.isRecording = false;
    this.recordingProgress = 0;
    this.trainingResult = null;
    this.canSave = false;
    this.trainingData = [];
  },
  updateGestureName(e) {
    this.currentGesture.name = e.value;
  },
  updateGestureCommand(e) {
    this.currentGesture.command = e.value;
  },
  selectIcon(icon) {
    this.currentGesture.icon = icon;
  },
  toggleRecording() {
    if (this.isRecording) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  },
  startRecording() {
    this.isRecording = true;
    this.recordingProgress = 0;

    // 震动反馈
    _system3.default.vibrate({
      mode: 'short'
    });

    // 开始录制传感器数据
    const recordingDuration = 3000; // 3秒
    const interval = 50; // 50ms间隔
    let elapsed = 0;
    this.recordingTimer = setInterval(() => {
      elapsed += interval;
      this.recordingProgress = elapsed / recordingDuration * 100;

      // 记录传感器数据
      this.trainingData.push({
        timestamp: Date.now(),
        accel: _objectSpread({}, this.sensorData.accel),
        gyro: _objectSpread({}, this.sensorData.gyro)
      });
      if (elapsed >= recordingDuration) {
        this.stopRecording();
        this.processTrainingData();
      }
    }, interval);
  },
  stopRecording() {
    this.isRecording = false;
    if (this.recordingTimer) {
      clearInterval(this.recordingTimer);
      this.recordingTimer = null;
    }
  },
  processTrainingData() {
    // 模拟处理训练数据
    setTimeout(() => {
      const accuracy = Math.floor(Math.random() * 20) + 80; // 80-100%

      this.trainingResult = {
        accuracy: accuracy,
        message: accuracy >= 90 ? '训练效果很好！' : accuracy >= 80 ? '训练效果良好' : '建议重新训练'
      };
      if (this.trainingStep < 3) {
        this.trainingStep++;
        this.trainingData = []; // 清空当前步骤数据
      } else {
        this.canSave = accuracy >= 80;
      }
    }, 1000);
  },
  saveGesture() {
    if (!this.canSave) return;
    const gesture = {
      id: Date.now().toString(),
      name: this.currentGesture.name,
      command: this.currentGesture.command,
      icon: this.currentGesture.icon,
      accuracy: this.trainingResult.accuracy,
      enabled: true
    };
    if (this.isEditing) {
      // 更新现有手势
      const index = this.customGestures.findIndex(g => g.id === this.currentGesture.id);
      if (index >= 0) {
        this.customGestures[index] = gesture;
      }
    } else {
      // 添加新手势
      this.customGestures.push(gesture);
    }
    console.log('保存手势:', gesture);
    this.closeTraining();

    // 震动反馈
    _system3.default.vibrate({
      mode: 'long'
    });
  },
  showHelp() {
    this.showHelpModal = true;
  },
  hideHelp() {
    this.showHelpModal = false;
  },
  loadGestureSettings() {
    // 从本地存储加载手势设置
    console.log('加载手势设置');
  },
  saveGestureSettings() {
    // 保存手势设置到本地存储
    const settings = {
      gestureEnabled: this.gestureEnabled,
      presetGestures: this.presetGestures,
      customGestures: this.customGestures,
      headMotions: this.headMotions
    };
    console.log('保存手势设置:', settings);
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
"__opts__":{"classList":["gesture-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-btn"],
"events":{"click":function(evt) { return _vm_.goBack(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["back-icon"],
"value":"‹"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["title"],
"value":"手势设置"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["help-btn"],
"events":{"click":function(evt) { return _vm_.showHelp(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-icon"],
"value":"?"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-status"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("status-indicator " + (_vm_.gestureEnabled?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-icon"],
"value":"👋"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-title"],
"value":"手势识别"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-desc"],
"value":function() { return _vm_.gestureEnabled?"\u5DF2\u542F\u7528":"\u5DF2\u7981\u7528" }}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["status-switch"],
"checked":function() { return _vm_.gestureEnabled },
"events":{"change":function(evt) { return _vm_.toggleGestureRecognition(evt) }}}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["preset-gestures"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"预设手势"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-desc"],
"value":"点击测试或编辑手势"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.presetGestures },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-item"],
"events":{"click":function(evt) { return _vm_.selectGesture($item, $idx, evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":function() { return $item.icon }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-name"],
"value":function() { return $item.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-desc"],
"value":function() { return $item.description }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-command"],
"value":function() { return "指令: " + ($item.command) }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-status"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["accuracy-badge"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["accuracy-text"],
"value":function() { return ($item.accuracy) + "%" }}}, [])]),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-switch"],
"checked":function() { return $item.enabled },
"events":{"change":function(evt) { return _vm_.toggleGesture($item, $idx, evt) }}}}, [])])])]
        })])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["custom-gestures"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"自定义手势"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["add-gesture-btn"],
"events":{"click":function(evt) { return _vm_.startCustomGesture(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["add-text"],
"value":"+ 添加"}}, [])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.customGestures.length>0); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["custom-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.customGestures },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["custom-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["custom-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["custom-icon-text"],
"value":function() { return $item.icon||"\u270B" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["custom-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["custom-name"],
"value":function() { return $item.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["custom-command"],
"value":function() { return $item.command }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["custom-actions"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["edit-btn"],
"events":{"click":function(evt) { return _vm_.editCustomGesture($item, $idx, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["edit-text"],
"value":"编辑"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["delete-btn"],
"events":{"click":function(evt) { return _vm_.deleteCustomGesture($idx, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["delete-text"],
"value":"删除"}}, [])])])])]
        })])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.customGestures.length===0); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["empty-custom"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["empty-text"],
"value":"暂无自定义手势"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["empty-desc"],
"value":"点击上方添加按钮创建自定义手势"}}, [])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["head-motion-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"头部动作检测"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-desc"],
"value":"基于陀螺仪的头部动作识别"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["motion-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.headMotions },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["motion-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["motion-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["motion-icon-text"],
"value":function() { return $item.icon }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["motion-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["motion-name"],
"value":function() { return $item.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["motion-desc"],
"value":function() { return $item.description }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["motion-controls"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensitivity-label"],
"value":"灵敏度"}}, []),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["motion-slider"],
"min":"1",
"max":"10",
"value":function() { return $item.sensitivity },
"events":{"change":function(evt) { return _vm_.setMotionSensitivity($item, $idx, evt) }}}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["motion-switch"],
"checked":function() { return $item.enabled },
"events":{"change":function(evt) { return _vm_.toggleMotion($item, $idx, evt) }}}}, [])])])]
        })])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showTrainingModal); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["training-modal"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["modal-title"],
"value":function() { return (_vm_.isEditing?"\u7F16\u8F91":"\u8BAD\u7EC3") + "手势" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-btn"],
"events":{"click":function(evt) { return _vm_.closeTraining(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["close-text"],
"value":"×"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["training-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-input"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["input-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-label"],
"value":"手势名称"}}, []),
aiot.__ce__("input", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-name-input"],
"type":"text",
"value":function() { return _vm_.currentGesture.name },
"events":{"change":function(evt) { return _vm_.updateGestureName(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["input-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-label"],
"value":"对应指令"}}, []),
aiot.__ce__("input", {"__vm__":_vm_,
"__opts__":{"classList":["gesture-command-input"],
"type":"text",
"value":function() { return _vm_.currentGesture.command },
"events":{"change":function(evt) { return _vm_.updateGestureCommand(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["input-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-label"],
"value":"手势图标"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["icon-selector"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.gestureIcons },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("icon-option " + (_vm_.currentGesture.icon===_vm_.icon?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.selectIcon(_vm_.icon, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["option-icon"],
"value":function() { return _vm_.icon }}}, [])])]
        })])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["training-steps"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["steps-title"],
"value":function() { return "训练步骤 (" + (_vm_.trainingStep) + "/3)" }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["step-indicator"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("step-dot " + (_vm_.trainingStep>=1?"completed":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["step-line"]}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("step-dot " + (_vm_.trainingStep>=2?"completed":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["step-line"]}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("step-dot " + (_vm_.trainingStep>=3?"completed":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["step-instruction"],
"value":function() { return _vm_.stepInstructions[_vm_.trainingStep-1] }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["training-area"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-display"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-data"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-label"],
"value":"加速度"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-value"],
"value":function() { return "X: " + (_vm_.sensorData.accel.x.toFixed(2)) }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-value"],
"value":function() { return "Y: " + (_vm_.sensorData.accel.y.toFixed(2)) }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-value"],
"value":function() { return "Z: " + (_vm_.sensorData.accel.z.toFixed(2)) }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-data"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-label"],
"value":"陀螺仪"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-value"],
"value":function() { return "X: " + (_vm_.sensorData.gyro.x.toFixed(2)) }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-value"],
"value":function() { return "Y: " + (_vm_.sensorData.gyro.y.toFixed(2)) }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensor-value"],
"value":function() { return "Z: " + (_vm_.sensorData.gyro.z.toFixed(2)) }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["training-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("record-btn " + (_vm_.isRecording?"recording":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleRecording(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["record-text"],
"value":function() { return _vm_.isRecording?"\u505C\u6B62\u5F55\u5236":"\u5F00\u59CB\u5F55\u5236" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["progress-bar"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["progress-fill"],
"style":function() {
        return $translateStyle$("width: " + (_vm_.recordingProgress) + "%")
      }}}, [])])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.trainingResult); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["training-result"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-title"],
"value":"训练结果"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-accuracy"],
"value":function() { return "准确率: " + (_vm_.trainingResult.accuracy) + "%" }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-desc"],
"value":function() { return _vm_.trainingResult.message }}}, [])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-actions"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["action-btn","cancel"],
"events":{"click":function(evt) { return _vm_.closeTraining(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["action-text"],
"value":"取消"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("action-btn save " + (_vm_.canSave?"":"disabled"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.saveGesture(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["action-text"],
"value":"保存"}}, [])])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showHelpModal); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["help-modal"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["modal-title"],
"value":"手势帮助"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-btn"],
"events":{"click":function(evt) { return _vm_.hideHelp(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["close-text"],
"value":"×"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["help-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["help-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-title"],
"value":"预设手势说明"}}, []),
aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.gestureHelp },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["help-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-gesture"],
"value":function() { return $item.gesture }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-description"],
"value":function() { return $item.description }}}, [])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["help-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-title"],
"value":"训练提示"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-tip"],
"value":"• 保持手势动作清晰、一致"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-tip"],
"value":"• 每个手势需要训练3次"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-tip"],
"value":"• 在相同环境下训练效果更好"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["help-tip"],
"value":"• 避免过于复杂的手势动作"}}, [])])])])])]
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
//# sourceMappingURL=gesture.js.map