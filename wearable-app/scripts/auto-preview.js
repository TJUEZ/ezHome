#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

// Parse command line arguments
const args = process.argv.slice(2);
let device = 'redmi_watch';
let noWatch = false;

args.forEach(arg => {
  if (arg.startsWith('--device=')) {
    device = arg.split('=')[1];
  }
  if (arg === '--no-watch') {
    noWatch = true;
  }
});

console.log(`🚀 Starting Vela simulator for device: ${device}`);
console.log(`📱 Watch mode: ${!noWatch}`);

// 设置工作目录为项目根目录
const projectRoot = path.join(__dirname, '..');
process.chdir(projectRoot);

// 构建aiot命令参数
let aiotCommand;
let aiotArgs = [];

// 使用aiot start命令来启动模拟器预览
aiotCommand = 'npx';
if (noWatch) {
  aiotArgs = ['aiot', 'start'];
  console.log('\n📱 Starting Vela simulator in build mode');
} else {
  aiotArgs = ['aiot', 'start', '--watch'];
  console.log('\n📱 Starting Vela simulator in watch mode');
}

console.log(`\n🔧 Running command: ${aiotCommand} ${aiotArgs.join(' ')}`);
console.log(`📂 Working directory: ${projectRoot}`);
console.log(`📱 Target device: ${device}`);
console.log(`\n📋 Instructions:`);
console.log(`   1. Select '${device}' from the device list using arrow keys`);
console.log(`   2. Press Enter to start the simulator`);
console.log(`   3. The Vela simulator will open in a new window`);
console.log(`\n⚠️  Note: This requires interactive selection of the device\n`);

// 启动aiot命令
const aiotProcess = spawn(aiotCommand, aiotArgs, {
  stdio: 'inherit',
  shell: true,
  cwd: projectRoot
});

aiotProcess.on('error', (error) => {
  console.error(`\n❌ Failed to start aiot command: ${error.message}`);
  console.log('\n💡 Please make sure aiot-toolkit is installed:');
  console.log('   npm install -g @aiot-toolkit/cli');
  console.log('\n   Or install locally:');
  console.log('   npm install @aiot-toolkit/cli');
  process.exit(1);
});

aiotProcess.on('close', (code) => {
  if (code === 0) {
    console.log(`\n✅ Vela simulator closed successfully`);
  } else {
    console.log(`\n❌ Vela simulator exited with code ${code}`);
  }
  process.exit(code);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down Vela simulator...');
  aiotProcess.kill('SIGINT');
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Received SIGTERM, shutting down...');
  aiotProcess.kill('SIGTERM');
});