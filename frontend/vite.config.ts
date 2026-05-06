import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5180,
    allowedHosts: ['home.agent-wiki.cn', 'ode.agent-wiki.cn'],
    proxy: {
      '/api': {
        target: 'http://localhost:8010',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 5180,
    allowedHosts: ['home.agent-wiki.cn', 'ode.agent-wiki.cn'],
    proxy: {
      '/api': {
        target: 'http://localhost:8010',
        changeOrigin: true,
      },
    },
  },
})