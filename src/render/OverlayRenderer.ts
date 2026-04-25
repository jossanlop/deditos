import { FINGERTIP_LABELS } from "../config";
import type { AppViewModel, Point2D } from "../types";

export class OverlayRenderer {
  constructor(
    private readonly videoElement: HTMLVideoElement,
    private readonly canvasElement: HTMLCanvasElement,
  ) {}

  render(viewModel: AppViewModel): void {
    const context = this.canvasElement.getContext("2d");
    if (!context) {
      return;
    }

    this.syncCanvasSize();

    context.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    this.drawVideo(context);

    if (!viewModel.hand) {
      this.drawIdleState(context, viewModel.fps);
      return;
    }

    const polygon = viewModel.hand.polygon.map((point) => this.toPixels(point));
    const fingertips = viewModel.hand.fingertips.map((point) => ({
      ...point,
      ...this.toPixels(point),
    }));
    const centroid = this.toPixels(viewModel.hand.centroid);

    context.save();
    context.lineJoin = "round";
    context.lineCap = "round";

    context.fillStyle = "rgba(255, 122, 61, 0.16)";
    context.strokeStyle = "#ff7a3d";
    context.lineWidth = 3;
    context.beginPath();

    polygon.forEach((point, index) => {
      if (index === 0) {
        context.moveTo(point.x, point.y);
      } else {
        context.lineTo(point.x, point.y);
      }
    });

    context.closePath();
    context.fill();
    context.stroke();

    for (const tip of fingertips) {
      context.beginPath();
      context.fillStyle = "#f7f1e7";
      context.strokeStyle = "#003b36";
      context.lineWidth = 2;
      context.arc(tip.x, tip.y, 8, 0, Math.PI * 2);
      context.fill();
      context.stroke();

      context.fillStyle = "#003b36";
      context.font = "12px Bahnschrift, 'Segoe UI', sans-serif";
      context.fillText(FINGERTIP_LABELS[tip.index] ?? `P${tip.index}`, tip.x + 12, tip.y - 10);
    }

    context.beginPath();
    context.fillStyle = "#82ffc3";
    context.arc(centroid.x, centroid.y, 6, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#f7f1e7";
    context.font = "13px Bahnschrift, 'Segoe UI', sans-serif";
    context.fillText(`FPS ${Math.round(viewModel.fps)}`, 18, 28);
    context.restore();
  }

  private syncCanvasSize(): void {
    const width = this.videoElement.videoWidth || this.videoElement.clientWidth;
    const height = this.videoElement.videoHeight || this.videoElement.clientHeight;

    if (width === 0 || height === 0) {
      return;
    }

    if (this.canvasElement.width !== width || this.canvasElement.height !== height) {
      this.canvasElement.width = width;
      this.canvasElement.height = height;
    }
  }

  private drawVideo(context: CanvasRenderingContext2D): void {
    const width = this.canvasElement.width;
    const height = this.canvasElement.height;

    if (!width || !height) {
      return;
    }

    context.save();
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(this.videoElement, 0, 0, width, height);
    context.restore();

    context.fillStyle = "rgba(0, 30, 26, 0.12)";
    context.fillRect(0, 0, width, height);
  }

  private drawIdleState(context: CanvasRenderingContext2D, fps: number): void {
    context.fillStyle = "rgba(247, 241, 231, 0.86)";
    context.font = "18px Bahnschrift, 'Segoe UI', sans-serif";
    context.fillText("Coloca una mano frente a la camara", 24, 36);
    context.font = "13px Bahnschrift, 'Segoe UI', sans-serif";
    context.fillText(`FPS ${Math.round(fps)}`, 24, 58);
  }

  private toPixels(point: Point2D): Point2D {
    return {
      x: point.x * this.canvasElement.width,
      y: point.y * this.canvasElement.height,
    };
  }
}
