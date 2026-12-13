# Flappy syumai 3D

湯気でジャンプして、雲海に浮かぶ輪をくぐる WebGL 2 のゲームです。手前の輪に高さを合わせてください。飛行距離に合わせて島や提灯、雲が流れます。端末で視差効果を減らしている場合は背景が静止します。

- タップ、クリック、Space、↑ でジャンプ。Esc か画面右上のボタンで一時停止・再開できます。
- タイトル画面やプレイ中に、カメラボタンか V キーで視点を変更できます。正面・斜め・真横をタップか左右キーで見比べ、「決定」で戻ります。選択中はゲームが止まり、選んだ視点は次回にも引き継がれます。
- 輪を 1 つくぐるごとに 1 点です。輪を外すか、飛行範囲の上下を越えると終了です。
- 10 点ごとに金色の星が飛び、100 点ごとにはさらに花火が上がります。端末で視差効果を減らしている場合は、星と花火の代わりに得点の色が変わります。
- ゲーム終了後に「𝕏 #flappysyumai3d でシェア」を押すと、今回の得点、ハッシュタグ、3D 版の URL が入った X の投稿画面が開きます。
- ハイスコアと効果音の設定はブラウザに保存します。

## 開発

Node.js 24.22 以降の 24 系と pnpm 12.26.0 を想定しています。Vite+ と Cloudflare CLI はプロジェクトに含めています。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| コマンド                | 内容                                        |
| ----------------------- | ------------------------------------------- |
| `pnpm test`             | 飛行、衝突判定、得点、連続通過のテスト      |
| `pnpm run check`        | Vite+ によるフォーマットと lint の確認      |
| `pnpm build`            | Vite+ で本番用の静的ファイルを dist/ に出力 |
| `pnpm preview`          | ビルド結果のローカル確認                    |
| `pnpm run deploy:check` | 本番ビルドと cf deploy のドライラン         |

## Cloudflare への公開

[cloudflare.config.ts](cloudflare.config.ts) で Worker 名を `flappy-syumai-3d`、カスタムドメインを `flappy3d.syum.ai` に設定しています。Vite+ でビルドした後、`cf deploy ./dist` で静的ファイルを直接公開します。

`syum.ai` ゾーンを管理するアカウントで cf にログインし、対象ホスト名が既存のサービスで使われていないことを確認してください。

```sh
pnpm exec cf auth login
pnpm run deploy:check
pnpm run deploy
```

最後のコマンドでビルド、公開、カスタムドメインの登録を行います。ドライランでは実際の DNS やアカウントの権限は検証しません。

## モデルと構成

[src/syumai.js](src/syumai.js) でゲーム用の軽量なメッシュを生成します。アバターのデザインは [@tanakaworld](https://github.com/tanakaworld) です。ファビコンとホーム画面用アイコンは、タイトル画面の 3D モデルを正面から描画したものです。

- [src/flight.js](src/flight.js) が描画から独立した物理演算と輪の生成・判定を担当します。
- [src/mesh.js](src/mesh.js) と [src/world.js](src/world.js) が形状の構築、シェーダー、カメラ、シーンの描画を担当します。
- [src/main.js](src/main.js) が入力、画面遷移、効果音、固定時間ステップの更新を担当します。
