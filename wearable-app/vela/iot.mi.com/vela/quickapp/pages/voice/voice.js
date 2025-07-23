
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

/*!**********************************************!*\
  !*** ./src/pages/voice/voice.ux?uxType=page ***!
  \**********************************************/
var $app_style$ = [[[[0,"voice-page"]],{"width":"100%","height":"100%","backgroundColor":"#000000","color":"#ffffff","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"30px"}],[[[0,"back-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center"}],[[[0,"settings-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center"}],[[[0,"back-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"settings-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"title"]],{"fontSize":"20px","fontWeight":"bold","color":"#ffffff"}],[[[0,"voice-status"]],{"flexDirection":"column","alignItems":"center","marginBottom":"40px"}],[[[0,"status-circle"]],{"width":"120px","height":"120px","borderRadius":"60px","backgroundColor":"#1a1a1a","justifyContent":"center","alignItems":"center","position":"relative","marginBottom":"20px"}],[[[0,"status-circle"],[0,"listening"]],{"backgroundColor":"#38a169"}],[[[0,"mic-icon"]],{"width":"60px","height":"60px","justifyContent":"center","alignItems":"center","borderRadius":"30px","backgroundColor":"#333333"}],[[[0,"mic-icon"],[0,"active"]],{"backgroundColor":"#ffffff"}],[[[0,"mic-text"]],{"fontSize":"30px"}],[[[0,"pulse-ring"]],{"position":"absolute","width":"140px","height":"140px","borderRadius":"70px","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px","opacity":0}],[[[0,"status-text"]],{"fontSize":"16px","color":"#ffffff","marginBottom":"5px"}],[[[0,"instruction-text"]],{"fontSize":"12px","color":"#888888"}],[[[0,"recognition-result"]],{"backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px","marginBottom":"30px"}],[[[0,"result-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"10px"}],[[[0,"result-title"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"confidence"]],{"fontSize":"12px","color":"#38a169"}],[[[0,"result-content"]],{"backgroundColor":"#333333","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px"}],[[[0,"result-text"]],{"fontSize":"16px","color":"#ffffff","lineHeight":1.4}],[[[0,"control-buttons"]],{"flexDirection":"column","alignItems":"center","marginBottom":"30px"}],[[[0,"main-control"]],{"marginBottom":"15px"}],[[[0,"control-btn"]],{"width":"100px","height":"100px","borderRadius":"50px","backgroundColor":"#38a169","justifyContent":"center","alignItems":"center"}],[[[0,"control-btn"],[0,"stop"]],{"backgroundColor":"#e53e3e"}],[[[0,"control-text"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff"}],[[[0,"secondary-controls"]],{"display":"flex","gap":"20px"}],[[[0,"small-btn"]],{"width":"60px","height":"40px","backgroundColor":"#333333","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"small-btn-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"quick-commands"]],{"marginBottom":"30px"}],[[[0,"commands-header"]],{"marginBottom":"15px"}],[[[0,"commands-title"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff"}],[[[0,"commands-grid"]],{"display":"flex","flexWrap":"wrap","gap":"10px"}],[[[0,"command-item"]],{"width":"80px","height":"70px","backgroundColor":"#1a1a1a","borderRadius":"8px","flexDirection":"column","justifyContent":"center","alignItems":"center","paddingTop":"8px","paddingRight":"8px","paddingBottom":"8px","paddingLeft":"8px"}],[[[0,"command-icon"]],{"marginBottom":"5px"}],[[[0,"icon-text"]],{"fontSize":"20px"}],[[[0,"command-text"]],{"fontSize":"10px","color":"#ffffff","textAlign":"center"}],[[[0,"history-section"]],{"backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px"}],[[[0,"history-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"15px"}],[[[0,"history-title"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"clear-history-btn"]],{"paddingTop":"5px","paddingRight":"10px","paddingBottom":"5px","paddingLeft":"10px","backgroundColor":"#e53e3e","borderRadius":"4px"}],[[[0,"clear-text"]],{"fontSize":"10px","color":"#ffffff"}],[[[0,"history-list"]],{"height":"200px"}],[[[0,"history-item"]],{"display":"flex","marginBottom":"10px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px","backgroundColor":"#333333","borderRadius":"6px"}],[[[0,"history-time"]],{"width":"50px","marginRight":"10px"}],[[[0,"time-text"]],{"fontSize":"10px","color":"#888888"}],[[[0,"history-content"]],{"flex":1,"flexDirection":"column"}],[[[0,"history-text"]],{"fontSize":"12px","color":"#ffffff","marginBottom":"3px"}],[[[0,"history-action"]],{"fontSize":"10px","color":"#38a169"}],[[[0,"settings-modal"]],{"width":"100%","height":"100%","backgroundColor":"#cc000000","justifyContent":"center","alignItems":"center"}],[[[0,"commands-modal"]],{"width":"100%","height":"100%","backgroundColor":"#cc000000","justifyContent":"center","alignItems":"center"}],[[[0,"modal-content"]],{"width":"90%","height":"80%","backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"modal-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"20px"}],[[[0,"modal-title"]],{"fontSize":"18px","fontWeight":"bold","color":"#ffffff"}],[[[0,"close-btn"]],{"width":"30px","height":"30px","justifyContent":"center","alignItems":"center"}],[[[0,"close-text"]],{"fontSize":"20px","color":"#888888"}],[[[0,"settings-content"]],{"height":"400px"}],[[[0,"commands-content"]],{"height":"400px"}],[[[0,"setting-item"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"20px"}],[[[0,"setting-label"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"setting-switch"]],{"width":"50px","height":"30px"}],[[[0,"language-selector"]],{"display":"flex","gap":"10px"}],[[[0,"lang-btn"]],{"paddingTop":"8px","paddingRight":"15px","paddingBottom":"8px","paddingLeft":"15px","backgroundColor":"#333333","borderRadius":"6px","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"lang-btn"],[0,"active"]],{"backgroundColor":"#38a169","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169"}],[[[0,"lang-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"sensitivity-slider"]],{"width":"120px","height":"20px","marginRight":"10px"}],[[[0,"sensitivity-value"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"command-category"]],{"marginBottom":"20px"}],[[[0,"category-title"]],{"fontSize":"14px","fontWeight":"bold","color":"#38a169","marginBottom":"10px"}],[[[0,"category-commands"]],{"backgroundColor":"#333333","borderRadius":"8px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px"}],[[[0,"command-example"]],{"marginBottom":"5px"}],[[[0,"example-text"]],{"fontSize":"12px","color":"#ffffff"}]]
var $app_script$ = function __scriptModule__(module, exports, $app_require$) {	"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _system = _interopRequireDefault($app_require$("@app-module/system.router"));
var _system2 = _interopRequireDefault($app_require$("@app-module/system.vibrator"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
var _default = exports.default = {
  private: {
    isListening: false,
    statusText: '点击开始语音识别',
    instructionText: '说出您的指令',
    recognitionText: '',
    confidence: 0,
    showHistory: false,
    showSettingsModal: false,
    showCommandsModal: false,
    // 设置项
    wakeWordEnabled: true,
    continuousMode: false,
    noiseFilter: true,
    language: 'zh',
    sensitivity: 5,
    // 快捷指令
    quickCommands: [{
      icon: '💡',
      text: '开灯',
      command: 'turn_on_light'
    }, {
      icon: '🌡️',
      text: '调温度',
      command: 'set_temperature'
    }, {
      icon: '🎵',
      text: '播放音乐',
      command: 'play_music'
    }, {
      icon: '🔒',
      text: '锁门',
      command: 'lock_door'
    }, {
      icon: '📺',
      text: '开电视',
      command: 'turn_on_tv'
    }, {
      icon: '🌙',
      text: '睡眠模式',
      command: 'sleep_mode'
    }],
    // 语音历史
    voiceHistory: [],
    // 指令分类
    commandCategories: [{
      category: '灯光控制',
      commands: ['打开客厅灯', '关闭卧室灯', '调亮一点', '调暗一点']
    }, {
      category: '空调控制',
      commands: ['打开空调', '关闭空调', '调到26度', '制冷模式']
    }, {
      category: '窗帘控制',
      commands: ['打开窗帘', '关闭窗帘', '窗帘开一半']
    }, {
      category: '场景模式',
      commands: ['回家模式', '离家模式', '睡眠模式', '观影模式']
    }],
    // 语音识别相关
    speechRecognizer: null,
    recognitionTimer: null
  },
  onInit() {
    this.initSpeechRecognition();
    this.loadSettings();
  },
  onDestroy() {
    this.stopListening();
  },
  goBack() {
    _system.default.back();
  },
  initSpeechRecognition() {
    // 语音识别功能暂不可用，使用模拟模式
    console.log('语音识别功能暂不可用，使用模拟模式');
    this.speechRecognizer = null;
  },
  toggleListening() {
    if (this.isListening) {
      this.stopListening();
    } else {
      this.startListening();
    }
  },
  startListening() {
    try {
      this.isListening = true;
      this.statusText = '正在监听...';
      this.instructionText = '请说出您的指令';
      this.recognitionText = '';

      // 震动反馈
      _system2.default.vibrate({
        mode: 'short'
      });

      // 开始语音识别
      if (this.speechRecognizer) {
        this.speechRecognizer.start();
      } else {
        // 模拟语音识别
        this.simulateRecognition();
      }

      // 设置超时
      this.recognitionTimer = setTimeout(() => {
        this.stopListening();
      }, 10000); // 10秒超时
    } catch (error) {
      console.log('开始语音识别失败:', error);
      this.stopListening();
    }
  },
  stopListening() {
    this.isListening = false;
    this.statusText = '点击开始语音识别';
    this.instructionText = '说出您的指令';
    if (this.speechRecognizer) {
      this.speechRecognizer.stop();
    }
    if (this.recognitionTimer) {
      clearTimeout(this.recognitionTimer);
      this.recognitionTimer = null;
    }
  },
  onSpeechResult(event) {
    const result = event.results[event.resultIndex];
    const transcript = result[0].transcript;
    const confidence = Math.round(result[0].confidence * 100);
    this.recognitionText = transcript;
    this.confidence = confidence;
    if (result.isFinal) {
      this.processVoiceCommand(transcript);
      this.addToHistory(transcript);
    }
  },
  onSpeechError(event) {
    console.log('语音识别错误:', event.error);
    this.statusText = '识别失败，请重试';
    this.stopListening();
  },
  onSpeechEnd() {
    this.stopListening();
  },
  simulateRecognition() {
    // 模拟语音识别过程
    const mockCommands = ['打开客厅灯', '关闭空调', '调到25度', '打开窗帘', '睡眠模式'];
    setTimeout(() => {
      if (this.isListening) {
        const randomCommand = mockCommands[Math.floor(Math.random() * mockCommands.length)];
        this.recognitionText = randomCommand;
        this.confidence = Math.floor(Math.random() * 20) + 80; // 80-100%

        this.processVoiceCommand(randomCommand);
        this.addToHistory(randomCommand);
        this.stopListening();
      }
    }, 2000);
  },
  processVoiceCommand(command) {
    // 处理语音指令
    console.log('处理语音指令:', command);

    // 这里应该调用设备控制器
    // deviceController.processVoiceCommand(command)

    // 震动反馈
    _system2.default.vibrate({
      mode: 'short'
    });
  },
  executeQuickCommand(command) {
    this.recognitionText = command.text;
    this.confidence = 100;
    this.processVoiceCommand(command.command);
    this.addToHistory(command.text);

    // 震动反馈
    _system2.default.vibrate({
      mode: 'short'
    });
  },
  addToHistory(text) {
    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    this.voiceHistory.unshift({
      time: timeStr,
      text: text,
      action: '已执行'
    });

    // 限制历史记录数量
    if (this.voiceHistory.length > 20) {
      this.voiceHistory = this.voiceHistory.slice(0, 20);
    }
  },
  clearResult() {
    this.recognitionText = '';
    this.confidence = 0;
  },
  clearHistory() {
    this.voiceHistory = [];
  },
  showSettings() {
    this.showSettingsModal = true;
  },
  hideSettings() {
    this.showSettingsModal = false;
    this.saveSettings();
  },
  showCommands() {
    this.showCommandsModal = true;
  },
  hideCommands() {
    this.showCommandsModal = false;
  },
  toggleWakeWord(e) {
    this.wakeWordEnabled = e.checked;
  },
  toggleContinuous(e) {
    this.continuousMode = e.checked;
    this.initSpeechRecognition(); // 重新初始化
  },
  toggleNoiseFilter(e) {
    this.noiseFilter = e.checked;
  },
  setLanguage(lang) {
    this.language = lang;
    this.initSpeechRecognition(); // 重新初始化
  },
  setSensitivity(e) {
    this.sensitivity = e.progress;
  },
  saveSettings() {
    const settings = {
      wakeWordEnabled: this.wakeWordEnabled,
      continuousMode: this.continuousMode,
      noiseFilter: this.noiseFilter,
      language: this.language,
      sensitivity: this.sensitivity
    };
    console.log('保存语音设置:', settings);
  },
  loadSettings() {
    // 从本地存储加载设置
    console.log('加载语音设置');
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
"__opts__":{"classList":["voice-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-btn"],
"events":{"click":function(evt) { return _vm_.goBack(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["back-icon"],
"value":"‹"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["title"],
"value":"语音控制"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-btn"],
"events":{"click":function(evt) { return _vm_.showSettings(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["settings-icon"],
"value":"⚙"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["voice-status"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("status-circle " + (_vm_.isListening?"listening":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("mic-icon " + (_vm_.isListening?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["mic-text"],
"value":"🎤"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("pulse-ring " + (_vm_.isListening?"pulse":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-text"],
"value":function() { return _vm_.statusText }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["instruction-text"],
"value":function() { return _vm_.instructionText }}}, [])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.recognitionText); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["recognition-result"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["result-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-title"],
"value":"识别结果"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["confidence"],
"value":function() { return "置信度: " + (_vm_.confidence) + "%" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["result-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-text"],
"value":function() { return _vm_.recognitionText }}}, [])])])]
        }),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["control-buttons"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["main-control"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("control-btn " + (_vm_.isListening?"stop":"start"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.toggleListening(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["control-text"],
"value":function() { return _vm_.isListening?"\u505C\u6B62":"\u5F00\u59CB" }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["secondary-controls"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["small-btn"],
"events":{"click":function(evt) { return _vm_.clearResult(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["small-btn-text"],
"value":"清除"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["small-btn"],
"events":{"click":function(evt) { return _vm_.showCommands(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["small-btn-text"],
"value":"指令"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["quick-commands"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["commands-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["commands-title"],
"value":"常用指令"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["commands-grid"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.quickCommands },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["command-item"],
"events":{"click":function(evt) { return _vm_.executeQuickCommand($item, evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["command-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":function() { return $item.icon }}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["command-text"],
"value":function() { return $item.text }}}, [])])]
        })])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showHistory); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["history-title"],
"value":"识别历史"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["clear-history-btn"],
"events":{"click":function(evt) { return _vm_.clearHistory(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["clear-text"],
"value":"清空"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.voiceHistory },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-time"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":function() { return $item.time }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["history-text"],
"value":function() { return $item.text }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["history-action"],
"value":function() { return $item.action }}}, [])])])]
        })])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showSettingsModal); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-modal"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["modal-title"],
"value":"语音设置"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-btn"],
"events":{"click":function(evt) { return _vm_.hideSettings(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["close-text"],
"value":"×"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["settings-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"语音唤醒"}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.wakeWordEnabled },
"events":{"change":function(evt) { return _vm_.toggleWakeWord(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"连续识别"}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.continuousMode },
"events":{"change":function(evt) { return _vm_.toggleContinuous(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"噪音过滤"}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.noiseFilter },
"events":{"change":function(evt) { return _vm_.toggleNoiseFilter(evt) }}}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"识别语言"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["language-selector"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("lang-btn " + (_vm_.language==="zh"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setLanguage("zh", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["lang-text"],
"value":"中文"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("lang-btn " + (_vm_.language==="en"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setLanguage("en", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["lang-text"],
"value":"English"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"灵敏度"}}, []),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["sensitivity-slider"],
"min":"1",
"max":"10",
"value":function() { return _vm_.sensitivity },
"events":{"change":function(evt) { return _vm_.setSensitivity(evt) }}}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["sensitivity-value"],
"value":function() { return _vm_.sensitivity }}}, [])])])])])]
        }),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.showCommandsModal); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["commands-modal"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["modal-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["modal-title"],
"value":"语音指令"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["close-btn"],
"events":{"click":function(evt) { return _vm_.hideCommands(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["close-text"],
"value":"×"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["commands-content"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.commandCategories },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["command-category"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["category-title"],
"value":function() { return $item.category }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["category-commands"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return $item.commands },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["command-example"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["example-text"],
"value":function() { return "\"" + ($item) + "\"" }}}, [])])]
        })])])]
        })])])])]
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
//# sourceMappingURL=voice.js.map