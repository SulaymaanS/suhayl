import { expect, test } from 'vitest';
import { DEFAULTS, readState } from './store';

test('starts in Dakar with 18 and 17 degrees', () => {
  expect(readState(null)).toEqual(DEFAULTS);
  expect(DEFAULTS).toMatchObject({ method: 'mwl', place: { name: 'Dakar' } });
});

test('gives back what was stored', () => {
  const stored = { ...DEFAULTS, method: 'isna', offsets: { ...DEFAULTS.offsets, fajr: 5 } };
  expect(readState(JSON.stringify(stored))).toEqual(stored);
});

test('keeps the valid settings when another one is damaged', () => {
  const stored = JSON.stringify({ ...DEFAULTS, method: 'isna', place: { name: 'Nowhere', timeZone: 'Mars/Base' } });
  expect(readState(stored)).toMatchObject({ method: 'isna', place: { name: 'Dakar' } });
  expect(readState('not json')).toEqual(DEFAULTS);
  expect(readState('null')).toEqual(DEFAULTS);
});
