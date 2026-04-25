import { CameraController } from "../camera/CameraController";
import { APP_CONFIG } from "../config";
import { FeatureExtractor } from "../geometry/FeatureExtractor";
import { LandmarkSmoother } from "../geometry/LandmarkSmoother";
import { orderPointsAroundCentroid } from "../geometry/polygon";
import { HandTrackingService } from "../hand-tracking/HandTrackingService";
import { ControlBus } from "../mapping/controlBus";
import { mapFeaturesToControls } from "../mapping/mapFeaturesToControls";
import { OverlayRenderer } from "../render/OverlayRenderer";
import type { AnalysedHandFrame, AppViewModel } from "../types";
import { round } from "../utils/math";
import { InternalAudioEngine } from "../audio/InternalAudioEngine";

interface AppElements {
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  startCameraButton: HTMLButtonElement;
  startAudioButton: HTMLButtonElement;
  smoothingRange: HTMLInputElement;
  motionRange: HTMLInputElement;
  debugOutput: HTMLPreElement;
  modelStatus: HTMLElement;
  cameraStatus: HTMLElement;
  audioStatus: HTMLElement;
  trackingStatus: HTMLElement;
}

export class App {
  private readonly camera = new CameraController();
  private readonly tracker = new HandTrackingService();
  private readonly smoother = new LandmarkSmoother();
  private readonly extractor = new FeatureExtractor();
  private readonly controlBus = new ControlBus();
  private readonly audioEngine = new InternalAudioEngine();
  private readonly renderer: OverlayRenderer;

  private running = false;
  private lastAnimationTimeMs = 0;
  private fps = 0;

  constructor(private readonly elements: AppElements) {
    this.renderer = new OverlayRenderer(elements.video, elements.canvas);

    this.controlBus.setSmoothing(APP_CONFIG.controls.baseSmoothing);
    this.extractor.setMotionSensitivity(APP_CONFIG.controls.motionSensitivity);

    this.elements.startCameraButton.addEventListener("click", () => {
      void this.handleStartCamera();
    });

    this.elements.startAudioButton.addEventListener("click", () => {
      void this.handleStartAudio();
    });

    this.elements.smoothingRange.addEventListener("input", () => {
      this.controlBus.setSmoothing(Number(this.elements.smoothingRange.value));
    });

    this.elements.motionRange.addEventListener("input", () => {
      this.extractor.setMotionSensitivity(Number(this.elements.motionRange.value));
    });
  }

  async initialize(): Promise<void> {
    try {
      await this.tracker.init();
      this.elements.modelStatus.textContent = "Listo";
      this.writeDebug(null, this.controlBus.snapshot());
    } catch (error) {
      this.elements.modelStatus.textContent = "Error";
      this.elements.trackingStatus.textContent =
        error instanceof Error ? error.message : "No se pudo cargar el modelo";
      throw error;
    }
  }

  private async handleStartCamera(): Promise<void> {
    if (this.running) {
      return;
    }

    this.elements.startCameraButton.disabled = true;
    this.elements.cameraStatus.textContent = "Solicitando permiso...";

    try {
      await this.camera.start(this.elements.video);
      this.running = true;
      this.elements.cameraStatus.textContent = "Activa";
      this.elements.startCameraButton.textContent = "Camara activa";
      this.lastAnimationTimeMs = performance.now();
      window.requestAnimationFrame((timestamp) => this.frame(timestamp));
    } catch (error) {
      this.elements.cameraStatus.textContent = "Error";
      this.elements.startCameraButton.disabled = false;
      this.elements.startCameraButton.textContent = "Reintentar camara";
      this.elements.trackingStatus.textContent =
        error instanceof Error ? error.message : "No se pudo abrir la camara";
    }
  }

  private async handleStartAudio(): Promise<void> {
    this.elements.startAudioButton.disabled = true;
    this.elements.audioStatus.textContent = "Inicializando...";

    try {
      await this.audioEngine.start();
      this.elements.audioStatus.textContent = "Activo";
      this.elements.startAudioButton.textContent = "Audio activo";
    } catch (error) {
      this.elements.audioStatus.textContent = "Error";
      this.elements.startAudioButton.disabled = false;
      this.elements.startAudioButton.textContent = "Reintentar audio";
      this.elements.trackingStatus.textContent =
        error instanceof Error ? error.message : "No se pudo arrancar el audio";
    }
  }

  private frame(timestampMs: number): void {
    if (!this.running) {
      return;
    }

    const deltaMs = timestampMs - this.lastAnimationTimeMs;
    this.lastAnimationTimeMs = timestampMs;
    this.fps = deltaMs > 0 ? 1000 / deltaMs : 0;

    const rawHand = this.tracker.detect(this.elements.video, timestampMs);
    const analysedHand = rawHand ? this.analyseHand(rawHand, timestampMs) : null;

    if (analysedHand) {
      const mappedControls = mapFeaturesToControls(analysedHand.features);
      this.controlBus.setTarget(mappedControls);
      this.elements.trackingStatus.textContent = analysedHand.handedness;
    } else {
      this.smoother.reset();
      this.extractor.reset();
      this.controlBus.easeToNeutral();
      this.elements.trackingStatus.textContent = "Sin mano";
    }

    const currentControls = this.controlBus.tick();
    this.audioEngine.applyControls(currentControls);

    const viewModel: AppViewModel = {
      hand: analysedHand,
      controls: currentControls,
      fps: this.fps,
    };

    this.renderer.render(viewModel);
    this.writeDebug(analysedHand, currentControls);

    window.requestAnimationFrame((nextTimestamp) => this.frame(nextTimestamp));
  }

  private analyseHand(rawHand: {
    landmarks: Array<{ x: number; y: number; z: number }>;
    handedness: string;
    confidence: number;
  }, timestampMs: number): AnalysedHandFrame {
    const smoothingFactor = Number(this.elements.smoothingRange.value);
    const smoothedLandmarks = this.smoother.smooth(rawHand.landmarks, smoothingFactor);
    const fingertips = this.smoother.pickFingertips(
      smoothedLandmarks,
      APP_CONFIG.tracking.fingertipIndices,
    );
    const polygon = orderPointsAroundCentroid(fingertips);
    const { centroid, features } = this.extractor.compute(
      polygon,
      fingertips,
      timestampMs,
    );

    return {
      fingertips,
      polygon,
      centroid,
      features,
      handedness: rawHand.handedness,
      confidence: rawHand.confidence,
    };
  }

  private writeDebug(hand: AnalysedHandFrame | null, controls: AppViewModel["controls"]): void {
    if (!hand) {
      this.elements.debugOutput.textContent = [
        "Sin mano detectada.",
        "",
        "Controles actuales:",
        `- drumsLevel: ${round(controls.drumsLevel)}`,
        `- bassLevel: ${round(controls.bassLevel)}`,
        `- synthLevel: ${round(controls.synthLevel)}`,
        `- filterCutoff: ${round(controls.filterCutoff)}`,
        `- fxWet: ${round(controls.fxWet)}`,
        `- stutterAmount: ${round(controls.stutterAmount)}`,
      ].join("\n");
      return;
    }

    this.elements.debugOutput.textContent = [
      `Handedness: ${hand.handedness} (${round(hand.confidence)})`,
      `FPS: ${round(this.fps, 1)}`,
      "",
      "Features:",
      `- area: ${round(hand.features.area)}`,
      `- perimeter: ${round(hand.features.perimeter)}`,
      `- centroidX: ${round(hand.features.centroidX)}`,
      `- centroidY: ${round(hand.features.centroidY)}`,
      `- spread: ${round(hand.features.spread)}`,
      `- rotation: ${round(hand.features.rotation)}`,
      `- irregularity: ${round(hand.features.irregularity)}`,
      `- speed: ${round(hand.features.speed)}`,
      "",
      "Controls:",
      `- drumsLevel: ${round(controls.drumsLevel)}`,
      `- bassLevel: ${round(controls.bassLevel)}`,
      `- synthLevel: ${round(controls.synthLevel)}`,
      `- filterCutoff: ${round(controls.filterCutoff)}`,
      `- fxWet: ${round(controls.fxWet)}`,
      `- stutterAmount: ${round(controls.stutterAmount)}`,
    ].join("\n");
  }
}
