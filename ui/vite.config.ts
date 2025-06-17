import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  root: '.', // Explicitly set the project root to the current directory (ui)
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 1421,
    strictPort: true,
  },
  // 暂时移除 build 和 envPrefix 相关配置以简化
})