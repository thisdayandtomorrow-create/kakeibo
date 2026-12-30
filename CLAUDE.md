# メール家計簿

iPhoneで使う家計簿。Gmailの通知メールやCSVから明細を読み、確認してから記録する。利用者は1人。説明と画面は日本語。

## 構成

- `src/index.html` 画面と処理のすべて。`/*RULES*/` に `src/rules.js`、`<!--HEAD-->` に版ごとの設定が入る
- `src/rules.js` 通知メールとCSVの読み取り規則。Claudeを使わずに読めるものはここに足す
- `src/app/` 単独アプリだけの部品（manifest、service worker、アイコン）
- `build.py` 2つの版を作る。`docs/` = 単独アプリ（GitHub Pagesで公開）、`build/claude/` = Claudeのアーティファクト版
- `docs/` と `build/` は生成物。直接直さない

## コマンド

- `npm run build` 組み立て
- `npm test` 組み立てとテスト。最初に `npm install && npx playwright install chromium`

## 約束

- 部品の追加やフレームワークへの移行はしない。1ファイルの素のJavaScriptのまま保つ
- 画面の変更は幅360pxと暗い配色でも確かめる
- `src/app/` か画面を変えたら `src/app/sw.js` の `V` の番号を上げる。上げないと端末に古い版が残ることがある
- 既に保存された記録を壊さない。保存先（IndexedDB `kakeibo`）と明細の項目名は変えないか、読み替えを書く
- 明細の種類: expense 支出 / income 収入 / refund 返金 / transfer 振替 / invest 投資。振替と投資は集計に入れない
- 取り込んだ明細は必ず確認待ち（`st:'p'`）にする。金額を推定したものは `chk:1` を付ける
- メールやCSVの文字は `esc()` を通してから画面に出す
- Gmailの権限は `gmail.readonly` だけ。送信や変更の権限は足さない
- 実際のメール、明細、バックアップ、クライアントシークレット、パスワードをリポジトリに入れない。テストの例は架空にする
- Yahoo! JAPAN IDのパスワードを保存してIMAPで読む仕組みは作らない（IDの全サービスに入れるパスワードのため）。転送か、通知先の変更で対応する
