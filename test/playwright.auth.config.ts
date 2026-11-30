import './utils/environment';
import { defineConfig, devices } from './utils/playwright';
import path from 'node:path';

const baseURL = process.env.WMS_BASE_URL || 'http://localhost:4200';

export default defineConfig({
  testDir: './auth',
  workers: 1,
  timeout: 60000,
  reporter: [['list']],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.WMS_START_SERVER === '1' ? {
    command: 'npm start -- --port 4200',
    cwd: path.join(__dirname, '../angular-frontend'),
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  } : undefined,
});
