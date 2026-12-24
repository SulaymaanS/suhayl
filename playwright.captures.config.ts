import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** Refreshes the pictures of the README: `pnpm captures`, after `pnpm build`. */
export default defineConfig({
  ...base,
  testMatch: 'captures.spec.ts',
  testIgnore: [],
  projects: base.projects?.filter(({ name }) => name === 'chromium') ?? [],
});
