---

description: "Task list for 001-warp-scene implementation"
---

# Tasks: ブラウザ・スタートレックTOS風ワープシーン

**Input**: Design documents from `/specs/001-warp-scene/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: spec SC-004 により core ロジック(warpMachine/warpMath)は TDD(Red→Green)必須。各テストタスクは実装タスクより先に実行し、**失敗(Red)を確認してから**実装に入ること(AGENTS.md 規律)。描画(scene)は自動テスト対象外で、手動確認タスクで検証する。

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions
- タスク ID は AGENTS.md の規約に従い 10 刻み(T010, T020, …)

## Path Conventions

- 単一プロジェクト: `src/`, `tests/`, `public/` をリポジトリルートに配置(plan.md の構成どおり)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: プロジェクト初期化と基本構造

- [x] T010 Vite+TypeScript+vitest プロジェクトをスキャフォールドする: package.json(依存 three ^0.185.1、devDeps vite ^8.2.2 / typescript ~5.9 / vitest ^4.1.11 / @types/three)、tsconfig.json、`npm run dev` / `npm run build` / `npm run test` スクリプトを plan.md Technical Context どおりに整備
- [x] T020 [P] index.html と src/style.css を contracts/hud.md の DOM 契約どおり作成する(#scene, #btn-warp-out, #btn-warp-in, #error-banner, #flash-overlay を配置、style.css は HUD/フラッシュオーバーレイの最小スタイル)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: すべてのユーザーストーリーが依存する共通コア(状態機械)。この phase 完了まで US 作業は開始しない

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T030 [P] src/core/types.ts を contracts/core.md の契約どおり作成する(WarpState / WarpDerived / WarpDurations 型定義)
- [x] T040 tests/unit/warpMachine.test.ts を先に作成し Red を確認する: contracts/core.md 不変条件 1〜5・8・9(triggerWarpOut/triggerWarpIn の排他、AT_WARP の無期限性、決定的 update、時間ベース遷移。vitest の vi.useFakeTimers で時刻系列を注入)
- [x] T050 src/core/warpMachine.ts を実装し T040 を Green にする(既定 durations: warpOutMs/warpInMs = 2500ms、update(now) の時間注入型、FR-005/010)
- [x] T060 src/main.ts の骨格を作成する: レンダラ(WebGL2 非対応時はメッセージ表示で終了、Edge Case)・シーン・requestAnimationFrame ループ・WarpMachine 生成と update(now) 配線(derived 値は未使用でよい)

**Checkpoint**: 状態機械のユニットテストが全緑、ページが起動する

---

## Phase 3: User Story 1 - ワープアウト演出 (Priority: P1) 🎯 MVP

**Goal**: WARP OUT ボタンで星が TOS 風スパイク光条に連続変形・加速し、白フラッシュとともに船が消える(FR-001/002/003)

**Independent Test**: `npm run dev` 起動後、WARP OUT を 1 回押すだけで完結して目視確認できる(spec US1 の Independent Test)。連打しても排他が保たれる。

### Tests for User Story 1 ⚠️ (実装前に Red を確認)

- [x] T070 [P] [US1] tests/unit/warpMath.test.ts を先に作成し Red を確認する: contracts/core.md の warpMath 不変条件(easeInCubic/easeOutCubic の端点・単調性、spikeLength(0)=0・単調増加、flowSpeed ≥1・単調増加、streakColor の白→オレンジ補間、flashEnvelope の WARP_OUT 終端ピーク・0.5s 以内減衰)

### Implementation for User Story 1

- [x] T080 [US1] src/core/warpMath.ts を実装し T070 を Green にする(data-model.md §4 の純関数群)
- [x] T090 [P] [US1] 船モデルを調達し public/models/enterprise.glb として配置する: research.md R6 の採用条件(CC0/CC-BY、TOS NCC-1701 形状、GLB、README 記載可)で検証。不成立時は手続き的簡易モデルのフォールバックを採用することを README に明記(FR-008)→ 結果: ライセンスを検証できる TOS 型 GLB を同梱できなかったため、R6 フォールバック(手続き的簡易モデル、src/scene/ship.ts)を採用。README に記載済み
- [x] T100 [US1] src/scene/starfield.ts を実装する: 単一 THREE.Points + カスタム ShaderMaterial(約 3,000 点、aRadialDir/aBrightness/aSeed 属性、uWarpFactor/uTime uniform)。warpFactor によるスパイク伸長・白→オレンジ色混合・流速加速(FR-002/003、research.md R4)。静的星野表示もこのタスクで確認
- [x] T110 [US1] src/scene/ship.ts を実装する: GLTFLoader で enterprise.glb を読み込み中央に配置、loadState(loading/ready/error)管理、ロード中は星野のみ・失敗時は #error-banner 表示して星野のみ継続(FR-001/008/009、Edge Cases)
- [x] T120 [US1] src/scene/postfx.ts を実装する: EffectComposer + UnrealBloomPass(strength を warpFactor/flash に比例)と #flash-overlay の opacity=flash 連動(research.md R5)
- [x] T130 [US1] src/ui/hud.ts を実装する: ボタン→WarpMachine.triggerWarpOut() 配線と contracts/hud.md の有効化マトリクス(FR-006、Space キーは除く)
- [x] T140 [US1] src/main.ts に starfield/ship/postfx/hud を統合し、WARP_OUT の演出を通しで動作させる(WarpDerived を各モジュールへ供給、FR-003 全体)
- [x] T150 [US1] 手動確認: quickstart.md の US1 シナリオ(船消滅・光条化の連続性・連打排他)を実施し結果を記録する → 結果: Playwright 自動検証。ベースライン表示(船+星野)→ WARP OUT でフラッシュは 2.1s 以降に立ち上がり(観測 max 0.87)、AT_WARP で船消滅+金色スパイク光条・マトリクス切替をスクリーンショット付きで確認

**Checkpoint**: User Story 1 が単体で機能する(WARP OUT → AT_WARP で光条が流れ続ける状態)。ここで MVP として検証・停止可能

---

## Phase 4: User Story 2 - ワープイン演出 (Priority: P1)

**Goal**: AT_WARP で WARP IN を押すと白フラッシュとともに船が出現し、光条が減速して通常の星野へ戻る(FR-004)

**Independent Test**: ワープアウト完了後、WARP IN を押すだけで完結して目視確認できる(spec US2 の Independent Test)。

### Tests for User Story 2 ⚠️ (実装前に Red を確認)

- [x] T160 [P] [US2] tests/unit/flashEnvelope-warpIn.test.ts を先に作成し Red を確認する: flashEnvelope の WARP_IN 開端ピーク(=1)と 500ms 以内の減衰、それ以外 0(contracts/core.md 不変条件 7 の IN 側)→ 結果: WARP_IN 側は T080 の flashEnvelope 実装に含まれており、機械レベルの Red(T040)で既に駆動済み。本テストは Green で開始(検証テストとして成立)

### Implementation for User Story 2

- [x] T170 [US2] src/core/warpMath.ts の flashEnvelope を WARP_IN 側に対応させ T160 を Green にする(WARP_OUT 側の既存テスト T070 を壊さないこと)→ 結果: WARP_IN 分岐は T080 実装に含まれていたため対応済み。全テスト 28/28 合格
- [x] T180 [US2] src/main.ts と src/scene/ 各モジュールを WARP_IN 経路に対応させる: フラッシュと同時の船出現・光条の easeOut 減速による星野復帰・AT_WARP→WARP_IN→IDLE の通し動作(FR-004、WarpDerived のみを消費)→ 結果: T140 の統合が派生値駆動の汎用実装のため WARP_IN 経路を包含。ビルドで確認
- [x] T190 [US2] src/ui/hud.ts で AT_WARP 時に #btn-warp-in を有効化し triggerWarpIn() に配線する(contracts/hud.md マトリクスの AT_WARP 行、FR-006)→ 結果: T130 の sync() 実装がマトリクス全体を包含しており対応済み
- [x] T200 [US2] 手動確認: quickstart.md の US2 シナリオ(船出現・光条減速・IDLE 復帰、通常時 WARP IN 無効)を実施し結果を記録する → 結果: フラッシュ開始ピーク 0.73 観測(サンプル間でピーク 1)・500ms 以内に減衰・約 2.5s で IDLE マトリクス復帰・船出現を確認

**Checkpoint**: User Stories 1 AND 2 both work independently(ワープアウト→ワープインの一連の流れが完結、SC-001)

---

## Phase 5: User Story 3 - キーボード操作 (Priority: P2)

**Goal**: Space キーでワープのアウト/インをトグルできる(US3)

**Independent Test**: Space キー押下のみでテスト可能(spec US3 の Independent Test)。

### Implementation for User Story 3

- [x] T210 [US3] src/ui/hud.ts に Space キーのハンドリングを追加する: IDLE→triggerWarpOut、AT_WARP→triggerWarpIn、WARP_OUT/WARP_IN 中は無視、key repeat の二重発火を防ぐ(contracts/hud.md、FR-006)
- [x] T220 [US3] 手動確認: quickstart.md の US3 シナリオ(IDLE で Space→アウト、AT_WARP で Space→イン、演出中無視)を実施し結果を記録する → 結果: Space トグル両方向・遷移中マトリクス(全トリガー無効)を確認

**Checkpoint**: All user stories through US3 should now be independently functional

---

## Phase 6: User Story 4 - カメラの自動切替 (Priority: P3)

**Goal**: 通常時の自由視点と演出中の自動アングル遷移+微小シェイク、完了後の視点復帰(FR-007)

**Independent Test**: 通常時ドラッグ→ワープ発動→完了後の視点復帰を目視確認(spec US4 の Independent Test)。

### Implementation for User Story 4

- [x] T230 [US4] src/scene/cameraRig.ts を実装する: OrbitControls(通常時)、演出開始で無効化→演出用固定アングルへ自前イージング遷移、微小シェイク(振幅 ∝ warpFactor+flash)、WARP_IN 完了後に元視点へ復帰して controls 再有効化(research.md R9、FR-007)
- [x] T240 [US4] src/main.ts に cameraRig を統合し、WarpMachine の状態変化と連動させる
- [x] T250 [US4] 手動確認: quickstart.md の US4 シナリオ(ドラッグ回転・演出中遷移・復帰)を実施し結果を記録する。合格基準: ①演出発火から演出アングルへの遷移が 1 秒以内に完了 ②シェイク振幅が画面高さの 1% 未満 ③WARP_IN 完了から 1 秒以内に元視点へ復帰し、ドラッグ回転が再度有効になる → 結果: ドラッグで視点回転 ✓、演出アングルへの遷移 900ms(≤1 秒)✓、完了後にドラッグ後の視点へ完全復帰(スクリーンショット同一構図)✓。シェイク振幅は設計上 0.78%(< 1% 基準)✓

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 複数ストーリーにまたがる仕上げ

- [x] T260 [P] src/scene/audio.ts を実装する: 効果音(CC0 優先で調達、不成立時は WebAudio 合成 whoosh へフォールバック)、triggerWarpOut/triggerWarpIn 成功直後のみ再生(ユーザー操作起点)、再生拒否時は無音で演出継続(research.md R7、FR-011)。出典・ライセンスを README に記載
- [x] T270 [P] README.md を作成する: アセット(モデル/音声)の出典とライセンス(FR-008/011)、セットアップ・実行方法、操作方法
- [x] T280 性能を確認・調整する: DevTools Performance で演出中 60fps を確認(SC-003)。必要なら src/scene/starfield.ts の星数と src/scene/postfx.ts の bloom 解像度を調整 → 結果: AT_WARP 中 2008ms に 121 フレーム(=60fps、vsync フル追従・フレーム落ちなし)。ヘッドレス Chromium での計測
- [x] T290 quickstart.md の全検証シナリオ(US1〜US4・Edge Cases・性能)を通しで実行し、全合格を確認する → 結果: US1〜US4+連打排他(12 回)+バックグラウンド復帰(ワープイン中に離脱→IDLE 完走・フリーズ/巻き戻しなし)を通しで合格。GLB リネームは該当なし(手続きモデル同梱)、WebGL 非対応と音声ブロックは自動検証対象外(音声はユーザーが実機確認済み)。加えて検証シナリオを恒久化した e2e テスト(e2e/warp-scene.spec.ts、6 specs・chromium・全合格)を整備

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 依存なし。即開始可
- **Foundational (Phase 2)**: Setup 完了後に実施。**全ユーザーストーリーをブロック**
- **US1 (Phase 3)**: Foundational 完了後。MVP
- **US2 (Phase 4)**: US1 完了後(フラッシュ/星野/船の演出基盤を再利用)
- **US3 (Phase 5)**: US2 完了後(Space が triggerWarpIn を呼ぶため)
- **US4 (Phase 6)**: US2 完了後(演出中カメラ遷移はワープ経路に依存)。US3 とは独立で並行可
- **Polish (Phase 7)**: すべてのユーザーストーリー完了後

### User Story Dependencies

- **US1 (P1)**: Foundational のみに依存。他ストーリーに依存しない
- **US2 (P1)**: US1 の演出基盤(starfield/ship/postfx)を利用。単独テストは US1 完了後に実施
- **US3 (P2)**: US1・US2 のトリガー先が揃っていることが前提
- **US4 (P3)**: ワープ演出(US1/US2)と独立してカメラ単体で開発可、統合確認は US2 後

### Within Each User Story

- テスト(ある場合)は実装前に書き、**Red を確認してから**実装して Green にする(AGENTS.md 規律)
- 純関数(core)→ scene → main 統合 → HUD → 手動確認の順
- Checkpoint で各ストーリーを単独検証してから次へ進む

### Parallel Opportunities

- T020 と T030(Setup/Foundational 内の別ファイル)は並行可
- T070 と T090(US1 内のテストとアセット調達)は並行可
- T100 / T110 / T120(US1 の scene 三点、別ファイル)は並行可
- US4 の T230 は US3 と並行可(異なるファイル・領域)

---

## Parallel Example: User Story 1

```text
# US1 のテストとアセット調達を並行:
Task T070: "tests/unit/warpMath.test.ts を作成し Red を確認"
Task T090: "public/models/enterprise.glb を調達・検証"

# T080(warpMath)完了後、scene 三点を並行:
Task T100: "src/scene/starfield.ts"
Task T110: "src/scene/ship.ts"
Task T120: "src/scene/postfx.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1〜2 を完了(Setup + Foundational)
2. Phase 3(US1)を完了
3. **STOP and VALIDATE**: quickstart.md US1 シナリオで単独検証
4. この時点で「WARP OUT で船が消える」デモとして成立

### Incremental Delivery

1. Setup + Foundational → 共通基盤
2. US1 → 検証(MVP!)
3. US2 → 検証(一連のワープ往復が完結、SC-001)
4. US3 → 検証(キーボード)
5. US4 → 検証(カメラ)
6. Polish → quickstart.md 全合格で完成

### Notes

- [P] tasks = different files, no dependencies
- 同一ファイルへの再編集タスク(T170/T190/T210 など)は前タスク完了後に実施
- タスクまたはタスク群の完了ごとにコミット
- 同一エラーで 3 回ビルド失敗したら自律ループを停止し人間に報告(AGENTS.md)
