import { readFile } from 'node:fs/promises';
import { type Page, expect, test } from './fixtures';

const AFTERNOON = '2026-12-24T14:54:00Z';

async function open(page: Page, path = '/', time = AFTERNOON) {
  await page.clock.setFixedTime(time);
  await page.goto(`/#${path}`);
}

/** What a phone sends when its top points to `heading`, seen from the magnetic north. */
async function pointTo(page: Page, heading: number) {
  await page.evaluate((alpha) => {
    for (let count = 0; count < 80; count++)
      window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha, absolute: true }));
  }, 360 - heading);
}

test.describe('home', () => {
  test('shows the next prayer, the countdown and the times of Dakar', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Asr');
    await expect(page.getByText('dans 1 h 29')).toBeVisible();
    await expect(page.getByText('Jeudi 24 décembre, 15 rajab 1448')).toBeVisible();
    await expect(page.getByRole('listitem').locator('b')).toHaveText([
      '06:15',
      '07:32',
      '13:10',
      '16:23',
      '18:47',
      '19:59',
    ]);
    await expect(page.locator('[aria-current=time]')).toContainText('Asr');
  });

  for (const [phase, time] of [
    ['day', AFTERNOON],
    ['dusk', '2026-12-24T18:21:00Z'],
    ['night', '2026-12-24T05:36:00Z'],
  ] as const)
    test(`the sky is a ${phase} sky`, async ({ page }) => {
      await open(page, '/', time);
      await expect(page.locator('.home')).toHaveClass(new RegExp(phase));
    });

  test('after Isha, announces Fajr of tomorrow', async ({ page }) => {
    await open(page, '/', '2026-12-24T21:00:00Z');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fajr demain');
    await expect(page.getByText('dans 9 h 15')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Horaires de demain' })).toBeVisible();
  });

  test('moves on by itself when the hour comes', async ({ page }) => {
    await page.clock.install({ time: '2026-12-24T16:22:30Z' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Asr');
    await page.clock.runFor(40_000);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maghrib');
  });
});

test('the bottom bar opens the five areas, the tabs the three pages about prayer', async ({ page }) => {
  await open(page);
  const areas = page.getByRole('navigation', { name: 'Rubriques' });
  await expect(areas.getByRole('link')).toHaveText(['Prières', 'Coran', 'Fatwa', 'Invocations', 'Takwin']);
  for (const name of ['Coran', 'Fatwa', 'Invocations', 'Takwin']) {
    await areas.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
    await expect(areas.locator('[aria-current=page]')).toHaveText(name);
  }
  await areas.getByRole('link', { name: 'Prières' }).click();
  const tabs = page.getByRole('navigation', { name: 'Prières' });
  await expect(tabs.getByRole('link')).toHaveText(['Heures', 'Qibla', 'Mosquées']);
  for (const [tab, title] of [
    ['Qibla', 'Qibla'],
    ['Mosquées', 'Mosquées proches'],
  ] as const) {
    await tabs.getByRole('link', { name: tab }).click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeFocused();
    await expect(tabs.locator('[aria-current=page]')).toHaveText(tab);
    await expect(areas.locator('[aria-current=page]')).toHaveText('Prières');
  }
  await tabs.getByRole('link', { name: 'Heures' }).click();
  await page.getByRole('link', { name: 'Horaires du mois' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mois' })).toBeFocused();
});

test('a method, a change of minutes and an iqama are kept', async ({ page }) => {
  await open(page, '/reglages');
  await page.getByRole('radio', { name: /15° \/ 15°/ }).check();
  await page.getByRole('button', { name: 'Augmenter, Asr' }).click();
  await page.getByRole('button', { name: 'Augmenter, Asr' }).click();
  for (let count = 0; count < 10; count++) await page.getByRole('button', { name: 'Augmenter, Iqama Asr' }).click();
  await expect(page.getByRole('group', { name: 'Iqama Asr' })).toContainText('Prière à 16:35');
  await page.reload();
  await page.getByRole('link', { name: "Retour à l'accueil" }).click();
  await expect(page.getByText('16:25').first()).toBeVisible();
  await expect(page.getByText('dans 1 h 31, iqama à 16:35')).toBeVisible();
  await expect(page.getByRole('listitem').first()).toContainText('06:28');
});

test.describe('travel', () => {
  test('a city far away has its own clock', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: 'Dakar, changer de lieu' }).click();
    await page.getByRole('searchbox', { name: 'Ville ou pays' }).fill('jakarta');
    await page.getByRole('button', { name: /^Jakarta/ }).click();
    await expect(page.getByRole('link', { name: 'Jakarta, changer de lieu' })).toBeVisible();
    // 21:54 there: the prayers of the day are over.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fajr demain');
    await page.reload();
    await expect(page.getByRole('link', { name: 'Jakarta, changer de lieu' })).toBeVisible();
  });

  test('says what to do when no city matches', async ({ page }) => {
    await open(page, '/voyage');
    await page.getByRole('searchbox').fill('zzzz');
    await expect(page.getByText('Aucune ville trouvée')).toBeVisible();
  });

  test('uses the position of the phone', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 14.864, longitude: -15.879 });
    await open(page, '/voyage');
    await page.getByRole('button', { name: 'Utiliser ma position' }).click();
    await expect(page.getByRole('link', { name: 'Touba, changer de lieu' })).toBeVisible();
  });

  test('explains a refused position', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_found, failed) => {
        failed?.({ code: 1 } as GeolocationPositionError);
      };
    });
    await open(page, '/voyage');
    await page.getByRole('button', { name: 'Utiliser ma position' }).click();
    await expect(page.getByRole('alert')).toContainText('La position est refusée');
  });

  test('saves the mosques of a city, then removes them', async ({ page }) => {
    let calls = 0;
    await page.route(/overpass/, async (route) => {
      calls++;
      // The first server is busy, as often in real life.
      if (calls === 1) return route.fulfill({ status: 504, body: 'busy' });
      return route.fulfill({
        json: { elements: [{ lat: 41.0054, lon: 28.9768, tags: { name: 'Sultan Ahmet Camii' } }] },
        headers: { 'access-control-allow-origin': '*' },
      });
    });
    await open(page, '/voyage');
    await page.getByRole('button', { name: 'Enregistrer Istanbul' }).click();
    await expect(page.getByRole('button', { name: 'Retirer Istanbul du téléphone' })).toBeVisible();
    await page.getByRole('button', { name: /^Istanbul/ }).click();
    await page.getByRole('link', { name: 'Mosquées' }).click();
    await expect(page.getByText('Sultan Ahmet Camii')).toBeVisible();
    await page.goto('/#/voyage');
    await page.getByRole('button', { name: 'Retirer Istanbul du téléphone' }).click();
    await expect(page.getByRole('button', { name: 'Enregistrer Istanbul' })).toBeVisible();
  });

  test('explains that no server answers', async ({ page }) => {
    await page.route(/overpass/, (route) => route.abort());
    await open(page, '/voyage');
    await page.getByRole('button', { name: 'Enregistrer Paris' }).click();
    await expect(page.getByText('Aucun serveur de carte ne répond')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer Paris' })).toBeEnabled();
  });
});

test.describe('qibla', () => {
  test('without a compass, gives the angle and the check with the sun', async ({ page }) => {
    await open(page, '/qibla', '2026-12-24T16:06:00Z');
    await expect(page.getByText('À 74° du nord')).toBeVisible();
    await expect(page.getByText('puis tournez de 25° vers la droite')).toBeVisible();
    await expect(page.getByText(/6\s?070 km/)).toBeVisible();
  });

  test('with a compass, tells how to turn, and when to stop', async ({ page }) => {
    await open(page, '/qibla');
    await expect(page.getByText('À 74° du nord')).toBeVisible();
    // The magnetic north is about 5° west of the true one in Dakar.
    await expect(async () => {
      await pointTo(page, 40);
      const text = await page.locator('.headline').textContent();
      const degrees = Number(/(\d+)/.exec(text ?? '')?.[1]);
      expect(degrees).toBeGreaterThan(36);
      expect(degrees).toBeLessThan(42);
    }).toPass();
    await expect(page.getByText('vers la droite', { exact: true })).toBeVisible();
    await pointTo(page, 120);
    await expect(page.getByText('vers la gauche', { exact: true })).toBeVisible();
    await pointTo(page, 79);
    await expect(page.getByRole('status')).toHaveText('Vous êtes face à la qibla');
  });

  test('no advice about the sun at night', async ({ page }) => {
    await open(page, '/qibla', '2026-12-24T22:00:00Z');
    await expect(page.getByText('À 74° du nord')).toBeVisible();
    await expect(page.getByText('Vérifiez avec le soleil')).toBeHidden();
  });
});

test.describe('mosques', () => {
  test('lists the closest ones of Dakar with a route', async ({ page }) => {
    await open(page, '/mosquees');
    await expect(page.getByRole('listitem')).toHaveCount(5);
    const route = page.getByRole('link', { name: /^Y aller/ }).first();
    await expect(route).toHaveAttribute(
      'href',
      /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=14\.\d+,-17\.\d+$/,
    );
    await page.getByRole('button', { name: 'Voir plus de mosquées' }).click();
    await expect(page.getByRole('listitem')).toHaveCount(25);
    await expect(page.getByRole('link', { name: 'les contributeurs d’OpenStreetMap' })).toBeVisible();
  });

  test('elsewhere, offers to download them', async ({ page }) => {
    await page.route(/overpass/, (route) =>
      route.fulfill({ json: { elements: [] }, headers: { 'access-control-allow-origin': '*' } }),
    );
    await open(page, '/voyage');
    await page.getByRole('button', { name: /^Paris/ }).click();
    await page.getByRole('link', { name: 'Mosquées' }).click();
    await page.getByRole('button', { name: 'Télécharger les mosquées' }).click();
    await expect(page.getByRole('heading', { name: 'Aucune mosquée connue autour de Paris' })).toBeVisible();
  });
});

test('the month opens on today and downloads as a PDF', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
  await open(page, '/mois');
  await expect(page.locator('[aria-current=date]')).toBeInViewport();
  await expect(page.locator('[aria-current=date]')).toContainText('je 24');
  await page.getByRole('button', { name: 'Mois suivant' }).click();
  await expect(page.getByRole('heading', { name: 'Janvier 2027' })).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Partager le mois en PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('priere-dakar-2027-01.pdf');
  expect((await readFile(await download.path())).subarray(0, 5).toString()).toBe('%PDF-');
});

test('an unknown address goes home, and damaged settings do not block the app', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('suhayl', '{"place":{"name":3},"method":"isna"');
  });
  await open(page, '/nowhere');
  await expect(page.getByRole('link', { name: 'Dakar, changer de lieu' })).toBeVisible();
});

test('carries its name in the browser, on the phone and in the settings', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Suhayl');
  const manifest = (await (await request.get('/manifest.webmanifest')).json()) as { name: string; short_name: string };
  expect([manifest.name, manifest.short_name]).toEqual(['Suhayl', 'Suhayl']);
  await page.goto('/#/reglages');
  await expect(page.getByText('L’étoile qui guidait les voyageurs')).toBeVisible();
  await expect(page.locator('.signature .seal')).toBeVisible();
  for (const icon of ['/favicon.svg', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png']) {
    expect((await request.get(icon)).headers()['content-type'], icon).toContain('image/');
  }
});
