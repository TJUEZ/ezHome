// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Mutex;
use tauri::State;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Device {
    id: String,
    name: String,
    device_type: String,
    status: bool,
    value: Option<f64>,
    last_updated: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct HealthData {
    sitting_time: u64,
    last_wash_hands: u64,
    step_count: u32,
    heart_rate: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct CommandLog {
    timestamp: u64,
    command_type: String,
    command: String,
    result: String,
}

type DeviceState = Mutex<HashMap<String, Device>>;
type HealthState = Mutex<HealthData>;
type CommandHistory = Mutex<Vec<CommandLog>>;

// 设备控制命令
#[tauri::command]
fn control_device(
    device_id: String,
    action: String,
    devices: State<DeviceState>,
    history: State<CommandHistory>,
) -> Result<String, String> {
    let mut devices_map = devices.lock().unwrap();
    let mut command_history = history.lock().unwrap();
    
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs();
    
    if let Some(device) = devices_map.get_mut(&device_id) {
        match action.as_str() {
            "toggle" => {
                device.status = !device.status;
                device.last_updated = timestamp;
                
                let result = format!("设备 {} 已{}", device.name, if device.status { "开启" } else { "关闭" });
                
                command_history.push(CommandLog {
                    timestamp,
                    command_type: "device_control".to_string(),
                    command: format!("toggle_{}", device_id),
                    result: result.clone(),
                });
                
                Ok(result)
            },
            "on" => {
                device.status = true;
                device.last_updated = timestamp;
                
                let result = format!("设备 {} 已开启", device.name);
                
                command_history.push(CommandLog {
                    timestamp,
                    command_type: "device_control".to_string(),
                    command: format!("on_{}", device_id),
                    result: result.clone(),
                });
                
                Ok(result)
            },
            "off" => {
                device.status = false;
                device.last_updated = timestamp;
                
                let result = format!("设备 {} 已关闭", device.name);
                
                command_history.push(CommandLog {
                    timestamp,
                    command_type: "device_control".to_string(),
                    command: format!("off_{}", device_id),
                    result: result.clone(),
                });
                
                Ok(result)
            },
            "set_value" => {
                // 这里可以扩展为设置具体数值，如音量、亮度等
                Ok(format!("设备 {} 数值已更新", device.name))
            },
            _ => Err("未知操作".to_string()),
        }
    } else {
        Err("设备未找到".to_string())
    }
}

// 获取所有设备状态
#[tauri::command]
fn get_devices(devices: State<DeviceState>) -> Vec<Device> {
    let devices_map = devices.lock().unwrap();
    devices_map.values().cloned().collect()
}

// 手势识别处理
#[tauri::command]
fn process_gesture(
    gesture_type: String,
    confidence: f64,
    devices: State<DeviceState>,
    history: State<CommandHistory>,
) -> Result<String, String> {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs();
    
    let result = match gesture_type.as_str() {
        "snap" => {
            // 响指 - 切换主灯
            let control_result = control_device(
                "1".to_string(),
                "toggle".to_string(),
                devices,
                history,
            );
            format!("手势识别: 响指 (置信度: {:.2}) - {}", confidence, control_result.unwrap_or("操作失败".to_string()))
        },
        "open_palm" => {
            // 张开手掌 - 开启所有设备
            let mut devices_map = devices.lock().unwrap();
            let mut count = 0;
            for (_, device) in devices_map.iter_mut() {
                if device.device_type != "sensor" {
                    device.status = true;
                    device.last_updated = timestamp;
                    count += 1;
                }
            }
            let mut command_history = history.lock().unwrap();
            let result = format!("手势识别: 张开手掌 (置信度: {:.2}) - 已开启{}个设备", confidence, count);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        },
        "fist" => {
            // 握拳 - 关闭所有设备
            let mut devices_map = devices.lock().unwrap();
            let mut count = 0;
            for (_, device) in devices_map.iter_mut() {
                if device.device_type != "sensor" {
                    device.status = false;
                    device.last_updated = timestamp;
                    count += 1;
                }
            }
            let mut command_history = history.lock().unwrap();
            let result = format!("手势识别: 握拳 (置信度: {:.2}) - 已关闭{}个设备", confidence, count);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        },
        "thumbs_up" => {
            // 竖拇指 - 切换音响
            let control_result = control_device(
                "3".to_string(),
                "toggle".to_string(),
                devices,
                history,
            );
            format!("手势识别: 竖拇指 (置信度: {:.2}) - {}", confidence, control_result.unwrap_or("操作失败".to_string()))
        },
        "peace" => {
            // V字手势 - 切换模式
            let mut command_history = history.lock().unwrap();
            let result = format!("手势识别: V字手势 (置信度: {:.2}) - 模式切换", confidence);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        },
        "nod" => {
            let mut command_history = history.lock().unwrap();
            let result = format!("手势识别: 点头确认 (置信度: {:.2}) - 操作已确认", confidence);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        },
        "shake" => {
            let mut command_history = history.lock().unwrap();
            let result = format!("手势识别: 摇头取消 (置信度: {:.2}) - 操作已取消", confidence);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        },
        "wave" => {
            let mut command_history = history.lock().unwrap();
            let result = format!("手势识别: 挥手 (置信度: {:.2}) - 健康提醒已重置", confidence);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        },
        _ => {
            let mut command_history = history.lock().unwrap();
            let result = format!("未识别的手势: {} (置信度: {:.2})", gesture_type, confidence);
            command_history.push(CommandLog {
                timestamp,
                command_type: "gesture".to_string(),
                command: format!("{}_{}_{}", gesture_type, confidence, timestamp),
                result: result.clone(),
            });
            result
        }
    };
    
    Ok(result)
}

// 语音命令处理
#[tauri::command]
fn process_voice_command(
    command: String,
    devices: State<DeviceState>,
    history: State<CommandHistory>,
) -> Result<String, String> {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs();
    
    // 解析设备名称和操作
    let device_id = if command.contains("客厅灯") {
        "1"
    } else if command.contains("卧室灯") {
        "2"
    } else if command.contains("音响") || command.contains("音乐") {
        "3"
    } else if command.contains("灯") {
        "1" // 默认为客厅灯
    } else {
        ""
    };
    
    let result = if !device_id.is_empty() {
        if command.contains("打开") || command.contains("开") {
            // 获取设备当前状态
            let devices_map = devices.lock().unwrap();
            if let Some(device) = devices_map.get(device_id) {
                if !device.status {
                    drop(devices_map); // 释放锁
                    control_device(
                        device_id.to_string(),
                        "on".to_string(),
                        devices,
                        history,
                    ).unwrap_or("语音控制失败".to_string())
                } else {
                    format!("{}已经是打开状态", device.name)
                }
            } else {
                "设备不存在".to_string()
            }
        } else if command.contains("关闭") || command.contains("关") {
            // 获取设备当前状态
            let devices_map = devices.lock().unwrap();
            if let Some(device) = devices_map.get(device_id) {
                if device.status {
                    drop(devices_map); // 释放锁
                    control_device(
                        device_id.to_string(),
                        "off".to_string(),
                        devices,
                        history,
                    ).unwrap_or("语音控制失败".to_string())
                } else {
                    format!("{}已经是关闭状态", device.name)
                }
            } else {
                "设备不存在".to_string()
            }
        } else if command.contains("播放") || command.contains("音乐") {
            control_device(
                device_id.to_string(),
                "toggle".to_string(),
                devices,
                history,
            ).unwrap_or("语音控制失败".to_string())
        } else {
            format!("无法识别对{}的操作指令", device_id)
        }
    } else {
        let mut command_history = history.lock().unwrap();
        let result = format!("语音指令未识别: {}", command);
        command_history.push(CommandLog {
            timestamp,
            command_type: "voice".to_string(),
            command: command.clone(),
            result: result.clone(),
        });
        result
    };
    
    Ok(result)
}

// 健康数据更新
#[tauri::command]
fn update_health_data(
    data_type: String,
    value: f64,
    health: State<HealthState>,
) -> Result<String, String> {
    let mut health_data = health.lock().unwrap();
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs();
    
    match data_type.as_str() {
        "sitting_time" => {
            health_data.sitting_time = value as u64;
            Ok("久坐时间已更新".to_string())
        },
        "wash_hands" => {
            health_data.last_wash_hands = timestamp;
            Ok("洗手时间已记录".to_string())
        },
        "steps" => {
            health_data.step_count = value as u32;
            Ok("步数已更新".to_string())
        },
        "heart_rate" => {
            health_data.heart_rate = Some(value as u32);
            Ok("心率已更新".to_string())
        },
        _ => Err("未知健康数据类型".to_string()),
    }
}

// 获取健康数据
#[tauri::command]
fn get_health_data(health: State<HealthState>) -> HealthData {
    health.lock().unwrap().clone()
}

// 获取命令历史
#[tauri::command]
fn get_command_history(history: State<CommandHistory>) -> Vec<CommandLog> {
    let command_history = history.lock().unwrap();
    command_history.iter().rev().take(10).cloned().collect()
}

// 模拟硬件通信 (STM32/ESP32)
#[tauri::command]
fn simulate_hardware_communication(
    device_type: String,
    command: String,
) -> Result<String, String> {
    // 模拟与 STM32/ESP32 的通信
    match device_type.as_str() {
        "stm32" => {
            Ok(format!("STM32 设备响应: 已执行命令 '{}'", command))
        },
        "esp32" => {
            Ok(format!("ESP32 设备响应: 已通过 WiFi 执行命令 '{}'", command))
        },
        "bluetooth" => {
            Ok(format!("蓝牙设备响应: 已通过蓝牙执行命令 '{}'", command))
        },
        _ => Err("未知设备类型".to_string()),
    }
}

// 系统状态检查
#[tauri::command]
fn get_system_status() -> HashMap<String, String> {
    let mut status = HashMap::new();
    status.insert("camera".to_string(), "已连接".to_string());
    status.insert("microphone".to_string(), "已连接".to_string());
    status.insert("bluetooth".to_string(), "已启用".to_string());
    status.insert("wifi".to_string(), "已连接".to_string());
    status.insert("gesture_recognition".to_string(), "运行中".to_string());
    status.insert("voice_recognition".to_string(), "运行中".to_string());
    status
}

fn main() {
    // 初始化设备状态
    let mut initial_devices = HashMap::new();
    initial_devices.insert(
        "1".to_string(),
        Device {
            id: "1".to_string(),
            name: "客厅灯".to_string(),
            device_type: "light".to_string(),
            status: false,
            value: None,
            last_updated: 0,
        },
    );
    initial_devices.insert(
        "2".to_string(),
        Device {
            id: "2".to_string(),
            name: "卧室灯".to_string(),
            device_type: "light".to_string(),
            status: false,
            value: None,
            last_updated: 0,
        },
    );
    initial_devices.insert(
        "3".to_string(),
        Device {
            id: "3".to_string(),
            name: "音响系统".to_string(),
            device_type: "media".to_string(),
            status: false,
            value: Some(50.0),
            last_updated: 0,
        },
    );
    initial_devices.insert(
        "4".to_string(),
        Device {
            id: "4".to_string(),
            name: "温度传感器".to_string(),
            device_type: "sensor".to_string(),
            status: true,
            value: Some(23.0),
            last_updated: 0,
        },
    );
    
    // 初始化健康数据
    let initial_health = HealthData {
        sitting_time: 0,
        last_wash_hands: SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_secs(),
        step_count: 0,
        heart_rate: Some(72),
    };
    
    tauri::Builder::default()
        .manage(DeviceState::new(initial_devices))
        .manage(HealthState::new(initial_health))
        .manage(CommandHistory::new(Vec::new()))
        .invoke_handler(tauri::generate_handler![
            control_device,
            get_devices,
            process_gesture,
            process_voice_command,
            update_health_data,
            get_health_data,
            get_command_history,
            simulate_hardware_communication,
            get_system_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}