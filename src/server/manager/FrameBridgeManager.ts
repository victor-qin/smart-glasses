import type { User } from "../session/User";

interface LatestFrame {
  buffer: Buffer;
  mimeType: string;
  timestamp: number;
}

/**
 * FrameBridgeManager — continuously captures frames from the glasses camera
 * and holds the latest one in memory for the bridge HTTP endpoint.
 *
 * Unlike PhotoManager (which stores every photo and broadcasts via SSE),
 * this keeps exactly one frame and overwrites it each capture cycle.
 */
export class FrameBridgeManager {
  private latestFrame: LatestFrame | null = null;
  private captureInterval: ReturnType<typeof setInterval> | null = null;
  private capturing = false;

  constructor(
    private user: User,
    private intervalMs: number = 500,
  ) {}

  start(): void {
    if (this.captureInterval) return;

    this.captureInterval = setInterval(() => {
      void this.captureOne();
    }, this.intervalMs);

    console.log(
      `[FrameBridge] Started continuous capture for ${this.user.userId} ` +
        `(~${(1000 / this.intervalMs).toFixed(1)} FPS target)`,
    );
  }

  private async captureOne(): Promise<void> {
    if (this.capturing) return;

    const session = this.user.appSession;
    if (!session) return;

    this.capturing = true;
    try {
      const photo = await session.camera.requestPhoto();
      this.latestFrame = {
        buffer: photo.buffer,
        mimeType: photo.mimeType,
        timestamp: Date.now(),
      };
    } catch (err) {
      console.warn(
        `[FrameBridge] Capture failed:`,
        err instanceof Error ? err.message : err,
      );
    } finally {
      this.capturing = false;
    }
  }

  getLatestFrame(): LatestFrame | null {
    return this.latestFrame;
  }

  isReady(): boolean {
    return this.user.appSession !== null && this.latestFrame !== null;
  }

  stop(): void {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
      console.log(`[FrameBridge] Stopped for ${this.user.userId}`);
    }
  }

  destroy(): void {
    this.stop();
    this.latestFrame = null;
  }
}
