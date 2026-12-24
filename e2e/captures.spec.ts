import { expect, test } from './fixtures';

// Run with `pnpm captures` to refresh the pictures of the README.
test.use({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });

const DAY = '2026-12-24T14:54:00Z';
const NIGHT = '2026-12-24T05:36:00Z';

for (const [name, path, time] of [
  ['heures-jour', '/', DAY],
  ['heures-nuit', '/', NIGHT],
  ['mosquees', '/mosquees', DAY],
  ['voyage', '/voyage', DAY],
] as const)
  test(`picture: ${name}`, async ({ page }) => {
    await page.clock.setFixedTime(time);
    await page.goto(`/#${path}`);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `docs/captures/${name}.png` });
  });

test('picture: qibla', async ({ page }) => {
  await page.clock.setFixedTime(DAY);
  await page.goto('/#/qibla');
  await expect(async () => {
    await page.evaluate(() => {
      for (let count = 0; count < 80; count++)
        window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha: 320, absolute: true }));
    });
    await expect(page.locator('.headline')).toContainText('Tournez', { timeout: 200 });
  }).toPass();
  await page.screenshot({ path: 'docs/captures/qibla.png' });
});
