import type { ControlValues, PolygonFeatures } from "../types";
import { clamp } from "../utils/math";

export function mapFeaturesToControls(
  features: PolygonFeatures,
): ControlValues {
  const synthBias = clamp(features.centroidX);
  const drumsBias = clamp(1 - features.centroidX * 0.95);

  return {
    drumsLevel: clamp(0.25 + drumsBias * 0.85),
    bassLevel: clamp(0.18 + features.spread * 0.92),
    synthLevel: clamp(0.2 + synthBias * 0.85),
    filterCutoff: clamp(0.12 + features.area * 0.88),
    fxWet: clamp(0.08 + (1 - features.centroidY) * 0.72),
    stutterAmount: clamp(features.speed),
  };
}
