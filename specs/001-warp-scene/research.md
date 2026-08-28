# Phase 0 Research: ブラウザ・スタートレックTOS風ワープシーン

**Branch**: `001-warp-scene` | **Date**: 2026-08-28

spec.md の要求と plan.md の技術判断について、未決事項をすべて解決する。各項目は Decision / Rationale / Alternatives considered の形式で記録する。

## R1: 3D ライブラリの選定

- **Decision**: three.js ^0.185.1(npm 版、`three/examples/jsm/` のアドオンを使用)
- **Rationale**: GLTF ロード・Points+カスタムシェーダ・OrbitControls・Bloom ポストプロセスまで公式アドオンで揃う。採用実績が最も多く、軽量でブラウザ単体で完結する。spec の要件(FR-001〜007)をすべて標準機能で満たせる。
- **Alternatives considered**:
  - Babylon.js: 機能は十分だがバンドルが重く、本デモには過剰。
  - 生 WebGL / regl: 船の GLTF ロードとシーン管理を自前化する必要があり工数過大(YAGNI 違反)。
  - CSS 3D / 2D Canvas: 星野の質感と GLTF 表示が実現不能。

## R2: ビルド・開発環境

- **Decision**: Vite ^8.2.2 + vanilla-ts テンプレート構成。TypeScript ~5.9(Node 24.18.1)。
- **Rationale**: GLB/音声アセットの同梱(`public/`)・HMR 付き dev サーバ・単一コマンドのビルドが得られる。TypeScript 7.0(latest)はリリースが新しいため、エコシステム(vitest・型定義)互換性を実証済みの 5.9 系に落としてリスクを回避する。
- **Alternatives considered**:
  - 単一 HTML + importmap(CDN): アセット同梱・オフライン要件(FR-008/011)と不整合。CORS・可用性リスク。
  - webpack: 設定コストが Vite に対して見合わない。

## R3: テストフレームワーク

- **Decision**: vitest ^4.1.11。対象は `src/core/`(WarpMachine・warpMath)のみ。
- **Rationale**: Vite と同一の変換パイプラインで設定が最小。`vi.useFakeTimers()` / `vi.setSystemTime()` により時間ベースの状態遷移(FR-010)を決定的にテストできる。
- **Alternatives considered**: jest — Vite と二重の変換設定が必要になり保守コスト増。
- **備考**: `src/scene/`(描画)は自動テスト対象外とし、tasks.md の手動確認チェックリストで検証する(spec Design 方針・SC-004 は core のみを要求)。

## R4: 星⇔スパイク光条の連続変形(FR-003)

- **Decision**: 星野を**単一の `THREE.Points` + カスタム `ShaderMaterial`** で実装し、uniform `warpFactor` で頂点を変形させる。各頂点には初期化時に①視点基準の画面中心からの放射方向(視線に垂直な平面で正規化)②明るさ③シード値を頂点属性として持たせる。シェーダ内で `warpFactor` に応じて以下を行う:
  1. 頂点を放射方向へ伸長(スパイク化。長さは `warpMath.spikeLength(w)` と同一の曲線に従う)
  2. 色を白 → オレンジへ混合(spec FR-003)
  3. 頂点の流れ(オフセット進行)を `warpFactor` に比例して加速
- **Rationale**: 別オブジェクト切替では FR-003 の「単一の星野表現の連続的変形」を満たせない。uniform 1 つで全星を駆動するため GPU 負荷が低く、60fps(SC-003)に有利。
- **Alternatives considered**:
  - `LineSegments` で光条を別描画 + 星をフェード: 実装は容易だが不連続点が生じ、FR-003 に違反。
  - テクスチャの UV ストレッチ: 星の輝点表現と相性が悪い。
  - CPU 側で毎フレーム頂点書き換え: 3,000 頂点なら可能だが GPU シェーダより劣る。

## R5: グロー・フラッシュ表現

- **Decision**:
  - グロー: `EffectComposer` + `UnrealBloomPass`(three 同梱)。bloom strength を `warpFactor`・`flash` に比例させる。
  - 白フラッシュ: WebGL ではなく **DOM の全画面オーバーレイ div**(白、opacity を派生値 `flash` に連動)で表現。
- **Rationale**: Bloom は TOS のオレングランドグローに直結。フラッシュは画面全体の瞬間的明滅であり、DOM オーバーレイが最も安価・確実で、後処理パスの複雑化を避けられる。
- **Alternatives considered**: 全画面クアッド + 加算ブレンド(管理対象が増える割に利点なし)、bloom 単体でフラッシュを代用(白色度の制御が難しい)。

## R6: 船モデルの調達(FR-008)

- **Decision**: TOS 時代 NCC-1701 のファン制作 GLB をリポジトリ同梱する。**具体的なアセットの選定・ダウンロードは実装フェーズ(T050 系タスク)で行い、採用条件は以下で固定する**:
  1. ライセンスが CC0 / CC-BY 4.0 等の再配布可能なものであること(ライセンス文面を確認)
  2. 形状が TOS 時代 NCC-1701(円碟+円筒機関部+2 基のナセル)と認識できること
  3. GLB/GLTF 形式で取得できること(サイズ目安 10MB 未満)
  4. 出典 URL とライセンスを README に記載できること
- **不成立時のフォールバック**: 同型形状を three.js プリミティブで手続き的に構築(FR-008 許容)。`src/scene/ship.ts` のロード処理を差し替えるのみで他モジュールへ影響しない。
- **Rationale**: この plan の時点で外部サイトの URL を確定して埋め込むと、リンク切れ・ライセンス改定のリスクを plan に持ち込む。選定基準を固定し、検証をダウンロード時点で行う方が確実。
- **Alternatives considered**: CDN 実行時ロード(オフライン不可・CORS リスクで不採用)、自前完全モデリング(品質/工数が不釣り合い)。

## R7: 効果音の調達(FR-011)

- **Decision**: ワープアウト/ワープイン各 1 種の効果音を CC0 優先で同梱する。選定基準は R6 と同じく実装フェーズで検証(ライセンス確認・出典 README 記載)。**不成立時のフォールバック**: WebAudio による合成音(ノイズ源+ローパスフィルタの周波数スイープ+ゲインエンベロープで whoosh を生成)。
- **Rationale**: ユーザー操作起点(FR-006 のボタン/キー)で再生するためブラウザの自動再生制約は構造的に回避できる。音源未取得でも合成音で FR-011 の代替許容を満たせる。
- **Alternatives considered**: 大型音声ライブラリ同梱(サイズ過大)、音声なし(spec の Clarifications で「入れる」と決定済みのため不可)。

## R8: 時間管理と状態機械のテスト可能性(FR-005/010)

- **Decision**: `WarpMachine` は壁時計を保持せず、`update(now: number)` に呼び出し側が `performance.now()` 由来の時刻を注入する。状態遷移は「遷移開始時刻との差分」のみで決まる。デュレーション(warpOut/warpIn)はコンストラクタオプションで上書き可能(既定 2,500ms)。
- **Rationale**: 時刻注入により vitest で任意の時刻系列を再現でき、Red→Green が決定的に書ける。タブ復帰時も now 差分で整合(FR-010・Edge Case)。
- **Alternatives considered**: requestAnimationFrame 内部完結型(テスト不能)、setTimeout チェーン(可変フレームレートと不整合)。

## R9: カメラリグ(FR-007)

- **Decision**: `OrbitControls`(three 同梱)を通常時使用。演出開始時に controls を無効化し、現在のカメラ位置/注視点から演出用アングル(船を斜め前方から捉える固定オフセット)へ自前のイージングで遷移。シェイクは演出中、カメラ位置に微小な擬似ランダムオフセット(振幅 ∝ warpFactor+flash、微小)を加算。WARP_IN 完了後に元の位置へ戻して controls を再有効化。
- **Rationale**: three 同梱アドオンのみで完結し、新依存なし。遷移もシェイクも「カメラ位置の補正」という単一の仕組みに集約できる。
- **Alternatives considered**: GSAP 等の tween ライブラリ(依存増・テスト性低下で不採用)。

## R10: 未解決の NEEDS CLARIFICATION

なし。spec の Clarifications(3 件)と本 research により、Phase 1 に持ち越す未決事項は存在しない。
