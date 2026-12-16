import { defineConfig } from '@playwright/test'

export default defineConfig({
  webServer: { command: 'npm run dev -- --port 5181 --strictPort', url: 'http://localhost:5181' },
  use: { baseURL: 'http://localhost:5181' },
})
