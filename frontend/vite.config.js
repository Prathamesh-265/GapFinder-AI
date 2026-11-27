import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In dev, /api calls are forwarded to the FastAPI server so we don't fight with CORS
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } },
  },
})
