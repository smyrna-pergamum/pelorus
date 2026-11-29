/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Normal build: served from the same origin as the API (reverse proxy in
// production, Vite proxy in development) — no CORS, cookies stay first-party.
// Demo build (`--mode demo`): fully static, in-browser data, relative base so
// it works under any sub-path (GitHub Pages "Try it online").
export default defineConfig(({ mode }) => ({
  base: mode === 'demo' ? './' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      '/health': 'http://127.0.0.1:8080',
    },
  },
  build: { sourcemap: mode !== 'demo', outDir: mode === 'demo' ? 'dist-demo' : 'dist' },
  test: { environment: 'jsdom' },
}))
