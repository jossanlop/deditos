export const APP_CONFIG = {
  mediapipe: {
    wasmRoot:
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm",
    modelAssetPath:
      "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  },
  camera: {
    width: 1280,
    height: 720,
    frameRate: { ideal: 30, max: 30 },
  },
  tracking: {
    numHands: 1,
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
    fingertipIndices: [4, 8, 12, 16, 20],
  },
  controls: {
    baseSmoothing: 0.42,
    motionSensitivity: 1.15,
  },
} as const;

export const FINGERTIP_LABELS: Record<number, string> = {
  4: "Pulgar",
  8: "Indice",
  12: "Medio",
  16: "Anular",
  20: "Menique",
};
