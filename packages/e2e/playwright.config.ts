import { defineConfig } from '@playwright/test';

/**
 * End-to-end journeys from the MVP scope (J1 to J10), run on a 360 px Android-sized screen.
 * They need a running stack with demo data and developer tools on (mock providers only):
 * API with ENABLE_DEV_TOOLS=true and the seed loaded, and the web app at BASE_URL.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    locale: 'en-GB',
    timezoneId: 'Africa/Kigali',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
});
