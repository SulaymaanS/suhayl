import { type Coordinates, normalize, toDegrees, toRadians } from '../geo';

export interface SunPosition {
  /** Degrees above the horizon, negative below it. */
  altitude: number;
  /** Degrees clockwise from true north. */
  azimuth: number;
}

const J2000 = Date.UTC(2000, 0, 1, 12);

/** Low precision formula of the Astronomical Almanac: about 0.01° until 2050, plenty for a drawing. */
export function sunPosition(instant: Date, { latitude, longitude }: Coordinates): SunPosition {
  const days = (instant.getTime() - J2000) / 86_400_000;
  const anomaly = toRadians(357.529 + 0.98560028 * days);
  const mean = 280.459 + 0.98564736 * days;
  const ecliptic = toRadians(mean + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
  const obliquity = toRadians(23.439 - 0.00000036 * days);
  const ascension = Math.atan2(Math.cos(obliquity) * Math.sin(ecliptic), Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(ecliptic));
  const sidereal = toRadians((18.697374558 + 24.06570982441908 * days) * 15 + longitude);
  const hourAngle = sidereal - ascension;
  const phi = toRadians(latitude);
  const altitude = Math.asin(
    Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle),
  );
  const azimuth = Math.atan2(
    -Math.sin(hourAngle),
    Math.tan(declination) * Math.cos(phi) - Math.sin(phi) * Math.cos(hourAngle),
  );
  return { altitude: toDegrees(altitude), azimuth: normalize(toDegrees(azimuth)) };
}
