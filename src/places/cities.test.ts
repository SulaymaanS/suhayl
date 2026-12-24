import { expect, test } from 'vitest';
import file from './cities.json';
import { type CityFile, nearestCity, searchCities } from './cities';

const cities = file as unknown as CityFile;
const first = (text: string) => searchCities(cities, text, 5).map(({ name, countryCode }) => `${name} ${countryCode}`);

test('the first city found is the expected one', () => {
  expect(first('dakar')[0]).toBe('Dakar SN');
  expect(first('touba')[0]).toBe('Touba SN');
  expect(first('la mec')[0]).toBe('La Mecque SA');
  expect(first('paris')[0]).toBe('Paris FR');
  expect(first('fès')[0]).toBe('Fès MA');
});

test('finds without accents, by original name and by country', () => {
  expect(first('thies')[0]).toBe('Thiès SN');
  expect(first('makkah')[0]).toBe('La Mecque SA');
  expect(first('senegal')[0]).toBe('Dakar SN');
  expect(first('  ')).toEqual([]);
});

test('names the closest city and its time zone', () => {
  expect(nearestCity(cities, { latitude: 14.86, longitude: -15.87 })).toMatchObject({
    name: 'Touba',
    timeZone: 'Africa/Dakar',
  });
});

test('every time zone is known to the browser engine', () => {
  for (const timeZone of cities.zones) expect(() => new Intl.DateTimeFormat('fr', { timeZone })).not.toThrow();
});
