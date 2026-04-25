import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { APP_CONFIG } from "../config";
import type { Landmark3D, RawTrackedHand } from "../types";

interface HandLandmarkerResultLike {
  landmarks?: Array<Array<{ x: number; y: number; z: number }>>;
  handednesses?: Array<Array<{ categoryName?: string; score?: number }>>;
}

export class HandTrackingService {
  private handLandmarker: HandLandmarker | null = null;
  private initPromise: Promise<void> | null = null;
  private lastVideoTime = -1;
  private lastResult: RawTrackedHand | null = null;

  init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        APP_CONFIG.mediapipe.wasmRoot,
      );

      try {
        this.handLandmarker = await this.createLandmarker(vision, "GPU");
      } catch {
        this.handLandmarker = await this.createLandmarker(vision, "CPU");
      }
    })();

    return this.initPromise;
  }

  detect(videoElement: HTMLVideoElement, nowMs: number): RawTrackedHand | null {
    if (!this.handLandmarker || videoElement.readyState < 2) {
      return null;
    }

    if (videoElement.currentTime === this.lastVideoTime) {
      return this.lastResult;
    }

    this.lastVideoTime = videoElement.currentTime;

    const result = this.handLandmarker.detectForVideo(
      videoElement,
      nowMs,
    ) as HandLandmarkerResultLike;

    const landmarks = result.landmarks?.[0];
    if (!landmarks) {
      this.lastResult = null;
      return null;
    }

    const handedness = result.handednesses?.[0]?.[0]?.categoryName ?? "Unknown";
    const confidence = result.handednesses?.[0]?.[0]?.score ?? 0;

    this.lastResult = {
      landmarks: landmarks.map(
        (landmark): Landmark3D => ({
          x: 1 - landmark.x,
          y: landmark.y,
          z: landmark.z,
        }),
      ),
      handedness,
      confidence,
    };

    return this.lastResult;
  }

  private createLandmarker(
    vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>,
    delegate: "GPU" | "CPU",
  ): Promise<HandLandmarker> {
    return HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: APP_CONFIG.mediapipe.modelAssetPath,
        delegate,
      },
      runningMode: "VIDEO",
      numHands: APP_CONFIG.tracking.numHands,
      minHandDetectionConfidence:
        APP_CONFIG.tracking.minHandDetectionConfidence,
      minHandPresenceConfidence:
        APP_CONFIG.tracking.minHandPresenceConfidence,
      minTrackingConfidence: APP_CONFIG.tracking.minTrackingConfidence,
    });
  }
}
