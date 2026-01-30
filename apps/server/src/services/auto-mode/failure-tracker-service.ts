/**
 * FailureTrackerService - Tracks consecutive feature failures and retry decisions.
 *
 * Extracted from AutoModeService (ARCH-001, Step 6).
 * Manages a sliding window of failures to detect quota/API issues.
 */

export const CONSECUTIVE_FAILURE_THRESHOLD = 3;
export const FAILURE_WINDOW_MS = 60000; // 1 minute

export interface FailureRecord {
  timestamp: number;
  error: string;
}

export class FailureTrackerService {
  private consecutiveFailures: FailureRecord[] = [];
  private _pausedDueToFailures = false;

  get pausedDueToFailures(): boolean {
    return this._pausedDueToFailures;
  }

  set pausedDueToFailures(value: boolean) {
    this._pausedDueToFailures = value;
  }

  get failureCount(): number {
    return this.consecutiveFailures.length;
  }

  /**
   * Track a failure and return whether the auto loop should pause.
   */
  trackFailureAndCheckPause(errorInfo: { type: string; message: string }): boolean {
    const now = Date.now();

    this.consecutiveFailures.push({ timestamp: now, error: errorInfo.message });

    // Remove old failures outside the window
    this.consecutiveFailures = this.consecutiveFailures.filter(
      (f) => now - f.timestamp < FAILURE_WINDOW_MS
    );

    if (this.consecutiveFailures.length >= CONSECUTIVE_FAILURE_THRESHOLD) {
      return true;
    }

    if (errorInfo.type === 'quota_exhausted' || errorInfo.type === 'rate_limit') {
      return true;
    }

    return false;
  }

  /**
   * Reset failure tracking (called on manual restart or success).
   */
  reset(): void {
    this.consecutiveFailures = [];
    this._pausedDueToFailures = false;
  }

  /**
   * Record a successful completion to reset consecutive failure count.
   */
  recordSuccess(): void {
    this.consecutiveFailures = [];
  }
}
