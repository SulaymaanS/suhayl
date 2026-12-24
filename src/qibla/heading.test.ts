import { describe, expect, test } from 'vitest';
import { turn } from '../geo';
import { qibla, trueHeading } from './heading';

// Values of api.aladhan.com, read on 2026-12-24.
test.each([
  ['Dakar', 14.6928, -17.4467, 73.93],
  ['Paris', 48.8566, 2.3522, 119.16],
  ['Jakarta', -6.2088, 106.8456, 295.15],
])('qibla from %s', (_name, latitude, longitude, expected) => {
  expect(qibla({ latitude, longitude })).toBeCloseTo(expected, 1);
});

describe('heading of the phone', () => {
  test('Android counts alpha to the left', () => {
    expect(trueHeading({ alpha: 90, absolute: true }, 0, 0)).toBe(270);
  });
  test('an iPhone gives the heading itself', () => {
    expect(trueHeading({ alpha: 12, absolute: false, webkitCompassHeading: 50 }, 0, 0)).toBe(50);
  });
  test('corrects the magnetic north and the rotation of the screen', () => {
    expect(trueHeading({ alpha: 0, absolute: true }, 90, -6)).toBe(84);
  });
  test('refuses an angle that is not tied to the north', () => {
    expect(trueHeading({ alpha: 90, absolute: false }, 0, 0)).toBeUndefined();
    expect(trueHeading({ alpha: null, absolute: true }, 0, 0)).toBeUndefined();
  });
});

test('turns by the shortest side', () => {
  expect(turn(50, 74)).toBe(24);
  expect(turn(350, 10)).toBe(20);
  expect(turn(10, 350)).toBe(-20);
});
