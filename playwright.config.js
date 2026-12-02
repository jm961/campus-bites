import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4175/campus-bites/';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL,
    channel: process.env.CAMPUS_BITES_BROWSER_CHANNEL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run preview -- --base /campus-bites/ --host 127.0.0.1 --port 4175 --strictPort',
    url: baseURL,
  },
});
