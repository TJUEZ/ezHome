#!/usr/bin/env node

const { spawn } = require("child_process");
const path = require("path");

console.log("🚀 启动快应用开发服务器...\n");

// 启动开发服务器
const devProcess = spawn("npm", ["run", "dev:quickapp"], {
  stdio: "inherit",
  shell: true,
  cwd: process.cwd(),
});

devProcess.on("close", (code) => {
  console.log(`\n开发服务器已停止，退出码: ${code}`);
});

process.on("SIGINT", () => {
  console.log("\n正在停止开发服务器...");
  devProcess.kill("SIGINT");
});
