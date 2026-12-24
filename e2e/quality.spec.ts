import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const PRAYERS = ['/', '/qibla', '/mosquees', '/voyage', '/mois', '/reglages'];
const SCREENS = [...PRAYERS, '/coran', '/fatwa', '/invocations', '/takwin'];
const TIMES = { day: '2026-12-24T14:54:00Z', dusk: '2026-12-24T18:21:00Z', night: '2026-12-24T05:36:00Z' };

for (const path of SCREENS) {
  for (const [phase, time] of Object.entries(TIMES)) {
    // The qibla always wears the look of the night.
    if (path === '/qibla' && phase !== 'day') continue;
    test(`accessible: ${path} (${phase})`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.clock.setFixedTime(time);
      await page.goto(`/#${path}`);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test(`no sideways scroll at 320 px with text twice as large: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/#${path}`);
    await page.waitForLoadState('networkidle');
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
}

test('works without connection after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot cut the network of a WebKit service worker');
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  for (const path of SCREENS) {
    await page.goto(`/#${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.goto('/#/mosquees');
  await expect(page.getByRole('listitem')).toHaveCount(5);
  await page.goto('/#/voyage');
  await page.getByRole('searchbox').fill('marseille');
  await expect(page.getByRole('button', { name: /^Marseille/ })).toBeVisible();
});
