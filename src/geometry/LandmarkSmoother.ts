import type { IndexedPoint, Landmark3D } from "../types";
import { lerp } from "../utils/math";

export class LandmarkSmoother {
  private previous = new Map<number, Landmark3D>();

  smooth(landmarks: Landmark3D[], factor: number): Landmark3D[] {
    return landmarks.map((landmark, index) => {
      const previous = this.previous.get(index);
      const smoothed = previous
        ? {
            x: lerp(previous.x, landmark.x, factor),
            y: lerp(previous.y, landmark.y, factor),
            z: lerp(previous.z, landmark.z, factor),
          }
        : landmark;

      this.previous.set(index, smoothed);
      return smoothed;
    });
  }

  pickFingertips(
    landmarks: Landmark3D[],
    indices: readonly number[],
  ): IndexedPoint[] {
    return indices
      .map((index) => landmarks[index])
      .filter((landmark): landmark is Landmark3D => Boolean(landmark))
      .map((landmark, listIndex) => ({
        index: indices[listIndex],
        x: landmark.x,
        y: landmark.y,
      }));
  }

  reset(): void {
    this.previous.clear();
  }
}
