import type { Coordinates } from '../geo';
import { distanceKm } from '../geo';
import type { Location } from '../prayer/times';

export interface Place extends Location {
  name: string;
  country: string;
  countryCode: string;
}

/** name, country code, latitude, longitude, index of the time zone, other name to search */
export type PackedCity = [string, string, number, number, number, (string | undefined)?];
export interface CityFile {
  zones: string[];
  countries: Record<string, string>;
  /** Largest first. */
  cities: PackedCity[];
}

export function unpackCity(file: CityFile, [name, code, latitude, longitude, zone]: PackedCity): Place {
  return {
    name,
    countryCode: code,
    country: file.countries[code] ?? code,
    latitude,
    longitude,
    timeZone: file.zones[zone] ?? 'UTC',
  };
}

export const simplify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Cities whose name starts with the text first, then those of a country that does. */
export function searchCities(file: CityFile, text: string, limit: number): Place[] {
  const wanted = simplify(text);
  if (!wanted) return [];
  const byName: PackedCity[] = [];
  const byCountry: PackedCity[] = [];
  const countries = new Set(
    Object.entries(file.countries)
      .filter(([, name]) => simplify(name).startsWith(wanted))
      .map(([code]) => code),
  );
  for (const city of file.cities) {
    const names = [city[0], city[5] ?? ''].map(simplify);
    if (names.some((name) => name.startsWith(wanted) || name.includes(` ${wanted}`))) byName.push(city);
    else if (countries.has(city[1])) byCountry.push(city);
  }
  return [...byName, ...byCountry].slice(0, limit).map((city) => unpackCity(file, city));
}

export function nearestCity(file: CityFile, from: Coordinates): Place | undefined {
  let best: PackedCity | undefined;
  let shortest = Infinity;
  for (const city of file.cities) {
    const distance = distanceKm(from, { latitude: city[2], longitude: city[3] });
    if (distance < shortest) [best, shortest] = [city, distance];
  }
  return best && unpackCity(file, best);
}
