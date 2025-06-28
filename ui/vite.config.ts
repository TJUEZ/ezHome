import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true, // Allow external access
    open: true, // Automatically open in the browser
    strictPort: false, // Allow port fallback if 3000 is occupied
  }
})