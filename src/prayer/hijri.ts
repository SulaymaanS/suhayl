import { type Day, addDays, utcNoon } from '../time';

const format = new Intl.DateTimeFormat('fr-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Computed calendar: the sighting of the moon may move it, hence the correction in days. */
export function hijriDate(day: Day, correction: number): string {
  const found = Object.fromEntries(
    format.formatToParts(utcNoon(addDays(day, correction))).map(({ type, value }) => [type, value]),
  );
  return `${found['day'] ?? ''} ${found['month'] ?? ''} ${found['year'] ?? ''}`;
}
