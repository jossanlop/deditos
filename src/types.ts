export interface Point2D {
  x: number;
  y: number;
}

export interface Landmark3D extends Point2D {
  z: number;
}

export interface IndexedPoint extends Point2D {
  index: number;
}

export interface RawTrackedHand {
  landmarks: Landmark3D[];
  handedness: string;
  confidence: number;
}

export interface PolygonFeatures {
  area: number;
  perimeter: number;
  centroidX: number;
  centroidY: number;
  spread: number;
  rotation: number;
  irregularity: number;
  speed: number;
}

export interface AnalysedHandFrame {
  fingertips: IndexedPoint[];
  polygon: Point2D[];
  centroid: Point2D;
  features: PolygonFeatures;
  handedness: string;
  confidence: number;
}

export interface ControlValues {
  drumsLevel: number;
  bassLevel: number;
  synthLevel: number;
  filterCutoff: number;
  fxWet: number;
  stutterAmount: number;
}

export interface AppViewModel {
  hand: AnalysedHandFrame | null;
  controls: ControlValues;
  fps: number;
}
