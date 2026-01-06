// server/web/vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { fileURLToPath } from 'url'

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = resolve(__filename, '..')

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  },
  server: {
    port: 5656,
    proxy: {
      // API 请求代理
      '/api': {
        target: 'http://localhost:8056',
        changeOrigin: true
      },
      // WebSocket 代理
      '/ws': {
        target: 'ws://localhost:8056',
        ws: true, // 启用 WebSocket 代理
        changeOrigin: true
      },
      // 静态资源代理（上传的图片、文件等）
      '/uploads': {
        target: 'http://localhost:8056',
        changeOrigin: true
      }
    }
  },
  base: './', // 确保资源路径使用相对路径
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  },
  css: {
    postcss: './postcss.config.js'
  }
})
