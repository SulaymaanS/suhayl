import { describe, expect, test } from 'vitest';
import { clock } from '../time';
import { type Location, type PrayerSettings, dayTimes, nextPrayer } from './times';

const settings: PrayerSettings = { method: 'mwl', offsets: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } };
const dakar: Location = { latitude: 14.6928, longitude: -17.4467, timeZone: 'Africa/Dakar' };
const places: Record<string, Location> = {
  Dakar: dakar,
  Casablanca: { latitude: 33.5731, longitude: -7.5898, timeZone: 'Africa/Casablanca' },
  Paris: { latitude: 48.8566, longitude: 2.3522, timeZone: 'Europe/Paris' },
  Jakarta: { latitude: -6.2088, longitude: 106.8456, timeZone: 'Asia/Jakarta' },
  Istanbul: { latitude: 41.0082, longitude: 28.9784, timeZone: 'Europe/Istanbul' },
};

const minutes = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

describe('against an independent calculation (api.aladhan.com, method 3, read on 2026-12-24)', () => {
  test.each([
    ['Dakar', 2026, 12, 24, '06:15 07:32 13:09 16:23 18:47 19:59'],
    ['Dakar', 2026, 3, 21, '06:02 07:13 13:17 16:37 19:21 20:28'],
    ['Dakar', 2026, 6, 21, '05:22 06:42 13:12 16:37 19:42 20:57'],
    ['Casablanca', 2026, 12, 24, '06:03 07:32 12:30 15:10 17:28 18:52'],
    ['Casablanca', 2026, 6, 21, '04:37 06:21 13:32 17:16 20:44 22:21'],
    ['Paris', 2026, 12, 24, '06:46 08:43 12:50 14:41 16:58 18:48'],
    ['Paris', 2026, 3, 21, '05:05 06:52 12:58 16:18 19:05 20:46'],
    ['Paris', 2026, 6, 21, '03:26 05:47 13:52 18:10 21:58 00:11'],
    ['Istanbul', 2026, 6, 21, '03:24 05:32 13:06 17:07 20:40 22:38'],
    ['Jakarta', 2026, 12, 24, '04:21 05:37 11:52 15:19 18:07 19:18'],
    ['Jakarta', 2026, 6, 21, '04:46 06:01 11:54 15:16 17:47 18:58'],
    ['Istanbul', 2026, 12, 24, '06:47 08:27 13:04 15:23 17:40 19:14'],
  ])('%s %i-%i-%i', (name, year, month, day, expected) => {
    const place = places[name]!;
    const times = dayTimes({ year, month, day }, place, settings)!;
    const found = [times.fajr, times.sunrise, times.dhuhr, times.asr, times.maghrib, times.isha];
    found.forEach((time, index) => {
      const difference = Math.abs(minutes(clock(time, place.timeZone)) - minutes(expected.split(' ')[index]!));
      expect(difference, `time ${index}: ${clock(time, place.timeZone)}`).toBeLessThanOrEqual(
        // Its Asr is up to 2 minutes away near the equinoxes. The test of the shadow, in sun.test.ts, settles it.
        index === 3 ? 2 : 1,
      );
    });
  });
});

test('15 degrees puts Fajr later and Isha earlier than 18 and 17', () => {
  const day = { year: 2026, month: 12, day: 24 };
  const wide = dayTimes(day, dakar, settings)!;
  const narrow = dayTimes(day, dakar, { ...settings, method: 'isna' })!;
  expect(clock(narrow.fajr, 'UTC')).toBe('06:28');
  expect(clock(narrow.isha, 'UTC')).toBe('19:51');
  expect(narrow.maghrib).toEqual(wide.maghrib);
});

test('an offset moves only its own prayer', () => {
  const day = { year: 2026, month: 12, day: 24 };
  const before = dayTimes(day, dakar, settings)!;
  const after = dayTimes(day, dakar, { ...settings, offsets: { ...settings.offsets, fajr: 5 } })!;
  expect(after.fajr.getTime() - before.fajr.getTime()).toBe(5 * 60_000);
  expect({ ...after, fajr: 0 }).toEqual({ ...before, fajr: 0 });
});

test('gives nothing where the sun does not set', () => {
  const tromso = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' };
  expect(dayTimes({ year: 2026, month: 6, day: 21 }, tromso, settings)).toBeUndefined();
  expect(nextPrayer(new Date('2026-06-21T12:00Z'), tromso, settings)).toBeUndefined();
});

describe('next prayer', () => {
  test.each([
    ['2026-12-24T05:36Z', 'fajr', 24],
    ['2026-12-24T06:30Z', 'dhuhr', 24],
    ['2026-12-24T14:54Z', 'asr', 24],
    ['2026-12-24T18:21Z', 'maghrib', 24],
    ['2026-12-24T19:30Z', 'isha', 24],
    ['2026-12-24T21:00Z', 'fajr', 25],
  ])('at %s it is %s of day %i', (now, prayer, day) => {
    const next = nextPrayer(new Date(now), dakar, settings);
    expect([next?.prayer, next?.day.day]).toEqual([prayer, day]);
  });

  test('at the exact minute it moves on to the following one', () => {
    const { maghrib } = dayTimes({ year: 2026, month: 12, day: 24 }, dakar, settings)!;
    expect(nextPrayer(maghrib, dakar, settings)?.prayer).toBe('isha');
  });

  test('uses the day of the place, not the one of the phone', () => {
    // 23:00 on the 24th in Dakar, already the morning of the 25th in Jakarta.
    const next = nextPrayer(new Date('2026-12-24T23:00Z'), places['Jakarta']!, settings);
    expect([next?.prayer, next?.day.day]).toEqual(['dhuhr', 25]);
  });

  test('keeps Isha of the day before when it falls after midnight', () => {
    // 00:01 in Paris in June: Isha of the 21st is a few minutes away.
    const paris = places['Paris']!;
    const isha = dayTimes({ year: 2026, month: 6, day: 21 }, paris, settings)!.isha;
    const next = nextPrayer(new Date(isha.getTime() - 60_000), paris, settings);
    expect([next?.prayer, next?.day.day]).toEqual(['isha', 21]);
  });
});
