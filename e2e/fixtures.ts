import { test as base } from '@playwright/test';

/** Some computers have a real compass: only the events sent by the tests may reach the app. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      for (const name of ['deviceorientationabsolute', 'deviceorientation'])
        window.addEventListener(
          name,
          (event) => {
            if (event.isTrusted) event.stopImmediatePropagation();
          },
          { capture: true },
        );
    });
    await use(page);
  },
});

export { expect, type Page } from '@playwright/test';
