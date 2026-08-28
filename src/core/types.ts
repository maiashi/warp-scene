export type WarpState = "IDLE" | "WARP_OUT" | "AT_WARP" | "WARP_IN";

/** update() が毎フレーム返す視覚駆動値(contracts/core.md) */
export interface WarpDerived {
  warpFactor: number; // 0..1
  flash: number; // 0..1
}

export interface WarpDurations {
  warpOutMs: number;
  warpInMs: number;
}
