import "./styles.css";
import { App } from "./app/App";

function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`No se encontro el elemento requerido: ${selector}`);
  }

  return element;
}

async function bootstrap(): Promise<void> {
  const app = new App({
    video: requiredElement<HTMLVideoElement>("#camera-feed"),
    canvas: requiredElement<HTMLCanvasElement>("#overlay-canvas"),
    startCameraButton: requiredElement<HTMLButtonElement>("#start-camera-button"),
    startAudioButton: requiredElement<HTMLButtonElement>("#start-audio-button"),
    smoothingRange: requiredElement<HTMLInputElement>("#smoothing-range"),
    motionRange: requiredElement<HTMLInputElement>("#motion-range"),
    debugOutput: requiredElement<HTMLPreElement>("#debug-output"),
    modelStatus: requiredElement<HTMLElement>("#model-status"),
    cameraStatus: requiredElement<HTMLElement>("#camera-status"),
    audioStatus: requiredElement<HTMLElement>("#audio-status"),
    trackingStatus: requiredElement<HTMLElement>("#tracking-status"),
  });

  await app.initialize();
}

void bootstrap();
