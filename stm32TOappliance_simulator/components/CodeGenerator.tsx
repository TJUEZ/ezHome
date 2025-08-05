import React, { useState, useEffect } from 'react';
import { Download, Copy, Code, FileText } from 'lucide-react';

interface Device {
  id: string;
  type: 'light' | 'air_conditioner' | 'fan' | 'tv' | 'sensor' | 'door' | 'window' | 'camera' | 'outlet';
  name: string;
  roomId: string;
  x: number;
  y: number;
  status: 'on' | 'off';
  properties?: {
    temperature?: number;
    [key: string]: any;
  };
}

interface Room {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

interface CodeGeneratorProps {
  devices: Device[];
  rooms: Room[];
}

type CodeFileType = 'main' | 'config' | 'mqtt' | 'device' | 'makefile';

interface CodeFile {
  name: string;
  type: CodeFileType;
  content: string;
  description: string;
}

const STM32_PINS = {
  light: ['PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PA6', 'PA7'],
  air_conditioner: ['PB0', 'PB1', 'PB2', 'PB3', 'PB4', 'PB5'],
  fan: ['PB6', 'PB7', 'PB8', 'PB9', 'PB10', 'PB11'],
  tv: ['PC0', 'PC1', 'PC2', 'PC3'],
  sensor: ['PC4', 'PC5', 'PC6', 'PC7'],
};

export const CodeGenerator: React.FC<CodeGeneratorProps> = ({
  devices,
  rooms,
}) => {
  const [selectedFile, setSelectedFile] = useState<CodeFileType>('main');
  const [codeFiles, setCodeFiles] = useState<CodeFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    generateCodeFiles();
  }, [devices, rooms]);

  const generateCodeFiles = () => {
    setIsGenerating(true);

    const files: CodeFile[] = [
      {
        name: 'main.c',
        type: 'main',
        content: generateMainCode(),
        description: '主程序文件，包含初始化和主循环',
      },
      {
        name: 'device_config.h',
        type: 'config',
        content: generateConfigHeader(),
        description: '设备配置头文件，定义引脚和设备映射',
      },
      {
        name: 'mqtt_handler.c',
        type: 'mqtt',
        content: generateMQTTCode(),
        description: 'MQTT通信处理模块',
      },
      {
        name: 'device_control.c',
        type: 'device',
        content: generateDeviceControlCode(),
        description: '设备控制逻辑实现',
      },
      {
        name: 'Makefile',
        type: 'makefile',
        content: generateMakefile(),
        description: '编译配置文件',
      },
    ];

    setCodeFiles(files);
    setIsGenerating(false);
  };

  const generateMainCode = () => {
    const deviceInits = devices
      .map((device, index) => {
        const pinCategory = device.type as keyof typeof STM32_PINS;
        const pins = STM32_PINS[pinCategory];
        const pin = pins[index % pins.length];
        return `  init_${device.type}_${device.id.replace(/[^a-zA-Z0-9]/g, '_')}(${pin}_PORT, ${pin}_PIN);`;
      })
      .join('\n');

    return `/*
 * STM32 Smart Home Control System
 * Generated automatically by STM32 Home Layout Mapper
 * Devices: ${devices.length}, Rooms: ${rooms.length}
 */

#include "stm32f4xx_hal.h"
#include "main.h"
#include "device_config.h"
#include "mqtt_handler.h"
#include "device_control.h"

/* Private variables */
UART_HandleTypeDef huart2;
TIM_HandleTypeDef htim2;

/* Function prototypes */
void SystemClock_Config(void);
static void MX_GPIO_Init(void);
static void MX_USART2_UART_Init(void);
static void MX_TIM2_Init(void);
void Error_Handler(void);

/**
 * @brief  The application entry point.
 * @retval int
 */
int main(void)
{
  /* MCU Configuration */
  HAL_Init();
  SystemClock_Config();
  
  /* Initialize all configured peripherals */
  MX_GPIO_Init();
  MX_USART2_UART_Init();
  MX_TIM2_Init();
  
  /* Initialize devices */
${deviceInits}
  
  /* Initialize MQTT */
  MQTT_Init();
  
  /* Start timer for periodic tasks */
  HAL_TIM_Base_Start_IT(&htim2);
  
  printf("STM32 Smart Home System Started\\n");
  printf("Devices: ${devices.length}, Rooms: ${rooms.length}\\n");
  
  /* Infinite loop */
  while (1)
  {
    /* Process MQTT messages */
    MQTT_Process();
    
    /* Update device status */
    Device_UpdateStatus();
    
    /* Small delay */
    HAL_Delay(100);
  }
}

/**
 * @brief System Clock Configuration
 * @retval None
 */
void SystemClock_Config(void)
{
  RCC_OscInitTypeDef RCC_OscInitStruct = {0};
  RCC_ClkInitTypeDef RCC_ClkInitStruct = {0};

  __HAL_RCC_PWR_CLK_ENABLE();
  __HAL_PWR_VOLTAGESCALING_CONFIG(PWR_REGULATOR_VOLTAGE_SCALE1);

  RCC_OscInitStruct.OscillatorType = RCC_OSCILLATORTYPE_HSI;
  RCC_OscInitStruct.HSIState = RCC_HSI_ON;
  RCC_OscInitStruct.HSICalibrationValue = RCC_HSICALIBRATION_DEFAULT;
  RCC_OscInitStruct.PLL.PLLState = RCC_PLL_ON;
  RCC_OscInitStruct.PLL.PLLSource = RCC_PLLSOURCE_HSI;
  RCC_OscInitStruct.PLL.PLLM = 8;
  RCC_OscInitStruct.PLL.PLLN = 180;
  RCC_OscInitStruct.PLL.PLLP = RCC_PLLP_DIV2;
  RCC_OscInitStruct.PLL.PLLQ = 2;
  RCC_OscInitStruct.PLL.PLLR = 2;
  
  if (HAL_RCC_OscConfig(&RCC_OscInitStruct) != HAL_OK)
  {
    Error_Handler();
  }

  RCC_ClkInitStruct.ClockType = RCC_CLOCKTYPE_HCLK|RCC_CLOCKTYPE_SYSCLK
                              |RCC_CLOCKTYPE_PCLK1|RCC_CLOCKTYPE_PCLK2;
  RCC_ClkInitStruct.SYSCLKSource = RCC_SYSCLKSOURCE_PLLCLK;
  RCC_ClkInitStruct.AHBCLKDivider = RCC_SYSCLK_DIV1;
  RCC_ClkInitStruct.APB1CLKDivider = RCC_HCLK_DIV4;
  RCC_ClkInitStruct.APB2CLKDivider = RCC_HCLK_DIV2;

  if (HAL_RCC_ClockConfig(&RCC_ClkInitStruct, FLASH_LATENCY_5) != HAL_OK)
  {
    Error_Handler();
  }
}

/**
 * @brief GPIO Initialization Function
 * @param None
 * @retval None
 */
static void MX_GPIO_Init(void)
{
  GPIO_InitTypeDef GPIO_InitStruct = {0};

  /* GPIO Ports Clock Enable */
  __HAL_RCC_GPIOA_CLK_ENABLE();
  __HAL_RCC_GPIOB_CLK_ENABLE();
  __HAL_RCC_GPIOC_CLK_ENABLE();
  __HAL_RCC_GPIOD_CLK_ENABLE();

${devices
  .map((device, index) => {
    const pinCategory = device.type as keyof typeof STM32_PINS;
    const pins = STM32_PINS[pinCategory];
    const pin = pins[index % pins.length];
    return `  /* ${device.name} - ${pin} */
  GPIO_InitStruct.Pin = ${pin}_PIN;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(${pin}_PORT, &GPIO_InitStruct);`;
  })
  .join('\n\n')}
}

/**
 * @brief USART2 Initialization Function
 * @param None
 * @retval None
 */
static void MX_USART2_UART_Init(void)
{
  huart2.Instance = USART2;
  huart2.Init.BaudRate = 115200;
  huart2.Init.WordLength = UART_WORDLENGTH_8B;
  huart2.Init.StopBits = UART_STOPBITS_1;
  huart2.Init.Parity = UART_PARITY_NONE;
  huart2.Init.Mode = UART_MODE_TX_RX;
  huart2.Init.HwFlowCtl = UART_HWCONTROL_NONE;
  huart2.Init.OverSampling = UART_OVERSAMPLING_16;
  
  if (HAL_UART_Init(&huart2) != HAL_OK)
  {
    Error_Handler();
  }
}

/**
 * @brief TIM2 Initialization Function
 * @param None
 * @retval None
 */
static void MX_TIM2_Init(void)
{
  TIM_ClockConfigTypeDef sClockSourceConfig = {0};
  TIM_MasterConfigTypeDef sMasterConfig = {0};

  htim2.Instance = TIM2;
  htim2.Init.Prescaler = 8999;
  htim2.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim2.Init.Period = 9999;
  htim2.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim2.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_DISABLE;
  
  if (HAL_TIM_Base_Init(&htim2) != HAL_OK)
  {
    Error_Handler();
  }
}

/**
 * @brief  This function is executed in case of error occurrence.
 * @retval None
 */
void Error_Handler(void)
{
  __disable_irq();
  while (1)
  {
    /* Error handling */
  }
}

#ifdef  USE_FULL_ASSERT
void assert_failed(uint8_t *file, uint32_t line)
{
  /* User can add implementation to report the file name and line number */
}
#endif`;
  };

  const generateConfigHeader = () => {
    const pinDefines = devices
      .map((device, index) => {
        const pinCategory = device.type as keyof typeof STM32_PINS;
        const pins = STM32_PINS[pinCategory];
        const pin = pins[index % pins.length];
        const portLetter = pin.charAt(1);
        const pinNumber = pin.slice(2);

        return `/* ${device.name} (${rooms.find((r) => r.id === device.roomId)?.name || 'Unknown Room'}) */
#define ${pin}_PIN                   GPIO_PIN_${pinNumber}
#define ${pin}_PORT                  GPIO${portLetter}
#define ${device.id.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}_PIN    ${pin}_PIN
#define ${device.id.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}_PORT   ${pin}_PORT`;
      })
      .join('\n\n');

    return `/*
 * Device Configuration Header
 * Generated automatically by STM32 Home Layout Mapper
 */

#ifndef __DEVICE_CONFIG_H
#define __DEVICE_CONFIG_H

#include "stm32f4xx_hal.h"

/* Device Count */
#define TOTAL_DEVICES    ${devices.length}
#define TOTAL_ROOMS      ${rooms.length}

/* Pin Definitions */
${pinDefines}

/* Device Types */
typedef enum {
  DEVICE_TYPE_LIGHT = 0,
  DEVICE_TYPE_AIR_CONDITIONER,
  DEVICE_TYPE_FAN,
  DEVICE_TYPE_TV,
  DEVICE_TYPE_SENSOR
} device_type_t;

/* Device Structure */
typedef struct {
  char id[32];
  char name[64];
  char room_id[32];
  device_type_t type;
  GPIO_TypeDef* port;
  uint16_t pin;
  uint8_t status;
} device_t;

/* Room Structure */
typedef struct {
  char id[32];
  char name[64];
  uint16_t device_count;
} room_t;

/* Global Variables */
extern device_t devices[TOTAL_DEVICES];
extern room_t rooms[TOTAL_ROOMS];

/* Function Prototypes */
void Device_Config_Init(void);
device_t* Device_FindById(const char* id);
room_t* Room_FindById(const char* id);

#endif /* __DEVICE_CONFIG_H */`;
  };

  const generateMQTTCode = () => {
    return `/*
 * MQTT Handler Implementation
 * Handles MQTT communication for smart home devices
 */

#include "mqtt_handler.h"
#include "device_config.h"
#include "device_control.h"
#include <string.h>
#include <stdio.h>

/* MQTT Configuration */
#define MQTT_BROKER_HOST    "broker.emqx.io"
#define MQTT_BROKER_PORT    1883
#define MQTT_CLIENT_ID      "stm32_smart_home"
#define MQTT_KEEPALIVE      60

/* Topic Templates */
#define TOPIC_COMMAND       "smart_home/%s/%s/command"
#define TOPIC_STATUS        "smart_home/%s/%s/status"
#define TOPIC_CONFIG        "smart_home/%s/%s/config"

/* Private Variables */
static uint8_t mqtt_connected = 0;
static char mqtt_buffer[512];

/**
 * @brief Initialize MQTT client
 * @retval HAL_StatusTypeDef
 */
HAL_StatusTypeDef MQTT_Init(void)
{
  printf("Initializing MQTT client...\\n");
  
  /* TODO: Initialize WiFi module */
  /* TODO: Connect to MQTT broker */
  
  mqtt_connected = 1;
  printf("MQTT client initialized successfully\\n");
  
  return HAL_OK;
}

/**
 * @brief Process MQTT messages
 * @retval None
 */
void MQTT_Process(void)
{
  if (!mqtt_connected) {
    return;
  }
  
  /* TODO: Check for incoming messages */
  /* TODO: Process command messages */
  
  static uint32_t last_status_update = 0;
  uint32_t current_time = HAL_GetTick();
  
  /* Send status updates every 30 seconds */
  if (current_time - last_status_update > 30000) {
    MQTT_PublishDeviceStatus();
    last_status_update = current_time;
  }
}

/**
 * @brief Handle incoming MQTT command
 * @param topic: MQTT topic
 * @param payload: Message payload
 * @retval None
 */
void MQTT_HandleCommand(const char* topic, const char* payload)
{
  char room_id[32] = {0};
  char device_id[32] = {0};
  
  /* Parse topic to extract room_id and device_id */
  if (sscanf(topic, "smart_home/%31[^/]/%31[^/]/command", room_id, device_id) == 2) {
    printf("Command received - Room: %s, Device: %s, Payload: %s\\n", 
           room_id, device_id, payload);
    
    /* Find device and execute command */
    device_t* device = Device_FindById(device_id);
    if (device != NULL) {
      if (strcmp(payload, "on") == 0) {
        Device_TurnOn(device);
      } else if (strcmp(payload, "off") == 0) {
        Device_TurnOff(device);
      } else {
        printf("Unknown command: %s\\n", payload);
      }
    } else {
      printf("Device not found: %s\\n", device_id);
    }
  }
}

/**
 * @brief Publish device status to MQTT
 * @retval None
 */
void MQTT_PublishDeviceStatus(void)
{
  for (int i = 0; i < TOTAL_DEVICES; i++) {
    device_t* device = &devices[i];
    room_t* room = Room_FindById(device->room_id);
    
    if (room != NULL) {
      char topic[128];
      char payload[64];
      
      snprintf(topic, sizeof(topic), TOPIC_STATUS, room->name, device->id);
      snprintf(payload, sizeof(payload), "{\"status\":\"%s\",\"type\":\"%d\"}", 
               device->status ? "on" : "off", device->type);
      
      /* TODO: Publish to MQTT broker */
      printf("Publishing: %s -> %s\\n", topic, payload);
    }
  }
}

/**
 * @brief Subscribe to device command topics
 * @retval HAL_StatusTypeDef
 */
HAL_StatusTypeDef MQTT_SubscribeToCommands(void)
{
  for (int i = 0; i < TOTAL_DEVICES; i++) {
    device_t* device = &devices[i];
    room_t* room = Room_FindById(device->room_id);
    
    if (room != NULL) {
      char topic[128];
      snprintf(topic, sizeof(topic), TOPIC_COMMAND, room->name, device->id);
      
      /* TODO: Subscribe to MQTT topic */
      printf("Subscribing to: %s\\n", topic);
    }
  }
  
  return HAL_OK;
}

/**
 * @brief Check MQTT connection status
 * @retval uint8_t Connection status (1 = connected, 0 = disconnected)
 */
uint8_t MQTT_IsConnected(void)
{
  return mqtt_connected;
}`;
  };

  const generateDeviceControlCode = () => {
    return `/*
 * Device Control Implementation
 * Handles device-specific control logic
 */

#include "device_control.h"
#include "device_config.h"
#include <string.h>
#include <stdio.h>

/* Device and Room Arrays */
device_t devices[TOTAL_DEVICES] = {
${devices
  .map((device, index) => {
    const pinCategory = device.type as keyof typeof STM32_PINS;
    const pins = STM32_PINS[pinCategory];
    const pin = pins[index % pins.length];
    rooms.find((r) => r.id === device.roomId);

    return `  {
    .id = "${device.id}",
    .name = "${device.name}",
    .room_id = "${device.roomId}",
    .type = DEVICE_TYPE_${device.type.toUpperCase()},
    .port = ${pin}_PORT,
    .pin = ${pin}_PIN,
    .status = 0
  }`;
  })
  .join(',\n')}
};

room_t rooms[TOTAL_ROOMS] = {
${rooms
  .map((room) => {
    const deviceCount = devices.filter((d) => d.roomId === room.id).length;
    return `  {
    .id = "${room.id}",
    .name = "${room.name}",
    .device_count = ${deviceCount}
  }`;
  })
  .join(',\n')}
};

/**
 * @brief Initialize device configuration
 * @retval None
 */
void Device_Config_Init(void)
{
  printf("Initializing device configuration...\\n");
  printf("Total devices: %d\\n", TOTAL_DEVICES);
  printf("Total rooms: %d\\n", TOTAL_ROOMS);
  
  /* Initialize all devices to OFF state */
  for (int i = 0; i < TOTAL_DEVICES; i++) {
    devices[i].status = 0;
    HAL_GPIO_WritePin(devices[i].port, devices[i].pin, GPIO_PIN_RESET);
  }
}

/**
 * @brief Find device by ID
 * @param id: Device ID string
 * @retval device_t* Pointer to device or NULL if not found
 */
device_t* Device_FindById(const char* id)
{
  for (int i = 0; i < TOTAL_DEVICES; i++) {
    if (strcmp(devices[i].id, id) == 0) {
      return &devices[i];
    }
  }
  return NULL;
}

/**
 * @brief Find room by ID
 * @param id: Room ID string
 * @retval room_t* Pointer to room or NULL if not found
 */
room_t* Room_FindById(const char* id)
{
  for (int i = 0; i < TOTAL_ROOMS; i++) {
    if (strcmp(rooms[i].id, id) == 0) {
      return &rooms[i];
    }
  }
  return NULL;
}

/**
 * @brief Turn on a device
 * @param device: Pointer to device structure
 * @retval HAL_StatusTypeDef
 */
HAL_StatusTypeDef Device_TurnOn(device_t* device)
{
  if (device == NULL) {
    return HAL_ERROR;
  }
  
  HAL_GPIO_WritePin(device->port, device->pin, GPIO_PIN_SET);
  device->status = 1;
  
  printf("Device %s (%s) turned ON\\n", device->name, device->id);
  return HAL_OK;
}

/**
 * @brief Turn off a device
 * @param device: Pointer to device structure
 * @retval HAL_StatusTypeDef
 */
HAL_StatusTypeDef Device_TurnOff(device_t* device)
{
  if (device == NULL) {
    return HAL_ERROR;
  }
  
  HAL_GPIO_WritePin(device->port, device->pin, GPIO_PIN_RESET);
  device->status = 0;
  
  printf("Device %s (%s) turned OFF\\n", device->name, device->id);
  return HAL_OK;
}

/**
 * @brief Toggle device state
 * @param device: Pointer to device structure
 * @retval HAL_StatusTypeDef
 */
HAL_StatusTypeDef Device_Toggle(device_t* device)
{
  if (device == NULL) {
    return HAL_ERROR;
  }
  
  if (device->status) {
    return Device_TurnOff(device);
  } else {
    return Device_TurnOn(device);
  }
}

/**
 * @brief Update all device status
 * @retval None
 */
void Device_UpdateStatus(void)
{
  /* This function can be used for periodic status updates */
  /* For example, reading sensor values or updating displays */
  
  static uint32_t last_update = 0;
  uint32_t current_time = HAL_GetTick();
  
  /* Update every 5 seconds */
  if (current_time - last_update > 5000) {
    for (int i = 0; i < TOTAL_DEVICES; i++) {
      if (devices[i].type == DEVICE_TYPE_SENSOR) {
        /* TODO: Read sensor values */
      }
    }
    last_update = current_time;
  }
}`;
  };

  const generateMakefile = () => {
    return `# STM32 Smart Home Control System Makefile
# Generated automatically by STM32 Home Layout Mapper

# Target
TARGET = stm32_smart_home

# Build path
BUILD_DIR = build

# Source files
C_SOURCES = \
main.c \
device_control.c \
mqtt_handler.c \
system_stm32f4xx.c \
stm32f4xx_it.c \
stm32f4xx_hal_msp.c \
stm32f4xx_hal.c \
stm32f4xx_hal_rcc.c \
stm32f4xx_hal_gpio.c \
stm32f4xx_hal_uart.c \
stm32f4xx_hal_tim.c

# ASM sources
ASM_SOURCES = startup_stm32f401xe.s

# Binaries
PREFIX = arm-none-eabi-
CC = $(PREFIX)gcc
AS = $(PREFIX)gcc -x assembler-with-cpp
CP = $(PREFIX)objcopy
SZ = $(PREFIX)size
HEX = $(CP) -O ihex
BIN = $(CP) -O binary -S

# MCU
MCU = -mcpu=cortex-m4 -mthumb -mfpu=fpv4-sp-d16 -mfloat-abi=hard

# Macros for gcc
AS_DEFS = 

# C defines
C_DEFS = \
-DUSE_HAL_DRIVER \
-DSTM32F401xE

# AS includes
AS_INCLUDES = 

# C includes
C_INCLUDES = \
-IInc \
-IDrivers/STM32F4xx_HAL_Driver/Inc \
-IDrivers/STM32F4xx_HAL_Driver/Inc/Legacy \
-IDrivers/CMSIS/Device/ST/STM32F4xx/Include \
-IDrivers/CMSIS/Include

# Compile gcc flags
ASFLAGS = $(MCU) $(AS_DEFS) $(AS_INCLUDES) $(OPT) -Wall -fdata-sections -ffunction-sections

CFLAGS = $(MCU) $(C_DEFS) $(C_INCLUDES) $(OPT) -Wall -fdata-sections -ffunction-sections

ifeq ($(DEBUG), 1)
CFLAGS += -g -gdwarf-2
endif

# Generate dependency information
CFLAGS += -MMD -MP -MF"$(@:%.o=%.d)"

# Link script
LDSCRIPT = STM32F401RETx_FLASH.ld

# Libraries
LIBS = -lc -lm -lnosys 
LIBDIR = 
LDFLAGS = $(MCU) -specs=nano.specs -T$(LDSCRIPT) $(LIBDIR) $(LIBS) -Wl,-Map=$(BUILD_DIR)/$(TARGET).map,--cref -Wl,--gc-sections

# Default action: build all
all: $(BUILD_DIR)/$(TARGET).elf $(BUILD_DIR)/$(TARGET).hex $(BUILD_DIR)/$(TARGET).bin

# Build the application
$(BUILD_DIR)/%.o: %.c Makefile | $(BUILD_DIR) 
	$(CC) -c $(CFLAGS) -Wa,-a,-ad,-alms=$(BUILD_DIR)/$(notdir $(<:.c=.lst)) $< -o $@

$(BUILD_DIR)/%.o: %.s Makefile | $(BUILD_DIR)
	$(AS) -c $(CFLAGS) $< -o $@

$(BUILD_DIR)/$(TARGET).elf: $(OBJECTS) Makefile
	$(CC) $(OBJECTS) $(LDFLAGS) -o $@
	$(SZ) $@

$(BUILD_DIR)/%.hex: $(BUILD_DIR)/%.elf | $(BUILD_DIR)
	$(HEX) $< $@
	
$(BUILD_DIR)/%.bin: $(BUILD_DIR)/%.elf | $(BUILD_DIR)
	$(BIN) $< $@	
	
$(BUILD_DIR):
	mkdir $@

# Clean
clean:
	-rm -fR $(BUILD_DIR)

# Flash
flash: $(BUILD_DIR)/$(TARGET).bin
	st-flash write $(BUILD_DIR)/$(TARGET).bin 0x8000000

# Dependencies
-include $(wildcard $(BUILD_DIR)/*.d)

.PHONY: all clean flash`;
  };

  const handleCopyCode = async () => {
    const currentFile = codeFiles.find((file) => file.type === selectedFile);
    if (currentFile) {
      try {
        await navigator.clipboard.writeText(currentFile.content);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch (err) {
        console.error('Failed to copy code:', err);
      }
    }
  };

  const handleDownloadAll = () => {
    codeFiles.forEach((file) => {
      const blob = new Blob([file.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  };

  const currentFile = codeFiles.find((file) => file.type === selectedFile);

  return (
    <div className="h-full flex bg-white">
      {/* 左侧：文件列表 */}
      <div className="w-1/4 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            代码生成器
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={generateCodeFiles}
              disabled={isGenerating}
              className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Code className="w-4 h-4" />
              <span>{isGenerating ? '生成中...' : '重新生成'}</span>
            </button>
            <button
              onClick={handleDownloadAll}
              className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>下载全部</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {codeFiles.map((file) => (
            <button
              key={file.type}
              onClick={() => setSelectedFile(file.type)}
              className={`w-full p-4 text-left border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                selectedFile === file.type
                  ? 'bg-blue-50 border-l-4 border-l-blue-500'
                  : ''
              }`}
            >
              <div className="flex items-center space-x-3">
                <FileText className="w-5 h-5 text-gray-500" />
                <div>
                  <div className="font-medium text-gray-800">{file.name}</div>
                  <div className="text-sm text-gray-600">
                    {file.description}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* 统计信息 */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600 space-y-1">
            <div>设备数量: {devices.length}</div>
            <div>房间数量: {rooms.length}</div>
            <div>代码文件: {codeFiles.length}</div>
          </div>
        </div>
      </div>

      {/* 右侧：代码预览 */}
      <div className="flex-1 flex flex-col">
        {currentFile ? (
          <>
            {/* 代码文件头部 */}
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    {currentFile.name}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {currentFile.description}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleCopyCode}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                      copySuccess
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copySuccess ? '已复制' : '复制'}</span>
                  </button>
                  <button
                    onClick={() => {
                      const blob = new Blob([currentFile.content], {
                        type: 'text/plain',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = currentFile.name;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center space-x-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>下载</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 代码内容 */}
            <div className="flex-1 overflow-hidden">
              <pre className="h-full overflow-auto p-4 bg-gray-900 text-gray-100 text-sm font-mono leading-relaxed">
                <code>{currentFile.content}</code>
              </pre>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Code className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">选择文件查看代码</p>
              <p className="text-sm">点击左侧文件列表查看生成的STM32代码</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
