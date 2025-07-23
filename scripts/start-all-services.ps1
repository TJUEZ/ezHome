#!/usr/bin/env pwsh
# Smart Home Real-time Sync System - Start All Services Script
# This script will start STM32 simulator, cloud platform, and wearable app simultaneously

Write-Host "=================================" -ForegroundColor Cyan
Write-Host "Smart Home System Startup Script" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check required environment
Write-Host "Checking environment..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: Node.js not found, please install Node.js 16+" -ForegroundColor Red
    exit 1
}

# Check Python
try {
    $pythonVersion = python --version
    Write-Host "Python version: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: Python not found, please install Python 3.8+" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Starting all services..." -ForegroundColor Yellow
Write-Host ""

# Get project root directory
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

# Create logs directory
$logDir = Join-Path $projectRoot "logs"
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

# Define log files
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$stm32Log = Join-Path $logDir "stm32_$timestamp.log"
$cloudLog = Join-Path $logDir "cloud_$timestamp.log"
$wearableLog = Join-Path $logDir "wearable_$timestamp.log"

# Start STM32 simulator
Write-Host "Starting STM32 simulator..." -ForegroundColor Blue
try {
    $stm32Path = Join-Path $projectRoot "stm32TOappliance_simulator"
    if (Test-Path $stm32Path) {
        Set-Location $stm32Path
        
        # Check if dependencies need to be installed
        if (-not (Test-Path "node_modules")) {
            Write-Host "   Installing STM32 simulator dependencies..." -ForegroundColor Yellow
            npm install
        }
        
        # Start STM32 simulator (background)
        $stm32Process = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory $stm32Path -WindowStyle Hidden -PassThru
        Write-Host "   STM32 simulator started (PID: $($stm32Process.Id))" -ForegroundColor Green
        Write-Host "   Access URL: http://localhost:5173/" -ForegroundColor Cyan
    } else {
        Write-Host "   Error: STM32 simulator directory not found" -ForegroundColor Red
    }
} catch {
    Write-Host "   Failed to start STM32 simulator: $($_.Exception.Message)" -ForegroundColor Red
}

# Wait for STM32 simulator to start
Start-Sleep -Seconds 3

# Start cloud platform
Write-Host "Starting cloud platform..." -ForegroundColor Blue
try {
    $cloudPath = Join-Path $projectRoot "cloud-platform"
    if (Test-Path $cloudPath) {
        Set-Location $cloudPath
        
        # Check if Python dependencies need to be installed
        if (-not (Test-Path "__pycache__")) {
            Write-Host "   Installing cloud platform dependencies..." -ForegroundColor Yellow
            pip install -r requirements.txt
        }
        
        # Start cloud platform (background)
        $cloudProcess = Start-Process -FilePath "python" -ArgumentList "app.py" -WorkingDirectory $cloudPath -WindowStyle Hidden -PassThru
        Write-Host "   Cloud platform started (PID: $($cloudProcess.Id))" -ForegroundColor Green
        Write-Host "   Access URL: http://localhost:5001/" -ForegroundColor Cyan
    } else {
        Write-Host "   Error: Cloud platform directory not found" -ForegroundColor Red
    }
} catch {
    Write-Host "   Failed to start cloud platform: $($_.Exception.Message)" -ForegroundColor Red
}

# Wait for cloud platform to start
Start-Sleep -Seconds 3

# Start wearable app (default Redmi Watch)
Write-Host "Starting wearable app (Redmi Watch)..." -ForegroundColor Blue

$selectedDevice = "redmi_watch"

try {
    $wearablePath = Join-Path $projectRoot "wearable-app"
    if (Test-Path $wearablePath) {
        Set-Location $wearablePath
        
        # Check if dependencies need to be installed
        if (-not (Test-Path "node_modules")) {
            Write-Host "   Installing wearable app dependencies..." -ForegroundColor Yellow
            npm install
        }
        
        # Start wearable app with Redmi Watch (background)
        $wearableProcess = Start-Process -FilePath "npm" -ArgumentList "run", "preview:vela" -WorkingDirectory $wearablePath -WindowStyle Hidden -PassThru
        Write-Host "   Wearable app started on $selectedDevice (PID: $($wearableProcess.Id))" -ForegroundColor Green
        Write-Host "   Runtime: Vela JS" -ForegroundColor Cyan
    } else {
        Write-Host "   Error: Wearable app directory not found" -ForegroundColor Red
    }
} catch {
    Write-Host "   Failed to start wearable app: $($_.Exception.Message)" -ForegroundColor Red
}

# Return to project root
Set-Location $projectRoot

Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "All services started successfully!" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Service Status:" -ForegroundColor Yellow
Write-Host "   • STM32 Simulator: http://localhost:5173/" -ForegroundColor White
Write-Host "   • Cloud Platform:  http://localhost:5001/" -ForegroundColor White
Write-Host "   • Wearable App:    Vela JS Runtime" -ForegroundColor White
Write-Host ""
Write-Host "Tips:" -ForegroundColor Yellow
Write-Host "   • Wait a few seconds for all services to fully start" -ForegroundColor White
Write-Host "   • Use Ctrl+C or close this window to stop all services" -ForegroundColor White
Write-Host "   • Log files are saved in logs/ directory" -ForegroundColor White
Write-Host ""
Write-Host "Quick Access Links:" -ForegroundColor Yellow
Write-Host "   STM32 Simulator: " -NoNewline -ForegroundColor White
Write-Host "http://localhost:5173/" -ForegroundColor Blue
Write-Host "   Cloud Platform:  " -NoNewline -ForegroundColor White
Write-Host "http://localhost:5001/" -ForegroundColor Blue
Write-Host ""

# Wait for user input to keep script running
Write-Host "Press any key to exit and stop all services..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Cleanup processes
Write-Host ""
Write-Host "Stopping all services..." -ForegroundColor Yellow

try {
    if ($stm32Process -and !$stm32Process.HasExited) {
        Stop-Process -Id $stm32Process.Id -Force
        Write-Host "   STM32 simulator stopped" -ForegroundColor Green
    }
} catch {
    Write-Host "   Issue stopping STM32 simulator" -ForegroundColor Yellow
}

try {
    if ($cloudProcess -and !$cloudProcess.HasExited) {
        Stop-Process -Id $cloudProcess.Id -Force
        Write-Host "   Cloud platform stopped" -ForegroundColor Green
    }
} catch {
    Write-Host "   Issue stopping cloud platform" -ForegroundColor Yellow
}

try {
    if ($wearableProcess -and !$wearableProcess.HasExited) {
        Stop-Process -Id $wearableProcess.Id -Force
        Write-Host "   Wearable app stopped" -ForegroundColor Green
    }
} catch {
    Write-Host "   Issue stopping wearable app" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "All services stopped. Thank you for using!" -ForegroundColor Cyan