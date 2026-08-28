# Contract: core モジュール(状態機械・純関数)

**Branch**: `001-warp-scene` | **Date**: 2026-08-28

`src/core/` の公開 API。Three.js・DOM に一切依存しないことが契約の一部。ユニットテスト( Red→Green )はこの契約に対して書く。

## 型

```ts
export type WarpState = "IDLE" | "WARP_OUT" | "AT_WARP" | "WARP_IN";

/** update() が毎フレーム返す視覚駆動値 */
export interface WarpDerived {
  warpFactor: number; // 0..1
  flash: number;      // 0..1
}

export interface WarpDurations {
  warpOutMs: number; // 既定 2500
  warpInMs: number;  // 既定 2500
}
```

## WarpMachine

```ts
export class WarpMachine {
  constructor(options?: { durations?: Partial<WarpDurations> });
  get state(): WarpState;
  /** IDLE のみ遷移を受理し true。それ以外は false(状態不変) */
  triggerWarpOut(): boolean;
  /** AT_WARP のみ遷移を受理し true。それ以外は false(状態不変) */
  triggerWarpIn(): boolean;
  /** 毎フレーム呼び出す。経過時間で自動遷移し、派生値を返す */
  update(nowMs: number): WarpDerived;
}
```

### 不変条件(テスト観点)

1. `triggerWarpOut()` は `state === "IDLE"` のときのみ成功する。成功時に状態は `"WARP_OUT"`。
2. `triggerWarpIn()` は `state === "AT_WARP"` のときのみ成功する。成功時に状態は `"WARP_IN"`。
3. `WARP_OUT` / `WARP_IN` 中のどちらの trigger も `false` を返し、状態を変えない(FR-005/006 排他)。
4. `WARP_OUT` 開始から `durations.warpOutMs` 経過後の `update()` は状態を `"AT_WARP"` にする。`WARP_IN` + `durations.warpInMs` 経過後は `"IDLE"`。
5. `AT_WARP` は時間経過では遷移しない(無期限、Clarifications 2026-08-28)。
6. `warpFactor`: `IDLE`=0 / `WARP_OUT` 中は単調非減少で 0→1 / `AT_WARP`=1 / `WARP_IN` 中は単調非増加で 1→0。常に [0,1]。
7. `flash`: ピークは 1 以下。`WARP_OUT` 終端付近と `WARP_IN` 開端付近でのみ >0 となり、ピークから 500ms 以内に 0 へ戻る。
8. 同一 `nowMs` に対する `update()` は同一の `WarpDerived` を返す(決定的)。
9. `nowMs` が逆行した場合も状態は破綻しない(遷移は進むのみ)。

## warpMath(純関数)

```ts
export const easeInCubic:  (p: number) => number;   // p∈[0,1]
export const easeOutCubic: (p: number) => number;   // p∈[0,1]
export const spikeLength:  (warpFactor: number) => number; // 0..1 → 0..max、単調増加
export const flowSpeed:    (warpFactor: number) => number; // 0..1 → >=1、単調増加
export const streakColor:  (warpFactor: number) => { r: number; g: number; b: number };
// w=0 で白(1,1,1)、w=1 でオレンジ寄り。単調補間。
```

### 不変条件

- すべての関数は時刻・外部状態に依存しない(同一入力→同一出力)。
- `easeInCubic(0)=0, easeInCubic(1)=1`、`easeOutCubic` も同様。両者とも [0,1] 単調。
- `spikeLength(0) = 0`、単調非減少。
- 入力が範囲外でも返り値は定義済みの値域に clamp される。
