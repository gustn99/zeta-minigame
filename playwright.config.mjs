import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './src/features',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  use: {
    channel: 'chrome',
    viewport: { width: 480, height: 760 },
    trace: 'retain-on-failure',
  },
});
