import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        // Backend sets the refresh cookie with Path=/auth, but the browser
        // calls the API as /api/auth/* (this proxy strips /api). Rewrite the
        // cookie path so the browser stores/sends it for /api/auth/* requests.
        cookiePathRewrite: {
          '/auth': '/api/auth',
        },
      },
    },
  },
})
