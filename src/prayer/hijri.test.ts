import { expect, test } from 'vitest';
import { hijriDate } from './hijri';

const day = { year: 2026, month: 12, day: 24 };

test('names the hijri day', () => {
  expect(hijriDate(day, 0)).toBe('15 rajab 1448');
});

test('follows the correction of the user', () => {
  expect(hijriDate(day, -1)).toBe('14 rajab 1448');
  expect(hijriDate(day, 1)).toBe('16 rajab 1448');
});
