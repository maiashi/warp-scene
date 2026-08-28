import { describe, expect, it } from "vitest";
import { WarpMachine } from "../../src/core/warpMachine";

describe("WarpMachine", () => {
  it("starts in IDLE with warpFactor 0 and flash 0", () => {
    const m = new WarpMachine();
    expect(m.state).toBe("IDLE");
    const d = m.update(0);
    expect(d.warpFactor).toBe(0);
    expect(d.flash).toBe(0);
  });

  it("triggerWarpOut succeeds only from IDLE", () => {
    const m = new WarpMachine();
    expect(m.triggerWarpOut()).toBe(true);
    expect(m.state).toBe("WARP_OUT");
    expect(m.triggerWarpOut()).toBe(false);
    expect(m.state).toBe("WARP_OUT");
  });

  it("triggerWarpIn is ignored unless AT_WARP", () => {
    const m = new WarpMachine();
    expect(m.triggerWarpIn()).toBe(false);
    expect(m.state).toBe("IDLE");
  });

  it("transitions to AT_WARP after warpOutMs", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    const d = m.update(2500);
    expect(m.state).toBe("AT_WARP");
    expect(d.warpFactor).toBe(1);
  });

  it("AT_WARP persists indefinitely", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    m.update(2500);
    const d = m.update(1_000_000);
    expect(m.state).toBe("AT_WARP");
    expect(d.warpFactor).toBe(1);
  });

  it("triggerWarpIn succeeds only from AT_WARP", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    m.update(2500);
    expect(m.triggerWarpOut()).toBe(false);
    expect(m.triggerWarpIn()).toBe(true);
    expect(m.state).toBe("WARP_IN");
  });

  it("returns to IDLE after warpInMs", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    m.update(2500);
    m.triggerWarpIn();
    const d = m.update(5000);
    expect(m.state).toBe("IDLE");
    expect(d.warpFactor).toBe(0);
    expect(d.flash).toBe(0);
  });

  it("warpFactor is monotonic non-decreasing during WARP_OUT", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    let prev = -1;
    for (let t = 0; t <= 2500; t += 100) {
      const d = m.update(t);
      expect(d.warpFactor).toBeGreaterThanOrEqual(prev);
      expect(d.warpFactor).toBeLessThanOrEqual(1);
      prev = d.warpFactor;
    }
  });

  it("warpFactor is monotonic non-increasing during WARP_IN", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    m.update(2500);
    m.triggerWarpIn();
    let prev = 2;
    for (let t = 2500; t <= 5000; t += 100) {
      const d = m.update(t);
      expect(d.warpFactor).toBeLessThanOrEqual(prev);
      expect(d.warpFactor).toBeGreaterThanOrEqual(0);
      prev = d.warpFactor;
    }
  });

  it("flash peaks near end of WARP_OUT and decays within 500ms of AT_WARP", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    const mid = m.update(2000);
    expect(mid.flash).toBe(0);
    const end = m.update(2500);
    expect(end.flash).toBeGreaterThan(0);
    expect(end.flash).toBeLessThanOrEqual(1);
    const decayed = m.update(3000);
    expect(decayed.flash).toBe(0);
  });

  it("flash peaks at start of WARP_IN and decays within 500ms", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    m.update(2500);
    m.triggerWarpIn();
    const start = m.update(2500);
    expect(start.flash).toBeGreaterThan(0);
    const later = m.update(3050);
    expect(later.flash).toBe(0);
  });

  it("update is deterministic for the same now", () => {
    const a = new WarpMachine();
    const b = new WarpMachine();
    a.triggerWarpOut();
    b.triggerWarpOut();
    expect(a.update(1200)).toEqual(b.update(1200));
  });

  it("does not regress state if now regresses", () => {
    const m = new WarpMachine();
    m.triggerWarpOut();
    m.update(2500);
    expect(m.state).toBe("AT_WARP");
    m.update(100);
    expect(m.state).toBe("AT_WARP");
  });

  it("supports custom durations", () => {
    const m = new WarpMachine({ durations: { warpOutMs: 100 } });
    m.triggerWarpOut();
    m.update(100);
    expect(m.state).toBe("AT_WARP");
  });
});
