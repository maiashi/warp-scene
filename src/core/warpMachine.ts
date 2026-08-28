import type { WarpDerived, WarpDurations, WarpState } from "./types";
import { clamp01, easeInCubic, easeOutCubic, flashEnvelope } from "./warpMath";

/**
 * ワープ演出の状態機械(contracts/core.md)。
 * 時刻は update(now) で注入され、壁時計を保持しない(FR-005/010)。
 */
export class WarpMachine {
  private currentState: WarpState = "IDLE";
  private phaseStartedAt = 0;
  private lastNow = 0;
  private readonly durations: WarpDurations;

  constructor(options?: { durations?: Partial<WarpDurations> }) {
    this.durations = { warpOutMs: 2500, warpInMs: 2500, ...options?.durations };
  }

  get state(): WarpState {
    return this.currentState;
  }

  private enter(state: WarpState, now: number): void {
    this.currentState = state;
    this.phaseStartedAt = now;
  }

  /** IDLE のみ受理。それ以外は状態不変で false(排他、FR-005/006) */
  triggerWarpOut(): boolean {
    if (this.currentState !== "IDLE") return false;
    this.enter("WARP_OUT", this.lastNow);
    return true;
  }

  /** AT_WARP のみ受理。それ以外は状態不変で false(排他、FR-005/006) */
  triggerWarpIn(): boolean {
    if (this.currentState !== "AT_WARP") return false;
    this.enter("WARP_IN", this.lastNow);
    return true;
  }

  /** 毎フレーム呼び出す。経過時間で自動遷移し、派生値を返す */
  update(now: number): WarpDerived {
    this.lastNow = Math.max(this.lastNow, now);
    const since = this.lastNow - this.phaseStartedAt;

    switch (this.currentState) {
      case "IDLE":
        return { warpFactor: 0, flash: 0 };

      case "WARP_OUT": {
        const p = clamp01(since / this.durations.warpOutMs);
        if (p >= 1) {
          const outEnd = this.phaseStartedAt + this.durations.warpOutMs;
          this.enter("AT_WARP", outEnd);
          return {
            warpFactor: 1,
            flash: flashEnvelope("AT_WARP", 1, this.lastNow - outEnd),
          };
        }
        return {
          warpFactor: easeInCubic(p),
          flash: flashEnvelope("WARP_OUT", p, since),
        };
      }

      case "AT_WARP":
        return {
          warpFactor: 1,
          flash: flashEnvelope("AT_WARP", 1, since),
        };

      case "WARP_IN": {
        const p = clamp01(since / this.durations.warpInMs);
        if (p >= 1) {
          const inEnd = this.phaseStartedAt + this.durations.warpInMs;
          this.enter("IDLE", inEnd);
          return { warpFactor: 0, flash: 0 };
        }
        return {
          warpFactor: 1 - easeOutCubic(p),
          flash: flashEnvelope("WARP_IN", p, since),
        };
      }
    }
  }
}
