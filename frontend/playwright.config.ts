import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseURL = process.env['BASE_URL'] || process.env['PLAYWRIGHT_BASE_URL'] || 'http://localhost:4200';
const outputDir = process.env['PLAYWRIGHT_OUTPUT_DIR'] || join(tmpdir(), 'hotelsaas-week8-playwright');
const reportDir = process.env['PLAYWRIGHT_REPORT_DIR'] || join(tmpdir(), 'hotelsaas-week8-playwright-report');

// Opt in to the existing WS-capable Angular proxy for local, isolated runs.
// Never start a server or silently fall back to staging when a remote URL is supplied.
const startLocalServer = process.env['E2E_START_LOCAL_SERVER'] === 'true';
const app = new URL(baseURL);
if (startLocalServer) {
  const backend = new URL(process.env['BACKEND_API_URL'] || 'http://127.0.0.1:5283');
  if (app.protocol !== 'http:' || !app.port || !['localhost', '127.0.0.1'].includes(app.hostname)
    || !['http:', 'https:'].includes(backend.protocol) || !['localhost', '127.0.0.1'].includes(backend.hostname)) {
    throw new Error('Local E2E requires an HTTP loopback BASE_URL with a port and a loopback BACKEND_API_URL.');
  }
}

export default defineConfig({
  webServer: startLocalServer ? {
    command: `npm run ng -- serve --host ${app.hostname} --port ${app.port} --proxy-config proxy.conf.js`,
    env: { BACKEND_API_URL: process.env['BACKEND_API_URL'] || 'http://127.0.0.1:5283' },
    url: app.origin,
    reuseExistingServer: false,
    timeout: 180_000,
  } : undefined,
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir,
  reporter: [['list'], ['html', { open: 'never', outputFolder: reportDir }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
