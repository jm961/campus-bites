import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import { apiOrigin, backendFixtureEnv, frontendOrigin } from './tests/e2e/fixtures.js';

const frontendDirectory = fileURLToPath(new URL('.', import.meta.url));
const frontendUrl = new URL(frontendOrigin);
const base = '/campus-bites/';
const baseURL = new URL(base, frontendUrl).href;

export default defineConfig({
  testDir: './tests/e2e',
  workers: 2,
  globalTimeout: process.env.CI ? 300_000 : 120_000,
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
      command: 'npm --prefix ../backend run test:e2e:serve',
      cwd: frontendDirectory,
      env: backendFixtureEnv,
      url: `${apiOrigin}/api/health`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command: `npm run preview -- --base ${base} --host ${frontendUrl.hostname} --port ${frontendUrl.port} --strictPort`,
      cwd: frontendDirectory,
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
});
