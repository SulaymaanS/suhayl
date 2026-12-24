import { type Coordinates, bearing, normalize } from '../geo';

export const KAABA: Coordinates = { latitude: 21.4225, longitude: 39.8262 };

export const qibla = (from: Coordinates): number => bearing(from, KAABA);

/** The fields of a DeviceOrientationEvent that matter, with the one only Safari has. */
export interface Orientation {
  alpha: number | null;
  absolute: boolean;
  webkitCompassHeading?: number | undefined;
}

/**
 * Where the top of the screen points, in degrees from true north.
 * Phones measure from magnetic north, `declination` degrees away from it.
 */
export function trueHeading(event: Orientation, screenAngle: number, declination: number): number | undefined {
  const magnetic =
    event.webkitCompassHeading ?? (event.absolute && event.alpha !== null ? 360 - event.alpha : undefined);
  return magnetic === undefined || Number.isNaN(magnetic) ? undefined : normalize(magnetic + screenAngle + declination);
}
