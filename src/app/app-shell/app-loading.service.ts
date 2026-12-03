import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AppLoadingService {
  readonly activeRequests = signal(0);
  readonly navigating = signal(false);
  readonly visible = signal(false);

  private visibilityTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly showDelayMs = 180;

  beginRequest(): () => void {
    this.activeRequests.update(count => count + 1);
    this.updateVisibility();

    let completed = false;
    return () => {
      if (completed) {
        return;
      }

      completed = true;
      this.activeRequests.update(count => Math.max(0, count - 1));
      this.updateVisibility();
    };
  }

  setNavigating(navigating: boolean): void {
    this.navigating.set(navigating);
    this.updateVisibility();
  }

  private updateVisibility(): void {
    const active = this.navigating() || this.activeRequests() > 0;
    if (active) {
      if (!this.visible() && this.visibilityTimer === null) {
        this.visibilityTimer = setTimeout(() => {
          this.visibilityTimer = null;
          if (this.navigating() || this.activeRequests() > 0) {
            this.visible.set(true);
          }
        }, this.showDelayMs);
      }
      return;
    }

    if (this.visibilityTimer !== null) {
      clearTimeout(this.visibilityTimer);
      this.visibilityTimer = null;
    }
    this.visible.set(false);
  }
}
