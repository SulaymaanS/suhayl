/** A calendar day, without a time or a time zone. */
export interface Day {
  year: number;
  month: number;
  day: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let found = formatters.get(timeZone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formatters.set(timeZone, found);
  }
  return found;
}

function parts(instant: Date, timeZone: string): Record<string, string> {
  return Object.fromEntries(
    formatter(timeZone)
      .formatToParts(instant)
      .map(({ type, value }) => [type, value]),
  );
}

/** The day it is at `instant` in a time zone, which may differ from the day of the phone. */
export function dayAt(instant: Date, timeZone: string): Day {
  const { year, month, day } = parts(instant, timeZone);
  return { year: Number(year), month: Number(month), day: Number(day) };
}

export function clock(instant: Date, timeZone: string): string {
  const { hour, minute } = parts(instant, timeZone);
  return `${hour ?? ''}:${minute ?? ''}`;
}

export function addDays({ year, month, day }: Day, count: number): Day {
  const date = new Date(Date.UTC(year, month - 1, day + count));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Noon UTC: far enough from midnight to print the same day everywhere when formatted in UTC. */
export function utcNoon({ year, month, day }: Day): Date {
  return new Date(Date.UTC(year, month - 1, day, 12));
}

/** "1 h 29" or "26 min". Rounded up, so that it never says 0 before the hour. */
export function duration(milliseconds: number): string {
  const minutes = Math.max(0, Math.ceil(milliseconds / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`;
}
