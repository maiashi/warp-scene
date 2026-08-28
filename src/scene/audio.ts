export type WarpSoundKind = "warp-out" | "warp-in";

/**
 * 効果音(FR-011)。CC 音源を同梱しないため、WebAudio による合成 whoosh(FR-011 許容の代替)。
 * ユーザー操作起点でのみ呼ばれ、再生拒否時は無音で演出を継続する。
 */
export class WarpAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  play(kind: WarpSoundKind): void {
    try {
      const ctx = this.ensureContext();
      if (ctx.state === "suspended") {
        void ctx.resume().catch((e) => console.error("[WarpAudio] resume failed", e));
      }

      const t0 = ctx.currentTime;
      const duration = 2.4;

      const source = ctx.createBufferSource();
      source.buffer = this.getNoise(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);

      if (kind === "warp-out") {
        filter.frequency.setValueAtTime(150, t0);
        filter.frequency.exponentialRampToValueAtTime(2800, t0 + 2.2);
        gain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.6);
        gain.gain.setValueAtTime(0.5, t0 + 1.5);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      } else {
        filter.frequency.setValueAtTime(2600, t0);
        filter.frequency.exponentialRampToValueAtTime(200, t0 + duration);
        gain.gain.exponentialRampToValueAtTime(0.55, t0 + 0.25);
        gain.gain.setValueAtTime(0.55, t0 + 1.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
        this.playArrivalThump(ctx, t0);
      }

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(t0);
      source.stop(t0 + duration + 0.05);
    } catch (e) {
      console.error("[WarpAudio] play failed", kind, e);
      this.ctx = null;
      this.noiseBuffer = null;
    }
  }

  private playArrivalThump(ctx: AudioContext, t0: number): void {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(70, t0);
    osc.frequency.exponentialRampToValueAtTime(28, t0 + 0.8);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.4, t0 + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 1);
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  private getNoise(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 3);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }
}
