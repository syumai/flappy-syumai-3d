# Flappy syumai 3D

湯気でジャンプして、雲海に浮かぶ輪をくぐる WebGL 2 のゲームです。視点は固定され、輪が正面から近づきます。手前の輪に高さを合わせてください。飛行距離に合わせて島や提灯、雲が流れます。端末で視差効果を減らしている場合は背景が静止します。

- タップ、クリック、Space、↑ でジャンプ。Esc か画面右上のボタンで一時停止・再開できます。
- 輪を 1 つくぐるごとに 1 点です。輪を外すか、飛行範囲の上下を越えると終了です。
- 10 点ごとに金色の星が飛び、100 点ごとにはさらに花火が上がります。端末で視差効果を減らしている場合は、星と花火の代わりに得点の色が変わります。
- ゲーム終了後に「𝕏 #flappysyumai3d でシェア」を押すと、今回の得点、ハッシュタグ、3D 版の URL が入った X の投稿画面が開きます。
- ハイスコアと効果音の設定はブラウザに保存します。

## 開発

Node.js 24.22 以降の 24 系と npm を想定しています。Vite+ と Cloudflare CLI はプロジェクトに含めています。

```sh
npm ci
npm run dev
```

| コマンド                             | 内容                                                       |
| ------------------------------------ | ---------------------------------------------------------- |
| `npm test`                           | 本番ビルド後、ゲームの挙動と配信用ファイルを Vitest で検証 |
| `npm run check`                      | Vite+ によるフォーマット、lint、TypeScript の型チェック    |
| `npm run fmt`                        | フォーマットの適用                                         |
| `npm run lint` / `npm run typecheck` | lint / 型チェックの個別実行                                |
| `npm run build`                      | Vite+ で本番用の静的ファイルを dist/ に出力                |
| `npm run preview`                    | ビルド結果のローカル確認                                   |
| `npm run deploy:check`               | check と test を実行後、cf deploy をドライラン             |

## Cloudflare への公開

[cloudflare.config.ts](cloudflare.config.ts) で Worker 名を `flappy-syumai-3d`、カスタムドメインを `flappy3d.syum.ai` に設定しています。Vite+ でビルドした後、`cf deploy dist` で静的ファイルを直接公開します。

`syum.ai` ゾーンを管理するアカウントで cf にログインし、対象ホスト名が既存のサービスで使われていないことを確認してください。

```sh
npx cf auth login
npm run deploy:check
npm run deploy
```

最後のコマンドでビルド、公開、カスタムドメインの登録を行います。ドライランでは実際の DNS やアカウントの権限は検証しません。

## モデルと構成

[src/syumai.ts](src/syumai.ts) でゲーム用の軽量なメッシュを生成します。アバターのデザインは [@tanakaworld](https://github.com/tanakaworld) です。ファビコンとホーム画面用アイコンは、タイトル画面の 3D モデルを正面から描画したものです。

- [src/flight.ts](src/flight.ts) が描画から独立した物理演算と輪の生成・判定を担当します。
- [src/mesh.ts](src/mesh.ts) と [src/world.ts](src/world.ts) が形状の構築、シェーダー、カメラ、シーンの描画を担当します。
- [src/main.ts](src/main.ts) が入力、画面遷移、効果音、固定時間ステップの更新を担当します。
