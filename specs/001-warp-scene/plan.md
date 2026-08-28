# Implementation Plan: ブラウザ・スタートレックTOS風ワープシーン

**Branch**: `001-warp-scene` | **Date**: 2026-08-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-warp-scene/spec.md`

## Summary

TOS 型エンタープライズ号(NCC-1701)が中央に浮かぶ星野シーンに、TOS 風のワープアウト/ワープイン演出(白いスパイク光条+オレングランドグロー、白フラッシュ)を与える SPA。演出は時間ベースの状態機械(IDLE → WARP_OUT → AT_WARP → WARP_IN → IDLE)が駆動し、星野は単一表現の連続的変形で点からスパイク光条へ変形する。技術面では Three.js(レンダリング/GLTF/Bloom)+ Vite(TypeScript)を採用し、状態機械・進行度計算を Three.js に依存しない純 TS モジュールとして分離して TDD(vitest、Red→Green)の対象とする。

## Technical Context

**Language/Version**: TypeScript ~5.9(Node.js 24.18.1 をツールチェーンとして使用)

**Primary Dependencies**: three ^0.185.1(GLTFLoader・OrbitControls・EffectComposer/UnrealBloomPass を含む)、vite ^8.2.2(開発サーバ/ビルド)

**Storage**: N/A(サーバなし・アセットはリポジトリ同梱)

**Testing**: vitest ^4.1.11(core ロジックのユニットテスト、Red→Green)。描画は手動確認チェックリスト(tasks.md に記載予定)

**Target Platform**: モダンデスクトップブラウザ(Chrome / Firefox / Safari 最新版、WebGL2)

**Project Type**: 単一ページの静的 Web アプリ(バックエンドなし)

**Performance Goals**: 60fps(1080p 目安、SC-003)

**Constraints**: アセット同梱によりオフライン動作可。モバイル最適化は範囲外(spec Assumptions)。演出は時間ベースでフレームレート非依存(FR-010)

**Scale/Scope**: 単一シーンの小規模デモ(目安 1,500 行未満、画面 1 枚)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` は未批准のテンプレート(原則・ゲートが未定義)のため、適用可能なゲートが存在しない → **PASS(N/A)**。

**Phase 1 設計後の再評価**: 変化なし。未批准テンプレートのままのためゲート違反は発生していない。AGENTS.md の規律(Spec Kit 順守・TDD Red→Green・T010 系タスクの順次実行)は本 plan の構造(純 TS core の分離、手動確認チェックリストの方針)と矛盾しない。

## Project Structure

### Documentation (this feature)

```text
specs/001-warp-scene/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
index.html                     # エントリ HTML(canvas + HUD コンテナ)
src/
├── main.ts                    # 起動・メインループ・モジュール配線
├── style.css                  # 最小限のスタイル(HUD/フラッシュオーバーレイ)
├── core/                      # 純TS(Three.js/DOM 非依存)…ユニットテスト対象
│   ├── types.ts               # WarpState・派生状態などの型定義
│   ├── warpMachine.ts         # 状態機械(排他・時間ベース遷移)
│   └── warpMath.ts            # warpFactor/flash/スパイク長などの純関数
├── scene/                     # Three.js に依存する描画(手動確認)
│   ├── starfield.ts           # 星野 Points + 光条モーフシェーダ(FR-003)
│   ├── ship.ts                # GLTF ロード・出現/消滅(FR-001/008/009)
│   ├── cameraRig.ts           # OrbitControls⇔演出アングル・シェイク(FR-007)
│   ├── postfx.ts              # EffectComposer + UnrealBloomPass(グロー)
│   └── audio.ts               # 効果音再生(ユーザー操作起点)(FR-011)
└── ui/
    └── hud.ts                 # ボタン・キーボード・エラー表示(FR-006/009)
public/
├── models/enterprise.glb      # TOS NCC-1701 モデル(同梱・出典を README 記載)
└── audio/                     # ワープ効果音(同梱・出典を README 記載)
tests/
└── unit/                      # core の vitest テスト(warpMachine / warpMath)
```

**Structure Decision**: 単一プロジェクト(Option 1 相当)を採用。既存システムに実行コードが存在しないため、このレイアウトを本 plan で新規に定義する。`src/core/` を Three.js・DOM に依存させないことが最重要の境界であり、TDD 規律(AGENTS.md)を成立させる分離点となる。`src/scene/` は core の派生値(warpFactor 等)を消費して描画するだけの受け身のモジュールにする。

## 既存アーキテクチャの確認

- リポジトリには実行コードが存在しない(空プロジェクト + `.specify/` スキャフォールド + `AGENTS.md` + `.opencode/` のみ)。
- よって「既存システムへの統合」はなく、技術設計は本 plan が初回のアーキテクチャ定義となる。
- 引き継ぐべき制約はプロセス面のみ: ①`specs/` の spec/plan/tasks 順守 ②TDD(Red→Green)③タスクは T010 系 ID の順に実行 ④3 連続ビルド失敗で自律停止・報告。

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

該当なし(ゲート違反なし)。
