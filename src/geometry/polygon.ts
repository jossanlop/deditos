import type { Point2D } from "../types";
import { distance } from "../utils/math";

export function averagePoint(points: Point2D[]): Point2D {
  const total = points.reduce(
    (accumulator, point) => ({
      x: accumulator.x + point.x,
      y: accumulator.y + point.y,
    }),
    { x: 0, y: 0 },
  );

  return {
    x: total.x / points.length,
    y: total.y / points.length,
  };
}

export function orderPointsAroundCentroid(points: Point2D[]): Point2D[] {
  const center = averagePoint(points);

  return [...points].sort((a, b) => {
    const angleA = Math.atan2(a.y - center.y, a.x - center.x);
    const angleB = Math.atan2(b.y - center.y, b.x - center.x);
    return angleA - angleB;
  });
}

export function polygonArea(points: Point2D[]): number {
  let area = 0;

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }

  return Math.abs(area) * 0.5;
}

export function polygonPerimeter(points: Point2D[]): number {
  let perimeter = 0;

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    perimeter += distance(current, next);
  }

  return perimeter;
}

export function polygonCentroid(points: Point2D[]): Point2D {
  const areaFactor = polygonArea(points) * 6;

  if (areaFactor === 0) {
    return averagePoint(points);
  }

  let x = 0;
  let y = 0;

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const cross = current.x * next.y - next.x * current.y;
    x += (current.x + next.x) * cross;
    y += (current.y + next.y) * cross;
  }

  return {
    x: Math.abs(x / areaFactor),
    y: Math.abs(y / areaFactor),
  };
}
