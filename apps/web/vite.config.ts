/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The web app is served from the same origin as the API (reverse proxy in
// production, Vite proxy in development) — no CORS, cookies stay first-party.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      '/health': 'http://127.0.0.1:8080',
    },
  },
  build: { sourcemap: true },
  test: { environment: 'jsdom' },
})
