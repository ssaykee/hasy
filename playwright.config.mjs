import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/smoke',
  timeout: 90_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://ssaykee.github.io/hasy/',
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
});
