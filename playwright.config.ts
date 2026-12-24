import { defineConfig } from '@playwright/test';

const PORT = 4182;
// Set E2E_CHANNEL=msedge or chrome to use an installed browser instead of Playwright's own.
const channel = process.env['E2E_CHANNEL'];

export default defineConfig({
  testDir: 'e2e',
  // They only refresh the pictures of the README, see playwright.captures.config.ts.
  testIgnore: 'captures.spec.ts',
  // One browser at a time: small computers run out of memory otherwise.
  workers: 1,
  // Lets `--workers=2` share the tests of a single file.
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 360, height: 740 },
    locale: 'fr-FR',
    timezoneId: 'Africa/Dakar',
    // Pictures and contrast checks must not catch a sheet while it slides in.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', ...(channel && { channel }) } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: `pnpm preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env['CI'],
  },
});
