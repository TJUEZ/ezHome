# Requirements Document

## Introduction

本功能旨在增强现有的 STM32 智能家居模拟器，通过左右双面板设计提供更直观的家电到 STM32 硬件映射体验。左侧为可交互的家庭平面图，用户可以自由添加家电设备；右侧实时显示对应的 STM32 硬件模块，包括 LED 灯、数码管等已连接在开发板上的组件。系统还支持自动生成和下载对应的 STM32 C 代码，以及保存家电布局配置。

## Requirements

### Requirement 1

**User Story:** 作为一个智能家居开发者，我希望能在左侧平面图中自由添加和布置家电设备，这样我就能直观地设计家庭布局

#### Acceptance Criteria

1. WHEN 用户点击"添加房间"按钮 THEN 系统 SHALL 允许用户在平面图中拖拽创建新房间
2. WHEN 用户在房间内点击"添加家电" THEN 系统 SHALL 显示家电类型选择菜单（灯光、空调、风扇、电视等）
3. WHEN 用户选择家电类型并放置 THEN 系统 SHALL 在指定位置创建家电图标并显示房间归属信息
4. WHEN 用户拖拽家电图标 THEN 系统 SHALL 实时更新家电位置并保持房间关联
5. WHEN 用户右键点击家电 THEN 系统 SHALL 显示编辑/删除选项菜单

### Requirement 2

**User Story:** 作为一个嵌入式开发者，我希望右侧能实时显示对应的 STM32 硬件模块，这样我就能理解家电如何映射到实际硬件

#### Acceptance Criteria

1. WHEN 用户在左侧添加灯光设备 THEN 右侧 SHALL 自动显示对应的 LED 组件（红、绿、蓝 LED 连接到指定 GPIO 引脚）
2. WHEN 用户添加空调设备 THEN 右侧 SHALL 显示 7 段数码管（温度显示）和状态 LED（制冷/制热指示灯）
3. WHEN 用户添加风扇设备 THEN 右侧 SHALL 显示电源 LED 和速度显示的 7 段数码管
4. WHEN 用户添加电视设备 THEN 右侧 SHALL 显示电源 LED 和信号 LED
5. WHEN 用户控制左侧家电状态 THEN 右侧对应硬件组件 SHALL 实时更新状态（LED 亮灭、数码管数值变化）

### Requirement 3

**User Story:** 作为一个 STM32 开发者，我希望能自动下载对应的 STM32 C 代码，这样我就能快速获得硬件控制的代码模板

#### Acceptance Criteria

1. WHEN 用户点击右侧 STM32 设备的"下载代码"按钮 THEN 系统 SHALL 生成对应的完整 C 代码文件
2. WHEN 生成代码时 THEN 代码 SHALL 包含 GPIO 初始化、MQTT 通信、设备控制逻辑
3. WHEN 代码生成完成 THEN 系统 SHALL 自动下载以"设备名\_设备 ID.c"命名的文件
4. WHEN 用户修改家电配置 THEN 对应的代码模板 SHALL 自动更新以反映新的硬件配置
5. WHEN 代码包含 MQTT 通信 THEN 代码 SHALL 包含设备状态发布和命令接收的完整实现

### Requirement 4

**User Story:** 作为一个用户，我希望能清楚地看到家电与房间的对应关系，这样我就能更好地管理家庭设备布局

#### Acceptance Criteria

1. WHEN 家电被添加到房间 THEN 家电图标 SHALL 显示所属房间名称标签
2. WHEN 用户查看右侧 STM32 设备 THEN 设备信息 SHALL 显示对应的房间名称和家电名称
3. WHEN 用户将家电拖拽到不同房间 THEN 系统 SHALL 自动更新房间归属关系
4. WHEN 房间被重命名 THEN 所有该房间内的家电和 STM32 设备 SHALL 自动更新房间信息显示
5. WHEN 用户删除房间 THEN 系统 SHALL 提示处理房间内家电的选项（移动到其他房间或删除）

### Requirement 5

**User Story:** 作为一个用户，我希望能保存和加载家电布局配置，这样我就不用每次重启都重新添加家电

#### Acceptance Criteria

1. WHEN 用户点击"保存布局"按钮 THEN 系统 SHALL 将当前家电布局保存到本地文件
2. WHEN 用户输入布局名称并保存 THEN 系统 SHALL 创建以该名称命名的布局配置文件
3. WHEN 用户点击"加载布局"按钮 THEN 系统 SHALL 显示所有已保存的布局列表
4. WHEN 用户选择并加载布局 THEN 系统 SHALL 恢复所有房间、家电位置和 STM32 设备配置
5. WHEN 系统启动时 THEN 系统 SHALL 自动加载最后保存的布局或提供默认空布局

### Requirement 6

**User Story:** 作为一个开发者，我希望 STM32 硬件可视化能准确反映真实的开发板连接状态，这样我就能更好地理解硬件实现

#### Acceptance Criteria

1. WHEN 显示 STM32 开发板 THEN 界面 SHALL 显示 NUCLEO-C031C6 开发板的真实引脚布局
2. WHEN 显示 LED 连接 THEN 系统 SHALL 用连线显示 LED 与对应 GPIO 引脚的连接关系
3. WHEN 显示 7 段数码管 THEN 系统 SHALL 显示数码管与 GPIO12-19 引脚的连接线
4. WHEN 用户悬停在硬件组件上 THEN 系统 SHALL 显示引脚号、功能说明和当前状态
5. WHEN 硬件组件状态改变 THEN 连接线 SHALL 通过颜色变化或动画效果显示信号传输

### Requirement 7

**User Story:** 作为一个用户，我希望界面操作流畅且响应迅速，这样我就能高效地进行家电布局设计

#### Acceptance Criteria

1. WHEN 用户拖拽家电或房间 THEN 界面 SHALL 在 100ms 内响应并显示拖拽效果
2. WHEN 添加新家电 THEN 右侧 STM32 设备 SHALL 在 200ms 内自动生成并显示
3. WHEN 用户控制家电状态 THEN 右侧硬件组件状态 SHALL 在 50ms 内同步更新
4. WHEN 保存或加载布局 THEN 操作 SHALL 在 1 秒内完成并显示成功提示
5. WHEN 系统处理大量家电（>20 个） THEN 界面响应时间 SHALL 保持在 200ms 以内
