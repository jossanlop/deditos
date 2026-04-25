import type { ControlValues } from "../types";
import { clamp, lerp } from "../utils/math";

export const NEUTRAL_CONTROLS: ControlValues = {
  drumsLevel: 0.72,
  bassLevel: 0.56,
  synthLevel: 0.42,
  filterCutoff: 0.38,
  fxWet: 0.16,
  stutterAmount: 0,
};

export class ControlBus {
  private current: ControlValues = { ...NEUTRAL_CONTROLS };
  private target: ControlValues = { ...NEUTRAL_CONTROLS };
  private smoothing = 0.18;

  setSmoothing(sourceSmoothing: number): void {
    this.smoothing = clamp(sourceSmoothing * 0.45, 0.05, 0.45);
  }

  setTarget(nextValues: Partial<ControlValues>): void {
    this.target = {
      ...this.target,
      ...nextValues,
    };
  }

  easeToNeutral(): void {
    this.target = { ...NEUTRAL_CONTROLS };
  }

  tick(): ControlValues {
    this.current = {
      drumsLevel: lerp(this.current.drumsLevel, this.target.drumsLevel, this.smoothing),
      bassLevel: lerp(this.current.bassLevel, this.target.bassLevel, this.smoothing),
      synthLevel: lerp(this.current.synthLevel, this.target.synthLevel, this.smoothing),
      filterCutoff: lerp(this.current.filterCutoff, this.target.filterCutoff, this.smoothing),
      fxWet: lerp(this.current.fxWet, this.target.fxWet, this.smoothing),
      stutterAmount: lerp(this.current.stutterAmount, this.target.stutterAmount, this.smoothing),
    };

    return { ...this.current };
  }

  snapshot(): ControlValues {
    return { ...this.current };
  }
}
