import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseURL = process.env['BASE_URL'] || process.env['PLAYWRIGHT_BASE_URL'] || 'http://localhost:4200';
const outputDir = process.env['PLAYWRIGHT_OUTPUT_DIR'] || join(tmpdir(), 'hotelsaas-week8-playwright');
const reportDir = process.env['PLAYWRIGHT_REPORT_DIR'] || join(tmpdir(), 'hotelsaas-week8-playwright-report');

export default defineConfig({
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
