# Quickstart: ブラウザ・スタートレックTOS風ワープシーン

**Branch**: `001-warp-scene` | **Date**: 2026-08-28

実装完了後、本機能が spec の受け入れ基準を満たすことを検証するための手順。

## 前提

- Node.js 24 系(24.18.1 で確認済み)、npm
- モダンデスクトップブラウザ(Chrome / Firefox / Safari 最新版、WebGL2 対応)

## セットアップ

```bash
npm install        # 依存導入(three, vite, typescript, vitest ほか)
```

アセット配置(実装時に済んでいること):

- `public/models/enterprise.glb` — TOS NCC-1701 モデル(出典・ライセンスは README 参照)
- `public/audio/` — ワープ効果音(同上)。音源未取得の場合は WebAudio 合成へフォールバック(FR-011)

## 実行・テスト

```bash
npm run dev        # 開発サーバ起動 → 表示された URL をブラウザで開く
npm run test       # core のユニットテスト(vitest)。全緑であること
npm run build      # 本番ビルド(dist/ 生成)
npm run preview    # ビルド成果物の検証
```

## 検証シナリオ(spec の受け入れシナリオとの対応)

### US1 ワープアウト(P1)

1. `npm run dev` で起動し、船が中央に見えていることを確認
2. `WARP OUT` をクリック → 星が白いスパイク光条へ**連続的に**変形・加速し(FR-003)、白フラッシュとともに船が消える
3. 直後に `WARP OUT` を連打 → 何も起こらない(排他)

### US2 ワープイン(P1)

4. 光条が流れ続けている(AT_WARP)ことを確認
5. `WARP IN` をクリック → 白フラッシュとともに船が出現し、光条が減速して通常の星野へ戻る
6. 通常状態で `WARP IN` を押す → 何も起こらない

### US3 キーボード(P2)

7. `Space` キーでワープアウトが始まる / AT_WARP で `Space` でワープインが始まる

### US4 カメラ(P3)

8. ドラッグで視点を回転できる
9. ワープ発火中はカメラが演出アングルへ遷移し微小シェイク、完了後は元の視点に戻ってドラッグが再度効く
    - 合格基準: 遷移 ≤1 秒 / シェイク振幅 < 画面高さ 1% / 復帰 ≤1 秒で元視点一致

### Edge Cases

- [ ] 演出中にボタン・Space を連打 → 状態が壊れない(SC-002)
- [ ] `public/models/enterprise.glb` をリネームして起動 → エラー表示が出て星野のみで動作継続(FR-009)。元に戻すこと
- [ ] 演出最中にタブを背景化 → 復帰後もフリーズ/巻き戻りしない(FR-010)
- [ ] 効果音が設定でブロックされた環境 → 無音で演出継続

### 性能(SC-003)

- 演出中にブラウザのフレームレート計測(DevTools Performance)で概ね 60fps を維持

## 参照

- 状態遷移・派生値の定義: [data-model.md](./data-model.md)
- core / HUD の API 契約: [contracts/core.md](./contracts/core.md), [contracts/hud.md](./contracts/hud.md)
- 技術判断: [research.md](./research.md)
