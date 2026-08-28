import { describe, expect, it } from "vitest";
import { flashEnvelope } from "../../src/core/warpMath";

describe("flashEnvelope (WARP_IN side)", () => {
  it("peaks at 1 at the start of WARP_IN", () => {
    expect(flashEnvelope("WARP_IN", 0, 0)).toBe(1);
  });

  it("never exceeds 1", () => {
    expect(flashEnvelope("WARP_IN", 0, 0)).toBeLessThanOrEqual(1);
    expect(flashEnvelope("WARP_IN", 0.05, 50)).toBeLessThanOrEqual(1);
  });

  it("decays monotonically to 0 within 500ms", () => {
    expect(flashEnvelope("WARP_IN", 0.1, 250)).toBeCloseTo(0.5, 10);
    expect(flashEnvelope("WARP_IN", 0.2, 500)).toBe(0);
    expect(flashEnvelope("WARP_IN", 0.5, 1000)).toBe(0);
  });
});
