import { describe, expect, test } from 'vitest';
import { formatDistance, nearby, parseOverpass, unpack, walkingMinutes } from './mosques';
import senegal from './senegal.json';

describe('answer of the map server', () => {
  test('reads points and buildings, and prefers the French name', () => {
    const elements = [
      { type: 'node', lat: 14.7000049, lon: -17.4, tags: { name: 'Jumaa', 'name:fr': 'Mosquée A' } },
      { type: 'way', center: { lat: 14.8, lon: -17.5 }, tags: { religion: 'muslim' } },
      { type: 'relation', tags: { name: 'without a position' } },
      'garbage',
    ];
    expect(parseOverpass({ elements })).toEqual([
      [14.7, -17.4, 'Mosquée A'],
      [14.8, -17.5, ''],
    ]);
  });

  test('refuses a partial or foreign answer', () => {
    expect(() => parseOverpass({ elements: [], remark: 'runtime error: Query timed out' })).toThrow('timed out');
    expect(() => parseOverpass({ hello: 1 })).toThrow();
  });
});

test('sorts by distance and gives the direction', () => {
  const from = { latitude: 14.7, longitude: -17.4 };
  const found = nearby(from, [unpack([14.72, -17.4, 'far north']), unpack([14.7, -17.399, ''])], 5);
  expect(found.map(({ name }) => name)).toEqual([undefined, 'far north']);
  expect(found.map((mosque) => Math.round(mosque.bearing))).toEqual([90, 0]);
  expect(found[1]?.distance).toBeCloseTo(2.224, 2);
});

test('writes distances and walks', () => {
  expect(formatDistance(0.352)).toBe('350 m');
  expect(formatDistance(0.001)).toBe('10 m');
  expect(formatDistance(0.997)).toBe('1 km');
  expect(formatDistance(1.12)).toBe('1,1 km');
  expect(walkingMinutes(0.35)).toBe(6);
  expect(walkingMinutes(0)).toBe(1);
});

test('the bundled mosques are all in Senegal', () => {
  expect(senegal.mosques.length).toBeGreaterThan(2500);
  for (const [latitude, longitude] of senegal.mosques as [number, number, string][]) {
    expect(latitude > 12 && latitude < 17 && longitude > -18 && longitude < -11).toBe(true);
  }
});
