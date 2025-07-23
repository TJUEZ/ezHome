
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

/*!********************************************************!*\
  !*** ./src/pages/multimodal/multimodal.ux?uxType=page ***!
  \********************************************************/
var $app_style$ = [[[[0,"multimodal-page"]],{"width":"100%","height":"100%","backgroundColor":"#000000","color":"#ffffff","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"header"]],{"display":"flex","alignItems":"center","marginBottom":"30px"}],[[[0,"back-btn"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"10px"}],[[[0,"back-icon"]],{"fontSize":"24px","color":"#ffffff"}],[[[0,"title"]],{"fontSize":"20px","fontWeight":"bold","color":"#ffffff"}],[[[0,"status-overview"]],{"marginBottom":"30px"}],[[[0,"status-card"]],{"backgroundColor":"#1a1a1a","borderRadius":"12px","paddingTop":"20px","paddingRight":"20px","paddingBottom":"20px","paddingLeft":"20px"}],[[[0,"status-title"]],{"fontSize":"16px","color":"#ffffff","marginBottom":"15px"}],[[[0,"active-inputs"]],{"display":"flex","justifyContent":"space-around"}],[[[0,"input-indicator"]],{"flexDirection":"column","alignItems":"center","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px","borderRadius":"8px","backgroundColor":"#333333"}],[[[0,"input-indicator"],[0,"active"]],{"backgroundColor":"#38a169"}],[[[0,"input-icon"]],{"fontSize":"20px","marginBottom":"5px"}],[[[0,"input-label"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"priority-section"]],{"marginBottom":"30px"}],[[[0,"conflict-section"]],{"marginBottom":"30px"}],[[[0,"advanced-section"]],{"marginBottom":"30px"}],[[[0,"test-section"]],{"marginBottom":"30px"}],[[[0,"section-header"]],{"marginBottom":"15px"}],[[[0,"section-title"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff","marginBottom":"5px"}],[[[0,"section-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"priority-list"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px"}],[[[0,"priority-item"]],{"display":"flex","alignItems":"center","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#333333","borderRadius":"8px","marginBottom":"10px"}],[[[0,"priority-number"]],{"width":"30px","height":"30px","backgroundColor":"#38a169","borderRadius":"15px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"number-text"]],{"fontSize":"14px","fontWeight":"bold","color":"#ffffff"}],[[[0,"priority-content"]],{"flex":1,"display":"flex","alignItems":"center"}],[[[0,"priority-icon"]],{"fontSize":"18px","marginRight":"10px"}],[[[0,"priority-info"]],{"flexDirection":"column"}],[[[0,"priority-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"priority-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"drag-handle"]],{"width":"30px","height":"30px","justifyContent":"center","alignItems":"center"}],[[[0,"handle-icon"]],{"fontSize":"16px","color":"#888888"}],[[[0,"strategy-options"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"10px","paddingRight":"10px","paddingBottom":"10px","paddingLeft":"10px"}],[[[0,"strategy-item"]],{"display":"flex","alignItems":"center","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px","backgroundColor":"#333333","borderRadius":"8px","marginBottom":"10px","borderTopColor":"transparent","borderRightColor":"transparent","borderBottomColor":"transparent","borderLeftColor":"transparent","borderStyle":"solid","borderTopWidth":"2px","borderRightWidth":"2px","borderBottomWidth":"2px","borderLeftWidth":"2px"}],[[[0,"strategy-item"],[0,"selected"]],{"borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169","backgroundColor":"#2d5a3d"}],[[[0,"strategy-icon"]],{"width":"40px","height":"40px","justifyContent":"center","alignItems":"center","marginRight":"15px"}],[[[0,"icon-text"]],{"fontSize":"20px"}],[[[0,"strategy-content"]],{"flex":1,"flexDirection":"column"}],[[[0,"strategy-name"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"3px"}],[[[0,"strategy-desc"]],{"fontSize":"12px","color":"#888888"}],[[[0,"advanced-options"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px"}],[[[0,"option-row"]],{"display":"flex","justifyContent":"space-between","alignItems":"center","marginBottom":"15px"}],[[[0,"option-label"]],{"fontSize":"14px","color":"#ffffff"}],[[[0,"time-selector"]],{"display":"flex","gap":"8px"}],[[[0,"time-btn"]],{"paddingTop":"8px","paddingRight":"12px","paddingBottom":"8px","paddingLeft":"12px","backgroundColor":"#333333","borderRadius":"6px","borderTopColor":"#555555","borderRightColor":"#555555","borderBottomColor":"#555555","borderLeftColor":"#555555","borderStyle":"solid","borderTopWidth":"1px","borderRightWidth":"1px","borderBottomWidth":"1px","borderLeftWidth":"1px"}],[[[0,"time-btn"],[0,"active"]],{"backgroundColor":"#38a169","borderTopColor":"#38a169","borderRightColor":"#38a169","borderBottomColor":"#38a169","borderLeftColor":"#38a169"}],[[[0,"time-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"delay-slider"]],{"width":"120px","height":"20px"}],[[[0,"delay-value"]],{"fontSize":"12px","color":"#ffffff","marginLeft":"10px"}],[[[0,"debug-switch"]],{"width":"50px","height":"30px"}],[[[0,"test-buttons"]],{"display":"flex","gap":"10px","marginBottom":"15px"}],[[[0,"test-btn"]],{"flex":1,"height":"40px","backgroundColor":"#dd6b20","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"test-text"]],{"fontSize":"12px","color":"#ffffff"}],[[[0,"test-result"]],{"backgroundColor":"#1a1a1a","borderRadius":"8px","paddingTop":"15px","paddingRight":"15px","paddingBottom":"15px","paddingLeft":"15px"}],[[[0,"result-title"]],{"fontSize":"14px","color":"#ffffff","marginBottom":"5px"}],[[[0,"result-text"]],{"fontSize":"12px","color":"#38a169"}],[[[0,"save-section"]],{"marginTop":"30px"}],[[[0,"save-btn"]],{"width":"100%","height":"50px","backgroundColor":"#38a169","borderRadius":"8px","justifyContent":"center","alignItems":"center"}],[[[0,"save-text"]],{"fontSize":"16px","fontWeight":"bold","color":"#ffffff"}]]
var $app_script$ = function __scriptModule__(module, exports, $app_require$) {	"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _system = _interopRequireDefault($app_require$("@app-module/system.router"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
var _default = exports.default = {
  private: {
    voiceActive: false,
    gestureActive: true,
    motionActive: false,
    priorityOrder: [{
      id: 'voice',
      name: '语音输入',
      icon: '🎤',
      description: '语音识别和自然语言处理'
    }, {
      id: 'gesture',
      name: '手势识别',
      icon: '👋',
      description: '手部动作和响指识别'
    }, {
      id: 'motion',
      name: '动作检测',
      icon: '📱',
      description: '头部动作和设备运动'
    }],
    conflictStrategy: 'priority',
    conflictWindow: 1000,
    confirmationDelay: 200,
    debugMode: false,
    testResult: '',
    draggedIndex: -1
  },
  onInit() {
    this.loadSettings();
  },
  goBack() {
    _system.default.back();
  },
  startDrag(index) {
    this.draggedIndex = index;
  },
  allowDrop(event) {
    event.preventDefault();
  },
  dropItem(targetIndex) {
    if (this.draggedIndex >= 0 && this.draggedIndex !== targetIndex) {
      const draggedItem = this.priorityOrder[this.draggedIndex];

      // 移除拖拽的项目
      this.priorityOrder.splice(this.draggedIndex, 1);

      // 插入到新位置
      this.priorityOrder.splice(targetIndex, 0, draggedItem);
      console.log('优先级调整:', this.priorityOrder.map(item => item.name));
    }
    this.draggedIndex = -1;
  },
  setConflictStrategy(strategy) {
    this.conflictStrategy = strategy;
    console.log('冲突解决策略设置为:', strategy);
  },
  setConflictWindow(window) {
    this.conflictWindow = window;
    console.log('冲突检测窗口设置为:', window + 'ms');
  },
  setConfirmationDelay(e) {
    this.confirmationDelay = e.progress;
  },
  toggleDebugMode(e) {
    this.debugMode = e.checked;
    console.log('调试模式:', e.checked ? '开启' : '关闭');
  },
  simulateConflict(type) {
    let result = '';
    switch (type) {
      case 'voice_gesture':
        result = this.resolveConflict(['voice', 'gesture']);
        break;
      case 'gesture_motion':
        result = this.resolveConflict(['gesture', 'motion']);
        break;
      case 'all':
        result = this.resolveConflict(['voice', 'gesture', 'motion']);
        break;
    }
    this.testResult = result;

    // 3秒后清除测试结果
    setTimeout(() => {
      this.testResult = '';
    }, 3000);
  },
  resolveConflict(inputs) {
    const strategy = this.conflictStrategy;
    switch (strategy) {
      case 'priority':
        // 按优先级顺序找到最高优先级的输入
        for (let item of this.priorityOrder) {
          if (inputs.includes(item.id)) {
            return `优先级模式: 执行${item.name}指令`;
          }
        }
        break;
      case 'latest':
        // 模拟最新输入（这里随机选择一个）
        const latestInput = inputs[inputs.length - 1];
        const latestItem = this.priorityOrder.find(item => item.id === latestInput);
        return `最新输入模式: 执行${latestItem.name}指令`;
      case 'combine':
        // 组合模式
        const combinedNames = inputs.map(id => {
          const item = this.priorityOrder.find(item => item.id === id);
          return item.name;
        }).join('+');
        return `组合模式: 执行${combinedNames}复合指令`;
    }
    return '冲突解决失败';
  },
  saveSettings() {
    const settings = {
      priorityOrder: this.priorityOrder,
      conflictStrategy: this.conflictStrategy,
      conflictWindow: this.conflictWindow,
      confirmationDelay: this.confirmationDelay,
      debugMode: this.debugMode
    };

    // 这里应该保存到本地存储或发送到服务器
    console.log('保存多模态设置:', settings);

    // 显示保存成功提示
    this.showSaveSuccess();
  },
  showSaveSuccess() {
    // 简单的成功提示实现
    console.log('设置保存成功');
  },
  loadSettings() {
    // 这里应该从本地存储或服务器加载设置
    console.log('加载多模态设置');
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
"__opts__":{"classList":["multimodal-page"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["header"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["back-btn"],
"events":{"click":function(evt) { return _vm_.goBack(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["back-icon"],
"value":"‹"}}, [])]),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["title"],
"value":"多模态管理"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-overview"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["status-card"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["status-title"],
"value":"当前输入状态"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["active-inputs"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("input-indicator " + (_vm_.voiceActive?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-icon"],
"value":"🎤"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-label"],
"value":"语音"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("input-indicator " + (_vm_.gestureActive?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-icon"],
"value":"👋"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-label"],
"value":"手势"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("input-indicator " + (_vm_.motionActive?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        }}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-icon"],
"value":"📱"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["input-label"],
"value":"动作"}}, [])])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["priority-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"输入优先级"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-desc"],
"value":"拖拽调整优先级顺序"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["priority-list"]}}, [aiot.__cf__({"__vm__":_vm_,
"__opts__":{"exp":function() { return _vm_.priorityOrder },
"key":"$idx",
"value":"$item"}}, function($idx, $item, ){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["priority-item"],
"events":{"click":function(evt) { return _vm_.selectPriorityItem($idx, evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["priority-number"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["number-text"],
"value":function() { return $idx+1 }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["priority-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["priority-icon"],
"value":function() { return $item.icon }}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["priority-info"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["priority-name"],
"value":function() { return $item.name }}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["priority-desc"],
"value":function() { return $item.description }}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["drag-handle"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["handle-icon"],
"value":"≡"}}, [])])])]
        })])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["conflict-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"冲突解决策略"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-desc"],
"value":"多种输入同时触发时的处理方式"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-options"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("strategy-item " + (_vm_.conflictStrategy==="priority"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setConflictStrategy("priority", evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🏆"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-name"],
"value":"优先级模式"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-desc"],
"value":"按设定优先级执行最高优先级输入"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("strategy-item " + (_vm_.conflictStrategy==="latest"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setConflictStrategy("latest", evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"⏰"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-name"],
"value":"最新输入模式"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-desc"],
"value":"执行最后触发的输入指令"}}, [])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("strategy-item " + (_vm_.conflictStrategy==="combine"?"selected":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setConflictStrategy("combine", evt) }}}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-icon"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["icon-text"],
"value":"🔗"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-content"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-name"],
"value":"组合模式"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["strategy-desc"],
"value":"尝试组合多种输入形成复合指令"}}, [])])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["advanced-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"高级设置"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["advanced-options"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["option-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["option-label"],
"value":"冲突检测窗口"}}, []),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["time-selector"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("time-btn " + (_vm_.conflictWindow===500?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setConflictWindow(500, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":"0.5秒"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("time-btn " + (_vm_.conflictWindow===1000?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setConflictWindow(1000, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":"1秒"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":function() { 
          const $classValue$ = ("time-btn " + (_vm_.conflictWindow===2000?"active":""))
          if(typeof $classValue$ === 'string'){
            return $classValue$.split(' ').map(item=>item.trim()).filter(Boolean)
          }
          return $classValue$;
        },
"events":{"click":function(evt) { return _vm_.setConflictWindow(2000, evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["time-text"],
"value":"2秒"}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["option-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["option-label"],
"value":"输入确认延迟"}}, []),
aiot.__ce__("slider", {"__vm__":_vm_,
"__opts__":{"classList":["delay-slider"],
"min":"0",
"max":"1000",
"value":function() { return _vm_.confirmationDelay },
"events":{"change":function(evt) { return _vm_.setConfirmationDelay(evt) }}}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["delay-value"],
"value":function() { return (_vm_.confirmationDelay) + "ms" }}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["option-row"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["option-label"],
"value":"启用调试模式"}}, []),
aiot.__ce__("switch", {"__vm__":_vm_,
"__opts__":{"classList":["debug-switch"],
"checked":function() { return _vm_.debugMode },
"events":{"change":function(evt) { return _vm_.toggleDebugMode(evt) }}}}, [])])])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["section-header"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-title"],
"value":"冲突测试"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["section-desc"],
"value":"模拟多输入冲突场景"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-buttons"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-btn"],
"events":{"click":function(evt) { return _vm_.simulateConflict("voice_gesture", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["test-text"],
"value":"语音+手势"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-btn"],
"events":{"click":function(evt) { return _vm_.simulateConflict("gesture_motion", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["test-text"],
"value":"手势+动作"}}, [])]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-btn"],
"events":{"click":function(evt) { return _vm_.simulateConflict("all", evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["test-text"],
"value":"全部冲突"}}, [])])]),
aiot.__ci__({"__vm__":_vm_,
"__opts__":{"shown":function(){ return (_vm_.testResult); }}}, function(){
          return [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["test-result"]}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-title"],
"value":"测试结果:"}}, []),
aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["result-text"],
"value":function() { return _vm_.testResult }}}, [])])]
        })]),
aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["save-section"]}}, [aiot.__ce__("div", {"__vm__":_vm_,
"__opts__":{"classList":["save-btn"],
"events":{"click":function(evt) { return _vm_.saveSettings(evt) }}}}, [aiot.__ce__("text", {"__vm__":_vm_,
"__opts__":{"classList":["save-text"],
"value":"保存设置"}}, [])])])])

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
//# sourceMappingURL=multimodal.js.map