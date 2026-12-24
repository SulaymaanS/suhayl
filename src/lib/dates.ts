import { type Day, utcNoon } from '../time';

const long = new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('fr', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('fr', { weekday: 'short', timeZone: 'UTC' });

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** French writes "1er janvier", which the browsers leave out. */
export const longDate = (day: Day): string => capitalize(long.format(utcNoon(day)).replace(/ 1 /, ' 1er '));
export const monthName = (day: Day): string => capitalize(month.format(utcNoon(day)));
export const shortWeekday = (day: Day): string => weekday.format(utcNoon(day)).slice(0, 2);
export const isFriday = (day: Day): boolean => utcNoon(day).getUTCDay() === 5;
