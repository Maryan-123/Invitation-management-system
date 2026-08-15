import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const isDevServer = command === 'serve'

  return {
    plugins: [react()],
    define: isDevServer
      ? {
          'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api/v1'),
        }
      : {},
    server: {
      host: 'localhost',
      proxy: {
        // During local development, proxy /api calls to the local backend on port 5000
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  }
})
