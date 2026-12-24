export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371;
export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/** An angle brought back between 0 and 360. */
export const normalize = (degrees: number): number => ((degrees % 360) + 360) % 360;

/** The shortest turn from one direction to another: positive to the right, negative to the left. */
export const turn = (from: number, to: number): number => normalize(to - from + 180) - 180;

export function distanceKm(from: Coordinates, to: Coordinates): number {
  const latitude = toRadians(to.latitude - from.latitude);
  const longitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(longitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** The direction to face, in degrees clockwise from true north. */
export function bearing(from: Coordinates, to: Coordinates): number {
  const longitude = toRadians(to.longitude - from.longitude);
  const start = toRadians(from.latitude);
  const end = toRadians(to.latitude);
  return normalize(
    toDegrees(
      Math.atan2(
        Math.sin(longitude) * Math.cos(end),
        Math.cos(start) * Math.sin(end) - Math.sin(start) * Math.cos(end) * Math.cos(longitude),
      ),
    ),
  );
}
