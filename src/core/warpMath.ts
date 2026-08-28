import type { WarpState } from "./types";

export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** 加速感のあるイージング(WARP_OUT 用) */
export function easeInCubic(p: number): number {
  const c = clamp01(p);
  return c * c * c;
}

/** 減速感のあるイージング(WARP_IN 用) */
export function easeOutCubic(p: number): number {
  const c = clamp01(p);
  return 1 - Math.pow(1 - c, 3);
}

/** スパイク光条の長さ係数。w=0 で 0、w=1 で最大(単調増加、TOS 風の鋭いカーブ) */
export function spikeLength(w: number): number {
  const c = clamp01(w);
  return Math.pow(c, 1.4);
}

/** 星の流れ速度倍率。w=0 で 1(等速)、単調増加 */
export function flowSpeed(w: number): number {
  return 1 + 3 * clamp01(w);
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** 光条色。w=0 で白、w=1 でオレングランドグロー寄り(FR-003) */
export function streakColor(w: number): Rgb {
  const c = clamp01(w);
  return { r: 1, g: 1 - 0.45 * c, b: 1 - 0.85 * c };
}

/**
 * 白フラッシュの包絡線(contracts/core.md 不変条件 7)。
 * WARP_OUT の終端付近で立ち上がり、AT_WARP / WARP_IN の開始から 500ms 以内に 0 へ減衰する。
 */
export function flashEnvelope(state: WarpState, progress: number, sinceMs: number): number {
  switch (state) {
    case "IDLE":
      return 0;
    case "WARP_OUT": {
      if (progress >= 1) return 1;
      const rise = clamp01((progress - 0.8) / 0.2);
      return rise * rise;
    }
    case "AT_WARP":
      return clamp01(1 - sinceMs / 500);
    case "WARP_IN":
      return clamp01(1 - sinceMs / 500);
  }
}
