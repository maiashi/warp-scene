# Warp Scene — NCC-1701

ブラウザ上でスタートレック TOS 風のワープシーンを再現するデモ。中央のエンタープライズ号が WARP OUT / WARP IN の演出(白いスパイク光条+オレングランドグロー+白フラッシュ)で消えたり戻ったりします。

## 実行方法

```bash
npm install
npm run dev      # 開発サーバ → 表示された URL をブラウザで開く
npm run test     # ユニットテスト(vitest)
npm run build    # 本番ビルド(dist/)
npm run preview  # ビルド成果物の確認
```

要件: Node.js 24 系、WebGL2 対応のモダンデスクトップブラウザ。

## 操作

| 操作 | 動作 |
|------|------|
| `WARP OUT` ボタン / `Space`(通常時) | ワープアウト演出(星→スパイク光条、フラッシュで船が消える) |
| `WARP IN` ボタン / `Space`(ワープ中) | ワープイン演出(フラッシュとともに船が出現) |
| マウスドラッグ(通常時) | 船を自由な角度から見回す |
| 演出中 | トリガーは排他され、カメラは演出アングルへ自動遷移する |

## 実装について

- **技術スタック**: TypeScript + three.js + Vite、テストは vitest(詳細は `specs/001-warp-scene/plan.md`)
- **アーキテクチャ**: 演出ロジック(状態機械・進行度計算)は `src/core/`(three.js 非依存)に分離し、描画は `src/scene/` が派生値(warpFactor / flash)を消費するだけの構造
- **仕様・設計文書**: `specs/001-warp-scene/`(spec / plan / tasks / research / data-model / contracts / quickstart)

## アセットの出典とライセンス(FR-008 / FR-011)

- **船モデル**: research.md R6 の採用条件(再配布可能な CC ライセンスで、ライセンス文面を確認できる TOS 型 NCC-1701 の GLB)を満たすモデルを同梱できなかったため、FR-008 の許容に従い **TOS 型のシルエットを three.js プリミティブで手続き的に構築**した簡易モデル(`src/scene/ship.ts`)を使用している。外部アセットなし・完全オフライン動作。
- **効果音**: 同様にライセンス検証可能な CC 音源を取得できなかったため、FR-011 の許容に従い **WebAudio による合成 whoosh**(`src/scene/audio.ts`)を使用している。外部音声ファイルなし。

いずれも将来 CC ライセンスのアセットを `public/models/` / `public/audio/` に同梱する場合は、出典 URL とライセンスを本セクションに追記すること。
