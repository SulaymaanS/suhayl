import type { Coordinates } from '../geo';
import { type PackedMosque, parseOverpass } from './mosques';

/** Public servers of OpenStreetMap data, often busy: the next one is tried when one fails. */
const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const RADIUS_METERS = 12_000;
const LIMIT = 4000;
const PATIENCE = 40_000;

/** Two decimals, about one kilometre: the servers never learn the exact position of the user. */
const blur = (degrees: number): string => degrees.toFixed(2);

export function overpassQuery({ latitude, longitude }: Coordinates): string {
  const around = `(around:${RADIUS_METERS},${blur(latitude)},${blur(longitude)})`;
  return `[out:json][timeout:30];nwr["amenity"="place_of_worship"]["religion"="muslim"]${around};out center tags ${LIMIT};`;
}

export async function downloadMosques(center: Coordinates, signal: AbortSignal): Promise<PackedMosque[]> {
  const body = new URLSearchParams({ data: overpassQuery(center) });
  for (const server of SERVERS) {
    try {
      const response = await fetch(server, {
        method: 'POST',
        body,
        signal: AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)]),
      });
      if (response.ok) return parseOverpass(await response.json());
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  throw new Error('No server answered');
}
