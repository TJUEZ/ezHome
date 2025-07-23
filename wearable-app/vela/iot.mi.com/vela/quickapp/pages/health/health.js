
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

/*!************************************************!*\
  !*** ./src/pages/health/health.ux?uxType=page ***!
  \************************************************/
var $app_style$ = [[[[0,"health-page"]],{"width":"100%","height":"100%","backgroundColor":"#000000","color":"#ffffff","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"header"]],{"display":"flex","alignItems":"center","marginBottom":"30px"}],[[[0,"back-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"10px"}],[[[0,"back-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"title"]],{"fontSize":"20px","fontWeight":"bold","color":"#ffffff"}],[[[0,"health-overview"]],{"marginBottom":"30px"}],[[[0,"status-card"]],{"backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"status-title"]],{"fontSize":"16px","color":"#ffffff","marginBottom":"15px"}],[[[0,"status-info"]],{"display":"flex","justifyContent":"space-between"}],[[[0,"status-item"]],{"flexDirection":"column","alignItems":"center"}],[[[0,"status-label"]],{"fontSize":"12px","color":"#888888","marginBottom":"5px"}],[[[0,"status-value"]],{"fontSize":"18px","fontWeight":"bold","color":"#38a169"}],[[[0,"setting-section"]],{"marginBottom":"25px"}],[[[0,"section-header"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"15px"}],[[[0,"section-title"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff"}],[[[0,"setting-switch"]],{"width":"50px","height":"30px"}],[[[0,"setting-content"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px"}],[[[0,"setting-row"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"15px"}],[[[0,"setting-label"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"time-selector"]],{"display":"flex","gap":"8px"}],[[[0,"frequency-selector"]],{"display":"flex","gap":"8px"}],[[[0,"vibration-pattern"]],{"display":"flex","gap":"8px"}],[[[0,"time-btn"]],{"paddingTop":"8px","paddingRight":"12px","paddingBottom":"8px","paddingLeft":"12px","backgroundColor":"#333333","borderRadius":"6px","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"freq-btn"]],{"paddingTop":"8px","paddingRight":"12px","paddingBottom":"8px","paddingLeft":"12px","backgroundColor":"#333333","borderRadius":"6px","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"pattern-btn"]],{"paddingTop":"8px","paddingRight":"12px","paddingBottom":"8px","paddingLeft":"12px","backgroundColor":"#333333","borderRadius":"6px","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"time-btn"],[0,"active"]],{"backgroundColor":"#38a169","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169"}],[[[0,"freq-btn"],[0,"active"]],{"backgroundColor":"#38a169","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169"}],[[[0,"pattern-btn"],[0,"active"]],{"backgroundColor":"#38a169","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169"}],[[[0,"time-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"freq-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"pattern-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"vibration-slider"]],{"width":"120px","height":"20px"}],[[[0,"vibration-level"]],{"fontSize":"14px","color":"#ffffff","marginLeft":"10px"}],[[[0,"test-section"]],{"display":"flex","gap":"15px","marginBottom":"30px"}],[[[0,"test-btn"]],{"flex":1,"height":"40px","backgroundColor":"#dd6b20","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"test-text"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"history-section"]],{"marginTop":"20px"}],[[[0,"history-title"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff","marginBottom":"15px"}],[[[0,"reminder-list"]],{"maxHeight":"200px"}],[[[0,"reminder-item"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","paddingTop":"12px","paddingRight":"12px","paddingBottom":"12px","paddingLeft":"12px","backgroundColor":"#1a1a1a","borderRadius":"8px","marginBottom":"8px"}],[[[0,"reminder-info"]],{"flexDirection":"column"}],[[[0,"reminder-type"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"4px"}],[[[0,"reminder-time"]],{"fontSize":"12px","color":"#888888"}],[[[0,"reminder-status"]],{"fontSize":"12px","paddingTop":"4px","paddingRight":"8px","paddingBottom":"4px","paddingLeft":"8px","borderRadius":"4px"}],[[[0,"reminder-status"],[0,"completed"]],{"backgroundColor":"#38a169","color":"#ffffff"}],[[[0,"reminder-status"],[0,"pending"]],{"backgroundColor":"#dd6b20","color":"#ffffff"}]]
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
    sittingTime: 45,
    handWashCount: 3,
    sittingReminder: {
      enabled: true,
      interval: 60,
      vibrationLevel: 3
    },
    handWashReminder: {
      enabled: true,
      frequency: 'meal',
      pattern: 'short'
    },
    reminderHistory: [{
      type: 'sitting',
      time: '14:30',
      completed: true
    }, {
      type: 'handwash',
      time: '12:00',
      completed: true
    }, {
      type: 'sitting',
      time: '10:30',
      completed: false
    }],
    sittingTimer: null,
    handWashTimer: null
  },
  onInit() {
    this.startHealthMonitoring();
  },
  onDestroy() {
    this.stopHealthMonitoring();
  },
  goBack() {
    _system.default.back();
  },
  toggleSittingReminder(e) {
    this.sittingReminder.enabled = e.checked;
    if (e.checked) {
      this.startSittingMonitoring();
    } else {
      this.stopSittingMonitoring();
    }
  },
  setSittingInterval(interval) {
    this.sittingReminder.interval = interval;
    if (this.sittingReminder.enabled) {
      this.restartSittingMonitoring();
    }
  },
  setSittingVibration(e) {
    this.sittingReminder.vibrationLevel = e.progress;
  },
  toggleHandWashReminder(e) {
    this.handWashReminder.enabled = e.checked;
    if (e.checked) {
      this.startHandWashMonitoring();
    } else {
      this.stopHandWashMonitoring();
    }
  },
  setHandWashFrequency(frequency) {
    this.handWashReminder.frequency = frequency;
    if (this.handWashReminder.enabled) {
      this.restartHandWashMonitoring();
    }
  },
  setHandWashPattern(pattern) {
    this.handWashReminder.pattern = pattern;
  },
  startHealthMonitoring() {
    if (this.sittingReminder.enabled) {
      this.startSittingMonitoring();
    }
    if (this.handWashReminder.enabled) {
      this.startHandWashMonitoring();
    }
  },
  stopHealthMonitoring() {
    this.stopSittingMonitoring();
    this.stopHandWashMonitoring();
  },
  startSittingMonitoring() {
    this.stopSittingMonitoring();
    const intervalMs = this.sittingReminder.interval * 60 * 1000;
    this.sittingTimer = setInterval(() => {
      this.triggerSittingReminder();
    }, intervalMs);
  },
  stopSittingMonitoring() {
    if (this.sittingTimer) {
      clearInterval(this.sittingTimer);
      this.sittingTimer = null;
    }
  },
  restartSittingMonitoring() {
    this.stopSittingMonitoring();
    this.startSittingMonitoring();
  },
  startHandWashMonitoring() {
    this.stopHandWashMonitoring();
    const intervalMs = this.handWashReminder.frequency === 'hourly' ? 60 * 60 * 1000 : 4 * 60 * 60 * 1000;
    this.handWashTimer = setInterval(() => {
      this.triggerHandWashReminder();
    }, intervalMs);
  },
  stopHandWashMonitoring() {
    if (this.handWashTimer) {
      clearInterval(this.handWashTimer);
      this.handWashTimer = null;
    }
  },
  restartHandWashMonitoring() {
    this.stopHandWashMonitoring();
    this.startHandWashMonitoring();
  },
  triggerSittingReminder() {
    const vibrationPattern = this.getVibrationPattern('sitting');
    _system2.default.vibrate({
      mode: vibrationPattern
    });
    this.addReminderHistory('sitting');
    console.log('久坐提醒触发');
  },
  triggerHandWashReminder() {
    const vibrationPattern = this.getVibrationPattern('handwash');
    _system2.default.vibrate({
      mode: vibrationPattern
    });
    this.addReminderHistory('handwash');
    console.log('洗手提醒触发');
  },
  getVibrationPattern(type) {
    if (type === 'sitting') {
      const level = this.sittingReminder.vibrationLevel;
      return level * 200; // 震动时长与强度成正比
    } else {
      const pattern = this.handWashReminder.pattern;
      switch (pattern) {
        case 'short':
          return 200;
        case 'long':
          return 800;
        case 'pulse':
          return [200, 100, 200, 100, 200];
        default:
          return 200;
      }
    }
  },
  testSittingReminder() {
    this.triggerSittingReminder();
  },
  testHandWashReminder() {
    this.triggerHandWashReminder();
  },
  addReminderHistory(type) {
    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    this.reminderHistory.unshift({
      type: type,
      time: timeStr,
      completed: false
    });

    // 保持历史记录不超过10条
    if (this.reminderHistory.length > 10) {
      this.reminderHistory.pop();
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
"__opts__":{"classList":["health-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-btn"],
"events":{"click":function(evt) { return _vm_.goBack(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["back-icon"],
"value":"‹"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["title"],
"value":"健康监测"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["health-overview"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-title"],
"value":"今日状态"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-info"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":"久坐时间"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-value"],
"value":function() { return (_vm_.sittingTime) + "分钟" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-item"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-label"],
"value":"洗手次数"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-value"],
"value":function() { return (_vm_.handWashCount) + "次" }}}, [])])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"久坐提醒"}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.sittingReminder.enabled },
"events":{"change":function(evt) { return _vm_.toggleSittingReminder(evt) }}}}, [])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.sittingReminder.enabled); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"提醒间隔"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["time-selector"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("time-btn " + (_vm_.sittingReminder.interval===30?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setSittingInterval(30, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":"30分钟"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("time-btn " + (_vm_.sittingReminder.interval===60?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setSittingInterval(60, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":"60分钟"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("time-btn " + (_vm_.sittingReminder.interval===90?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setSittingInterval(90, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":"90分钟"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"震动强度"}}, []),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["vibration-slider"],
"min":"1",
"max":"5",
"value":function() { return _vm_.sittingReminder.vibrationLevel },
"events":{"change":function(evt) { return _vm_.setSittingVibration(evt) }}}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["vibration-level"],
"value":function() { return _vm_.sittingReminder.vibrationLevel }}}, [])])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"洗手提醒"}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["setting-switch"],
"checked":function() { return _vm_.handWashReminder.enabled },
"events":{"change":function(evt) { return _vm_.toggleHandWashReminder(evt) }}}}, [])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.handWashReminder.enabled); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-content"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"提醒频率"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["frequency-selector"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("freq-btn " + (_vm_.handWashReminder.frequency==="meal"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setHandWashFrequency("meal", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["freq-text"],
"value":"餐前餐后"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("freq-btn " + (_vm_.handWashReminder.frequency==="hourly"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setHandWashFrequency("hourly", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["freq-text"],
"value":"每小时"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["setting-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["setting-label"],
"value":"震动模式"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["vibration-pattern"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("pattern-btn " + (_vm_.handWashReminder.pattern==="short"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setHandWashPattern("short", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["pattern-text"],
"value":"短震"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("pattern-btn " + (_vm_.handWashReminder.pattern==="long"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setHandWashPattern("long", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["pattern-text"],
"value":"长震"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("pattern-btn " + (_vm_.handWashReminder.pattern==="pulse"?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setHandWashPattern("pulse", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["pattern-text"],
"value":"脉冲"}}, [])])])])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-btn"],
"events":{"click":function(evt) { return _vm_.testSittingReminder(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["test-text"],
"value":"测试久坐提醒"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-btn"],
"events":{"click":function(evt) { return _vm_.testHandWashReminder(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["test-text"],
"value":"测试洗手提醒"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["history-section"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["history-title"],
"value":"今日提醒记录"}}, []),
aiot.__ce__("list", {"__vm__":_vm_,
"__opts__":{"classList":["reminder-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.reminderHistory },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("list-item", {"__vm__":_vm_,
"__opts__":{"type":"default",
"classList":["reminder-item"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["reminder-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["reminder-type"],
"value":function() { return $item.type==="sitting"?"\u4E45\u5750\u63D0\u9192":"\u6D17\u624B\u63D0\u9192" }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["reminder-time"],
"value":function() { return $item.time }}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("reminder-status " + ($item.completed?"completed":"pending"))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"value":function() { return $item.completed?"\u5DF2\u5B8C\u6210":"\u5F85\u5904\u7406" }}}, [])])]
        })])])])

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
//# sourceMappingURL=health.js.map