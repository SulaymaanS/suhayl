import { afterEach, expect, test, vi } from 'vitest';
import { downloadMosques, overpassQuery } from './download';

afterEach(() => {
  vi.unstubAllGlobals();
});

const center = { latitude: 41.008238, longitude: 28.978359 };
const signal = new AbortController().signal;

test('hides the exact position of the user', () => {
  expect(overpassQuery(center)).toContain('(around:12000,41.01,28.98)');
  expect(overpassQuery(center)).not.toContain('41.008');
});

test('tries the next server when one is busy or gives up half way', async () => {
  const answers = [
    new Response('busy', { status: 504 }),
    Response.json({ elements: [], remark: 'runtime error: timed out' }),
    Response.json({ elements: [{ lat: 41, lon: 29, tags: { name: 'A' } }] }),
  ];
  const fetch = vi.fn(() => Promise.resolve(answers.shift()));
  vi.stubGlobal('fetch', fetch);
  expect(await downloadMosques(center, signal)).toEqual([[41, 29, 'A']]);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test('fails when nobody answers', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
  await expect(downloadMosques(center, signal)).rejects.toThrow('No server answered');
});
