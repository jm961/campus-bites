import { defineConfig, devices } from '@playwright/test';
import { apiOrigin, frontendOrigin } from './tests/e2e/fixtures.js';

const baseURL = `${frontendOrigin}/campus-bites/`;

export default defineConfig({
  testDir: './tests/e2e',
  workers: 2,
  globalTimeout: 120_000,
  use: {
    baseURL,
    channel: process.env.CAMPUS_BITES_BROWSER_CHANNEL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node tests/e2e/start-api.js',
      url: `${apiOrigin}/api/health`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command: 'npm run preview -- --base /campus-bites/ --host localhost --port 4175 --strictPort',
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
});
