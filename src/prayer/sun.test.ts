import { expect, test } from 'vitest';
import { toRadians } from '../geo';
import { type PrayerSettings, dayTimes } from './times';
import { sunPosition } from './sun';

const dakar = { latitude: 14.6928, longitude: -17.4467, timeZone: 'Africa/Dakar' };
const settings: PrayerSettings = { method: 'mwl', offsets: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } };
const times = dayTimes({ year: 2026, month: 12, day: 24 }, dakar, settings)!;

// The angles that define the prayers, found again by a formula that knows nothing about them.
test.each([
  ['fajr', -18],
  ['sunrise', -0.83],
  ['maghrib', -0.83],
  ['isha', -17],
] as const)('at %s the sun is at %d degrees', (name, altitude) => {
  expect(Math.abs(sunPosition(times[name], dakar).altitude - altitude)).toBeLessThan(0.3);
});

// Asr begins when a shadow is as long as its object, plus the shadow it had at noon.
test.each([
  ['Dakar', dakar, { year: 2026, month: 12, day: 24 }],
  ['Paris', { latitude: 48.8566, longitude: 2.3522, timeZone: 'Europe/Paris' }, { year: 2026, month: 3, day: 21 }],
])('Asr matches the length of the shadow in %s', (_name, place, day) => {
  const { dhuhr, asr } = dayTimes(day, place, settings)!;
  const shadow = (time: number) => 1 / Math.tan(toRadians(sunPosition(new Date(time), place).altitude));
  let noon = Infinity;
  for (let time = dhuhr.getTime() - 600_000; time < dhuhr.getTime() + 600_000; time += 5000)
    noon = Math.min(noon, shadow(time));
  let begin = dhuhr.getTime();
  while (shadow(begin) < noon + 1) begin += 5000;
  expect(Math.abs(asr.getTime() - begin)).toBeLessThan(60_000);
});

test('the sun is due south at noon in Dakar in December, and west of south after', () => {
  expect(Math.abs(sunPosition(times.dhuhr, dakar).azimuth - 180)).toBeLessThan(1);
  expect(sunPosition(times.asr, dakar).azimuth).toBeGreaterThan(220);
});
