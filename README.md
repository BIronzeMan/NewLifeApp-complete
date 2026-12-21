# 新生活支援アプリ ページ分割版

## 起動
ローカルのHTTPサーバーまたは Firebase Hosting などで公開し、index.html を開いてください。Firebase Authentication と Firestore の接続設定は元のテスト版と同じです。

## ページ
- index.html ホーム
- tasks.html やること
- cost.html 初期費用
- schedule.html 予定・手続き
- share.html 交流広場
- post.html 投稿作成・編集
- admin.html 管理画面
- login.html ログイン
- onboarding.html 初期設定

## ファイルの役割
js/layout.js は共通ヘッダーとナビゲーション、js/common.js は保存・画面移動、js/data.js は共通の定義です。各画面の処理は js 内の対応するファイルにあります。管理者設定と Firestore ルールは元のテスト版と同じです。

## 画面切り替え
下部タブは js/navigation.js が各HTMLの中央部分を読み込み、ヘッダーとメニューを維持します。URLとブラウザの戻る・進むにも対応します。HTTPサーバー経由で起動してください。
