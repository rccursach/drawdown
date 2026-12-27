import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // On GitHub, shows each failure on the page of the run.
  reporter: process.env.CI ? [['github'], ['line']] : 'list',
  timeout: 15_000,
  expect: { timeout: 3_000 },
  use: { baseURL: 'http://localhost:4173', channel: 'chrome', actionTimeout: 4_000 },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
})
