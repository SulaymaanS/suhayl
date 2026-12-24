import { MARGIN, createPdf } from '../lib/pdf';
import { isFriday, monthName, shortWeekday } from '../lib/dates';
import { type Day, clock, daysInMonth } from '../time';
import { METHOD_NAMES, NAMES } from './names';
import { type DayTimes, type Location, type PrayerSettings, dayTimes } from './times';

export interface MonthRow {
  day: Day;
  times: DayTimes | undefined;
}

export function monthRows(year: number, month: number, location: Location, settings: PrayerSettings): MonthRow[] {
  return Array.from({ length: daysInMonth(year, month) }, (_, index) => {
    const day = { year, month, day: index + 1 };
    return { day, times: dayTimes(day, location, settings) };
  });
}

/** "18° / 17°", and a word about the minutes moved by the user, so that a shared table never misleads. */
export function methodLabel({ method, offsets }: PrayerSettings): string {
  const isMoved = Object.values(offsets).some((minutes) => minutes !== 0);
  return `Méthode ${METHOD_NAMES[method].angles}${isMoved ? ', horaires ajustés' : ''}`;
}

const COLUMNS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function monthPdf(rows: MonthRow[], place: Location & { name: string }, settings: PrayerSettings): File {
  const first = rows[0]?.day ?? { year: 0, month: 1, day: 1 };
  const title = `Horaires de prière, ${place.name}`;
  const bytes = createPdf(`${title}, ${monthName(first)}`, (page) => {
    page.text(MARGIN, 64, 20, title, true);
    page.text(MARGIN, 84, 12, `${monthName(first)}. ${methodLabel(settings)}`);
    const x = (column: number) => 125 + column * 72;
    COLUMNS.forEach((name, column) => {
      page.text(x(column), 116, 10, name === 'sunrise' ? 'Lever' : NAMES[name].fr, true);
    });
    rows.forEach(({ day, times }, index) => {
      const y = 138 + index * 21;
      if (isFriday(day)) page.band(y - 14, 21);
      page.text(MARGIN + 6, y, 11, `${shortWeekday(day)} ${day.day}`, isFriday(day));
      COLUMNS.forEach((name, column) => {
        page.text(x(column), y, 11, times ? clock(times[name], place.timeZone) : '-');
      });
      page.line(y + 7);
    });
    page.text(MARGIN, 812, 9, 'Suhayl. Horaires calculés. En cas de différence, suivez votre mosquée.');
  });
  const slug = place.name
    .normalize('NFD')
    .replace(/[^a-z0-9]+/gi, '-')
    .toLowerCase();
  const month = `${first.year}-${String(first.month).padStart(2, '0')}`;
  return new File([bytes], `priere-${slug}-${month}.pdf`, { type: 'application/pdf' });
}
