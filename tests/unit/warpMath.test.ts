import { describe, expect, it } from "vitest";
import {
  easeInCubic,
  easeOutCubic,
  flashEnvelope,
  flowSpeed,
  spikeLength,
  streakColor,
} from "../../src/core/warpMath";

const assertMonotonicNonDecreasing = (f: (x: number) => number, from = 0, to = 1, steps = 50): void => {
  let prev = -Infinity;
  for (let i = 0; i <= steps; i++) {
    const v = f(from + ((to - from) * i) / steps);
    expect(v).toBeGreaterThanOrEqual(prev);
    prev = v;
  }
};

const assertMonotonicNonIncreasing = (f: (x: number) => number, from = 0, to = 1, steps = 50): void => {
  let prev = Infinity;
  for (let i = 0; i <= steps; i++) {
    const v = f(from + ((to - from) * i) / steps);
    expect(v).toBeLessThanOrEqual(prev);
    prev = v;
  }
};

describe("ease curves", () => {
  it("easeInCubic has endpoints 0/1 and is monotonic within [0,1]", () => {
    expect(easeInCubic(0)).toBe(0);
    expect(easeInCubic(1)).toBe(1);
    assertMonotonicNonDecreasing(easeInCubic);
    for (let i = 0; i <= 10; i++) {
      const v = easeInCubic(i / 10);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("easeOutCubic has endpoints 0/1 and is monotonic within [0,1]", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    assertMonotonicNonDecreasing(easeOutCubic);
  });
});

describe("spikeLength", () => {
  it("is 0 at warpFactor 0 and monotonic non-decreasing", () => {
    expect(spikeLength(0)).toBe(0);
    assertMonotonicNonDecreasing(spikeLength);
  });
});

describe("flowSpeed", () => {
  it("is 1 at warpFactor 0, >=1, and monotonic non-decreasing", () => {
    expect(flowSpeed(0)).toBe(1);
    assertMonotonicNonDecreasing(flowSpeed);
    expect(flowSpeed(0.5)).toBeGreaterThanOrEqual(1);
    expect(flowSpeed(1)).toBeGreaterThanOrEqual(flowSpeed(0.5));
  });
});

describe("streakColor", () => {
  it("is white at warpFactor 0", () => {
    const c = streakColor(0);
    expect(c.r).toBeCloseTo(1);
    expect(c.g).toBeCloseTo(1);
    expect(c.b).toBeCloseTo(1);
  });

  it("is orange-leaning at warpFactor 1", () => {
    const c = streakColor(1);
    expect(c.r).toBeGreaterThan(0.9);
    expect(c.g).toBeGreaterThan(0.3);
    expect(c.g).toBeLessThan(0.8);
    expect(c.b).toBeLessThan(0.4);
  });

  it("interpolates monotonically toward orange", () => {
    assertMonotonicNonIncreasing((w) => streakColor(w).g);
    assertMonotonicNonIncreasing((w) => streakColor(w).b);
    assertMonotonicNonDecreasing((w) => streakColor(w).r);
  });
});

describe("flashEnvelope (WARP_OUT side)", () => {
  it("is 0 before the last 20% of WARP_OUT", () => {
    expect(flashEnvelope("WARP_OUT", 0, 0)).toBe(0);
    expect(flashEnvelope("WARP_OUT", 0.5, 0)).toBe(0);
    expect(flashEnvelope("WARP_OUT", 0.79, 0)).toBe(0);
  });

  it("rises to peak 1 at the end of WARP_OUT and never exceeds 1", () => {
    expect(flashEnvelope("WARP_OUT", 1, 0)).toBe(1);
    expect(flashEnvelope("WARP_OUT", 0.9, 0)).toBeGreaterThan(0);
    expect(flashEnvelope("WARP_OUT", 0.9, 0)).toBeLessThanOrEqual(1);
  });

  it("decays to 0 within 500ms in AT_WARP", () => {
    expect(flashEnvelope("AT_WARP", 1, 0)).toBe(1);
    expect(flashEnvelope("AT_WARP", 1, 250)).toBeCloseTo(0.5, 10);
    expect(flashEnvelope("AT_WARP", 1, 500)).toBe(0);
    expect(flashEnvelope("AT_WARP", 1, 1000)).toBe(0);
  });

  it("is 0 in IDLE", () => {
    expect(flashEnvelope("IDLE", 0, 0)).toBe(0);
    expect(flashEnvelope("IDLE", 0, 9999)).toBe(0);
  });
});
