import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const baseURL = 'http://127.0.0.1:5181'

export default defineConfig({
  testDir: '.',
  testMatch: ['**/tests/*.spec.js', '**/src/modules/workspace/tests/*.test.jsx'],
  outputDir: join(tmpdir(), 'stoxa-frontend-test-results'),
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    channel: process.env.STOXA_TEST_BROWSER || undefined,
    launchOptions: process.env.STOXA_TEST_BROWSER_EXECUTABLE ? {
      executablePath: process.env.STOXA_TEST_BROWSER_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage'],
    } : undefined,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5181 --strictPort',
    url: baseURL,
    env: { VITE_API_URL: '/' },
    reuseExistingServer: false,
    timeout: 90_000,
  },
})
