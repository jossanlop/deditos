import type { IndexedPoint, Point2D, PolygonFeatures } from "../types";
import { clamp, distance, inverseLerp } from "../utils/math";
import {
  polygonArea,
  polygonCentroid,
  polygonPerimeter,
} from "./polygon";

export class FeatureExtractor {
  private lastCentroid: Point2D | null = null;
  private lastTimestampMs: number | null = null;
  private motionSensitivity = 1.15;

  setMotionSensitivity(value: number): void {
    this.motionSensitivity = value;
  }

  reset(): void {
    this.lastCentroid = null;
    this.lastTimestampMs = null;
  }

  compute(
    polygon: Point2D[],
    fingertips: IndexedPoint[],
    timestampMs: number,
  ): { centroid: Point2D; features: PolygonFeatures } {
    const centroid = polygonCentroid(polygon);
    const area = polygonArea(polygon);
    const perimeter = polygonPerimeter(polygon);
    const distances = polygon.map((point) => distance(point, centroid));
    const averageDistance =
      distances.reduce((total, value) => total + value, 0) / distances.length;
    const distanceVariance =
      distances.reduce(
        (total, value) => total + (value - averageDistance) ** 2,
        0,
      ) / distances.length;
    const irregularity =
      averageDistance > 0
        ? clamp((Math.sqrt(distanceVariance) / averageDistance) * 1.7)
        : 0;

    const indexTip = fingertips.find((point) => point.index === 8);
    const pinkyTip = fingertips.find((point) => point.index === 20);
    const rotationVector =
      indexTip && pinkyTip
        ? Math.atan2(pinkyTip.y - indexTip.y, pinkyTip.x - indexTip.x)
        : 0;

    const deltaMs =
      this.lastTimestampMs === null ? 0 : timestampMs - this.lastTimestampMs;
    const centroidSpeed =
      this.lastCentroid && deltaMs > 0
        ? (distance(this.lastCentroid, centroid) / (deltaMs / 1000)) *
          this.motionSensitivity
        : 0;

    this.lastCentroid = centroid;
    this.lastTimestampMs = timestampMs;

    const features: PolygonFeatures = {
      area: clamp(area / 0.09),
      perimeter: clamp(perimeter / 1.8),
      centroidX: clamp(centroid.x),
      centroidY: clamp(centroid.y),
      spread: clamp(averageDistance / 0.18),
      rotation: inverseLerp(-Math.PI, Math.PI, rotationVector),
      irregularity,
      speed: clamp(centroidSpeed / 2.2),
    };

    return {
      centroid,
      features,
    };
  }
}
