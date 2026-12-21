import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Public site: https://library.example.com  (served by nginx from ./dist)
// API:         https://api.library.example.com
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.VITE_DEV_API_PROXY || 'http://127.0.0.1:1014'

  return {
    plugins: [react()],
    base: '/',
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
      port: 1015,
      strictPort: true,
      allowedHosts: ['library.example.com', 'www.library.example.com', 'localhost', '127.0.0.1'],
      // Only used by `npm run dev`; the production build calls the API domain directly.
      proxy: {
        '/api': { target: backend, changeOrigin: true, secure: false },
        '/media': { target: backend, changeOrigin: true, secure: false },
        '/static': { target: backend, changeOrigin: true, secure: false },
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 1015,
      allowedHosts: ['library.example.com', 'www.library.example.com', 'localhost', '127.0.0.1'],
    },
  }
})
