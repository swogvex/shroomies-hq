import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4321); // another local project may hold 4321: E2E_PORT=4329 npm run test:e2e

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node scripts/serve-output.ts ${port}`, // run `npm run build` first
    url: `http://localhost:${port}/`,
    reuseExistingServer: !process.env.CI,
  },
});
