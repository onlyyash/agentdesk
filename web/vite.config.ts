/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const api = 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  // In development the API runs separately; in production FastAPI serves this build.
  server: { proxy: { '/chat': api, '/tickets': api, '/health': api } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
  },
})
