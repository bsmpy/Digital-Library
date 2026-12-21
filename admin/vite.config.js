import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Admin panel: https://library.example.com/admin/  (served by nginx from ./dist)
// API:         https://api.library.example.com
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.VITE_DEV_API_PROXY || 'http://127.0.0.1:1014'

  return {
    plugins: [react()],
    // Every asset URL must be prefixed, the panel lives under /admin/.
    base: '/admin/',
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 900,
    },
    server: {
      host: '0.0.0.0',
      port: 1016,
      strictPort: true,
      allowedHosts: ['library.example.com', 'www.library.example.com', 'localhost', '127.0.0.1'],
      proxy: {
        '/api': { target: backend, changeOrigin: true, secure: false },
        '/media': { target: backend, changeOrigin: true, secure: false },
        '/static': { target: backend, changeOrigin: true, secure: false },
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 1016,
      allowedHosts: ['library.example.com', 'www.library.example.com', 'localhost', '127.0.0.1'],
    },
  }
})
