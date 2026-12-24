import { toRadians } from '../geo';

export interface Point {
  x: number;
  y: number;
}

/** A point at an angle counted clockwise from the top of the drawing. */
export const polar = (angle: number, radius: number, x: number, y: number): Point => ({
  x: Math.round((x + radius * Math.sin(toRadians(angle))) * 100) / 100,
  y: Math.round((y - radius * Math.cos(toRadians(angle))) * 100) / 100,
});

/** Pushes apart the dots that would cover each other, moving each as little as possible. */
export function spread(points: readonly Point[], gap: number): Point[] {
  const moved = points.map((point) => ({ ...point }));
  for (let round = 0; round < 60; round++) {
    moved.forEach((a, index) => {
      for (const b of moved.slice(index + 1)) {
        const distance = Math.hypot(b.x - a.x, b.y - a.y);
        if (distance >= gap - 0.01) continue;
        // Two dots at the same place: any direction will do.
        const [dx, dy] = distance > 0.01 ? [(b.x - a.x) / distance, (b.y - a.y) / distance] : [1, 0];
        const push = (gap - distance) / 2;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    });
  }
  return moved;
}

/** The place on a circle that is the farthest from the dots, so that a label stays readable. */
export function freeSpot(radius: number, center: Point, dots: readonly Point[]): Point {
  const gap = (spot: Point) => Math.min(...dots.map((dot) => Math.hypot(dot.x - spot.x, dot.y - spot.y)));
  return [200, 160, 235, 125, 305, 55, 340, 20]
    .map((angle) => polar(angle, radius, center.x, center.y))
    .reduce((best, spot) => (gap(spot) > gap(best) + 1 ? spot : best));
}

/** The eight-pointed star of the app, drawn around the origin. */
export function star(radius: number): string {
  const inner = radius * 0.7654;
  const corners = Array.from({ length: 16 }, (_, index) => polar(index * 22.5, index % 2 ? inner : radius, 0, 0));
  return `M${corners.map(({ x, y }) => `${x} ${y}`).join('L')}Z`;
}
