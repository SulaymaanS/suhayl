import { expect, test } from 'vitest';
import { freeSpot, polar, spread, star } from './polar';

test('angles go clockwise from the top', () => {
  expect(polar(0, 10, 0, 0)).toEqual({ x: 0, y: -10 });
  expect(polar(90, 10, 0, 0).x).toBe(10);
});

test('separates the dots, even at the same place', () => {
  const same = { x: 50, y: 50 };
  const dots = spread([same, same, { x: 55, y: 50 }, { x: 200, y: 0 }], 28);
  dots.forEach((a, index) => {
    for (const b of dots.slice(index + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(27);
  });
  expect(dots[3]).toEqual({ x: 200, y: 0 });
});

test('the star has eight points and closes', () => {
  const path = star(10);
  expect(path.split('L')).toHaveLength(16);
  expect(path).toMatch(/^M0 -10L.*Z$/);
});

test('a label keeps away from the dots', () => {
  const center = { x: 0, y: 0 };
  const below = polar(200, 60, 0, 0);
  const label = freeSpot(60, center, [below, polar(160, 60, 0, 0)]);
  expect(Math.hypot(label.x - below.x, label.y - below.y)).toBeGreaterThan(60);
});
