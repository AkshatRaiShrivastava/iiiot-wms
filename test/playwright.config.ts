import './utils/environment';
import { defineConfig, devices } from './utils/playwright';
import path from 'node:path';
const baseURL = process.env.WMS_BASE_URL || 'http://localhost:4200';
export default defineConfig({
  testDir: './modules', fullyParallel: true, forbidOnly: !!process.env.CI,
  retries: 0, workers: process.env.CI ? 2 : 4, timeout: 45000,
  expect: { timeout: 15000 }, outputDir: './artifacts/results',
  reporter: [['list'], ['html', { outputFolder: path.join(__dirname, 'artifacts/html'), open: 'never' }],
    ['json', { outputFile: path.join(__dirname, 'artifacts/results.json') }],
    [path.join(__dirname, 'utils/excel-reporter.ts')]],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure',
    video: 'retain-on-failure', actionTimeout: 15000, navigationTimeout: 30000 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.WMS_START_SERVER === '1' ? {
    command: 'npm start -- --port 4200', cwd: path.join(__dirname, '../angular-frontend'),
    url: baseURL, reuseExistingServer: !process.env.CI, timeout: 180000
  } : undefined
});
