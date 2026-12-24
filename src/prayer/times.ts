import {
  CalculationMethod,
  Coordinates as AdhanCoordinates,
  HighLatitudeRule,
  PolarCircleResolution,
  PrayerTimes,
} from 'adhan';
import type { Coordinates } from '../geo';
import { type Day, addDays, dayAt } from '../time';

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type Prayer = (typeof PRAYERS)[number];

export const METHODS = ['mwl', 'isna', 'france', 'makkah', 'egypt'] as const;
export type Method = (typeof METHODS)[number];

export interface PrayerSettings {
  method: Method;
  /** Minutes added to each computed time, to follow a mosque. */
  offsets: Record<Prayer, number>;
}

/** Somewhere to compute times for. The time zone is the one of the place, not of the phone. */
export interface Location extends Coordinates {
  timeZone: string;
}

export type DayTimes = Record<Prayer | 'sunrise', Date>;

function parameters(method: Method) {
  switch (method) {
    case 'mwl':
      return CalculationMethod.MuslimWorldLeague();
    case 'makkah':
      return CalculationMethod.UmmAlQura();
    case 'egypt':
      return CalculationMethod.Egyptian();
    case 'isna':
    case 'france': {
      const custom = CalculationMethod.Other();
      custom.fajrAngle = custom.ishaAngle = method === 'isna' ? 15 : 12;
      return custom;
    }
  }
}

/** Near the poles some times do not exist on some days: `undefined` then, rather than a wrong hour. */
export function dayTimes(day: Day, location: Location, settings: PrayerSettings): DayTimes | undefined {
  const coordinates = new AdhanCoordinates(location.latitude, location.longitude);
  const chosen = parameters(settings.method);
  chosen.adjustments = { ...settings.offsets, sunrise: 0 };
  // Where twilight lasts all night, as in Paris in June, Fajr and Isha take a share of the night.
  chosen.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  chosen.polarCircleResolution = PolarCircleResolution.Unresolved;
  // The library reads the calendar day of this date in the time zone of the phone.
  const { fajr, sunrise, dhuhr, asr, maghrib, isha } = new PrayerTimes(
    coordinates,
    new Date(day.year, day.month - 1, day.day, 12),
    chosen,
  );
  const times = { fajr, sunrise, dhuhr, asr, maghrib, isha };
  return Object.values(times).some((time) => Number.isNaN(time.getTime())) ? undefined : times;
}

export interface NextPrayer {
  prayer: Prayer;
  at: Date;
  /** The day whose times are shown: tomorrow once Isha has begun. */
  day: Day;
}

export function nextPrayer(now: Date, location: Location, settings: PrayerSettings): NextPrayer | undefined {
  const today = dayAt(now, location.timeZone);
  // In summer, far from the equator, Isha of the day before may come after midnight.
  for (const shift of [-1, 0, 1]) {
    const day = addDays(today, shift);
    const times = dayTimes(day, location, settings);
    const prayer = times && PRAYERS.find((name) => times[name] > now);
    if (prayer) return { prayer, at: times[prayer], day };
  }
  return undefined;
}
