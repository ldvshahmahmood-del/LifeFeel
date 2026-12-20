import { defineConfig } from '@playwright/test'

// Uses the system Chrome (channel: 'chrome') so no extra browser download is required.
// Tests run against the PRODUCTION build because the service worker only exists there.
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4174', channel: 'chrome', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build && npx vite preview --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
