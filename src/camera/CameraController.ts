import { APP_CONFIG } from "../config";

export class CameraController {
  private stream: MediaStream | null = null;

  async start(videoElement: HTMLVideoElement): Promise<void> {
    if (this.stream) {
      return;
    }

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        width: { ideal: APP_CONFIG.camera.width },
        height: { ideal: APP_CONFIG.camera.height },
        frameRate: APP_CONFIG.camera.frameRate,
        facingMode: "user",
      },
    };

    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    videoElement.srcObject = this.stream;
    await videoElement.play();
  }

  stop(videoElement: HTMLVideoElement): void {
    for (const track of this.stream?.getTracks() ?? []) {
      track.stop();
    }

    this.stream = null;
    videoElement.srcObject = null;
  }
}
