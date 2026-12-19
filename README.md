# Trip_Star_Falling_Void

縦スクロール型・ドット絵の弾幕シューティングゲーム。

## 基本仕様
- スクロール: Vertical
- グラフィック: Pixel Art（Canvas 2D）
- 難易度: Extreme
- 実行環境: Webブラウザ（HTML / CSS / JavaScript）
- ビルドツール不要。GitHub Pagesで公開可能。

## 操作
- 移動: WASD / 矢印キー
- ショット: 自動連射
- 一時停止: P
- タッチ端末: ゲーム画面をドラッグして移動

## 起動
GitHub Pagesを有効化し、公開されたURLをブラウザで開く。

## 構成
- `index.html`: ゲーム画面
- `style.css`: アーケードUI
- `src/main.js`: ゲームループ、入力、進行管理、描画
- `src/entities.js`: 自機、敵、弾、エフェクト
- `src/patterns.js`: 再利用可能な弾幕パターン

## 開発メモ
現在は最初のプレイ可能なプロトタイプ。敵編隊、敵弾、ボス戦、スコア、残機を実装。今後はステージ構成、弾幕パターンの拡充、サウンド、演出、難易度調整を進める。
