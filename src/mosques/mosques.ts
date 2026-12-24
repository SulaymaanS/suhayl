import { z } from 'zod';
import { type Coordinates, bearing, distanceKm } from '../geo.ts';

export interface Mosque extends Coordinates {
  name?: string;
}

export interface NearbyMosque extends Mosque {
  distance: number;
  bearing: number;
}

/** Compact form, for the bundled file and the saved cities: latitude, longitude, name. */
export const packedMosque = z.tuple([z.number(), z.number(), z.string()]);
export type PackedMosque = z.infer<typeof packedMosque>;

export const unpack = ([latitude, longitude, name]: PackedMosque): Mosque => ({
  latitude,
  longitude,
  ...(name && { name }),
});

const element = z.object({
  lat: z.number().optional(),
  lon: z.number().optional(),
  center: z.object({ lat: z.number(), lon: z.number() }).optional(),
  tags: z.record(z.string(), z.string()).optional(),
});
const answer = z.object({ elements: z.array(z.unknown()), remark: z.string().optional() });

const round = (value: number): number => Math.round(value * 1e5) / 1e5;

/** Reads an answer of the Overpass API of OpenStreetMap. */
export function parseOverpass(json: unknown): PackedMosque[] {
  const { elements, remark } = answer.parse(json);
  // The server answers 200 with a remark when it gave up half way.
  if (remark?.includes('error')) throw new Error(remark);
  return elements.flatMap((raw): PackedMosque[] => {
    const parsed = element.safeParse(raw);
    if (!parsed.success) return [];
    const { lat, lon, center, tags } = parsed.data;
    const latitude = lat ?? center?.lat;
    const longitude = lon ?? center?.lon;
    if (latitude === undefined || longitude === undefined) return [];
    const name = tags?.['name:fr'] ?? tags?.['name'] ?? tags?.['name:ar'] ?? '';
    return [[round(latitude), round(longitude), name.trim().slice(0, 80)]];
  });
}

export function nearby(from: Coordinates, mosques: readonly Mosque[], limit: number): NearbyMosque[] {
  return mosques
    .map((mosque) => ({ ...mosque, distance: distanceKm(from, mosque), bearing: bearing(from, mosque) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

const WALKING_KMH = 4.5;
/** Streets are longer than the straight line, by about 30 %. */
const DETOUR = 1.3;

export function walkingMinutes(distance: number): number {
  return Math.max(1, Math.round(((distance * DETOUR) / WALKING_KMH) * 60));
}

export function formatDistance(distance: number): string {
  if (distance < 0.995) return `${Math.max(10, Math.round(distance * 100) * 10)} m`;
  return `${distance.toLocaleString('fr-FR', { maximumFractionDigits: distance < 10 ? 1 : 0 })} km`;
}
