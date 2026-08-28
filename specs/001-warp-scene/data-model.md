# Phase 1 Data Model: ブラウザ・スタートレックTOS風ワープシーン

**Branch**: `001-warp-scene` | **Date**: 2026-08-28

spec.md の Key Entities を実装可能な粒度に展開する。すべてのエンティティはインメモリのみ(永続化なし)。

## 1. WarpState(状態)

演出の進行状態。`src/core/types.ts` でユニオン型として定義。

| 値 | 意味 | ユーザーから見た画面 |
|----|------|---------------------|
| `IDLE` | 通常状態 | 船あり・通常の星野 |
| `WARP_OUT` | ワープアウト遷移中 | 星が光条化・加速、終端でフラッシュ+船消滅 |
| `AT_WARP` | ワープ中 | 船なし・光条が流れ続ける |
| `WARP_IN` | ワープイン遷移中 | 開端でフラッシュ+船出現、光条が減速して星に戻る |

### 状態遷移( FR-005 )

```text
IDLE ──triggerWarpOut()──▶ WARP_OUT ──warpOutMs 経過──▶ AT_WARP
AT_WARP ──triggerWarpIn()──▶ WARP_IN ──warpInMs 経過──▶ IDLE
```

- 遷移は `update(now)` 内で経過時間判定により発生する(時間ベース、FR-010)
- `AT_WARP` は自動遷移しない(Clarifications 2026-08-28)
- 遷移以外のトリガーは排他により無視される(FR-005/006)

## 2. WarpMachine(状態機械)

`src/core/warpMachine.ts`。Three.js/DOM に依存しない。

| フィールド | 型 | 説明 |
|-----------|----|------|
| `state` | `WarpState` | 現在状態(読み取り専用 getter) |
| `phaseStartedAt` | `number` | 現在状態への遷移時刻(ms) |
| `durations` | `{ warpOutMs, warpInMs }` | 遷移所要時間。既定 2,500ms ずつ。コンストラクタで上書き可 |

| メソッド | 戻り値 | 説明 |
|----------|--------|------|
| `triggerWarpOut()` | `boolean` | `IDLE` のとき `WARP_OUT` へ遷移し `true`。それ以外は状態不変で `false`(排他) |
| `triggerWarpIn()` | `boolean` | `AT_WARP` のとき `WARP_IN` へ遷移し `true`。それ以外は `false` |
| `update(now)` | `WarpDerived` | 経過時間判定で遷移し、派生値を返す(毎フレーム呼び出し) |

## 3. WarpDerived(派生値)

`update()` が毎フレーム返す視覚駆動値。**全演出はこの値の関数として表現される**(scene は状態名を直接解釈しない)。

| フィールド | 型 | 値域 | 定義 |
|-----------|----|------|------|
| `warpFactor` | `number` | 0〜1 | 光条化の度合い。`IDLE`=0、`WARP_OUT` で easeIn 系で 0→1(加速感)、`AT_WARP`=1、`WARP_IN` で easeOut 系で 1→0(減速感) |
| `flash` | `number` | 0〜1 | 白フラッシュの強さ。`WARP_OUT` の終端付近と `WARP_IN` の開端付近でピーク(=1)、減衰は 0.5 秒以内。それ以外 0 |

検証規則: 両者とも値域 [0,1] を厳守(warpMath の純関数で clamp)。`WARP_OUT` 中の `warpFactor` は単調非減少、`WARP_IN` 中は単調非増加。

## 4. warpMath(純関数群)

`src/core/warpMath.ts`。全関数は時刻に依存しない純関数。

| 関数 | シグネチャ | 性質(テスト観点) |
|------|-----------|-------------------|
| `easeInCubic` | `(p: number) => number` | p∈[0,1]、単調増加、f(0)=0, f(1)=1 |
| `easeOutCubic` | `(p: number) => number` | 同上 |
| `spikeLength` | `(w: number) => number` | w=0 で 0、w に対し単調増加、w=1 で最大値。TOS 風の短く鋭いカーブ |
| `flowSpeed` | `(w: number) => number` | w=0 で 1(等速)、単調増加 |
| `streakColor` | `(w: number) => {r,g,b}` | w=0 で白、w=1 でオレンジ寄り、単調補間 |
| `flashEnvelope` | `(state, phaseProgress, now - flashStartedAt)` | ピーク 1・減衰 ≤0.5s・それ以外 0 |

## 5. Starfield(星野)

`src/scene/starfield.ts`。単一 `THREE.Points`(R4 参照)。

| 属性/uniform | 型 | 説明 |
|--------------|----|------|
| `aPosition` | `vec3` | 星の初期位置(球殻状に約 3,000 点) |
| `aRadialDir` | `vec2` | 画面中心からの放射方向(視線に垂直な平面、初期化時に計算) |
| `aBrightness` / `aSeed` | `float` | 明るさ・個体差用シード |
| `uWarpFactor` | uniform `float` | `WarpDerived.warpFactor` |
| `uTime` | uniform `float` | 流れの進行(秒) |

検証規則: FR-003 — 別オブジェクトの差し替えを行わない(starfield 内で完結)。

## 6. Ship(船)

`src/scene/ship.ts`。

| フィールド | 型 | 説明 |
|-----------|----|------|
| `loadState` | `loading / ready / error` | GLTF ロード状態(FR-009 のエラー表示と Edge Case のロード中挙動に対応) |
| `visible` | `boolean` | `IDLE`/`WARP_OUT` 前半・`WARP_IN` 後半で true。フラッシュピークで切替 |

## 7. CameraRig(カメラ)

`src/scene/cameraRig.ts`。

| フィールド | 型 | 説明 |
|-----------|----|------|
| `mode` | `free / cinematic` | 通常=OrbitControls 有効、演出中=固定アングルへ遷移+微小シェイク(FR-007) |
| `savedView` | `{position, target}` | 演出開始時の視点。完了後の復帰先 |

## 8. AudioCue(効果音)

`src/scene/audio.ts`。

| フィールド | 型 | 説明 |
|-----------|----|------|
| `buffers` | `warp-out / warp-in` | 同梱音声(CC ライセンス。不成立時は WebAudio 合成、FR-011) |
| 再生起点 | — | `triggerWarpOut()/triggerWarpIn()` が `true` を返した直後のみ(ユーザー操作起点)。再生拒否時は無音で演出継続(Edge Case) |

## エンティティ関係

```text
User 操作(ボタン/Space)
        │
        ▼
  WarpMachine ──update(now)──▶ WarpDerived ──▶ Starfield / Ship / CameraRig / PostFX / Audio
        ▲                                                        │
        └────────────── 毎フレーム(main.ts のループ) ◀──────────┘
```

UI(HUD)は `WarpMachine.state` からボタン有効/無効を導出する( contracts/hud.md )。
