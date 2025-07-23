# Scripts Directory

This directory contains utility scripts for managing the Smart Home Realtime Sync project.

## Available Scripts

- `quick-start.bat` - Installs all dependencies and starts all services
- `start-all-services.bat` - Starts all three core modules (STM32 simulator, cloud platform, wearable app)
- `start-all-services.ps1` - PowerShell version of the start script
- `stop-all-services.bat` - Stops all running services

## Usage

1. For first-time setup, run:

   ```
   scripts\quick-start.bat
   ```

2. To start all services:

   ```
   scripts\start-all-services.bat
   ```

   or (for PowerShell):

   ```
   .\scripts\start-all-services.ps1
   ```

3. To stop all services:
   ```
   scripts\stop-all-services.bat
   ```
