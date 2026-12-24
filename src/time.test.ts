import { expect, test } from 'vitest';
import { addDays, clock, dayAt, daysInMonth, duration } from './time';

test('reads the clock of the place', () => {
  const instant = new Date('2026-12-24T18:47Z');
  expect(clock(instant, 'Africa/Dakar')).toBe('18:47');
  expect(clock(instant, 'Asia/Jakarta')).toBe('01:47');
  expect(dayAt(instant, 'Asia/Jakarta')).toEqual({ year: 2026, month: 12, day: 25 });
  expect(clock(new Date('2026-12-24T00:05Z'), 'Africa/Dakar')).toBe('00:05');
});

test('crosses months and leap years', () => {
  expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({ year: 2027, month: 1, day: 1 });
  expect(addDays({ year: 2028, month: 3, day: 1 }, -1)).toEqual({ year: 2028, month: 2, day: 29 });
  expect(daysInMonth(2028, 2)).toBe(29);
});

test('counts down, rounding up', () => {
  expect(duration(89 * 60_000)).toBe('1 h 29');
  expect(duration(61 * 60_000)).toBe('1 h 01');
  expect(duration(25 * 60_000 + 1)).toBe('26 min');
  expect(duration(-5)).toBe('0 min');
});
