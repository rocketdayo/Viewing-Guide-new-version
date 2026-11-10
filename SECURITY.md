# セキュリティ対策

このプロジェクトでの対策と、運用時に必要な設定をまとめます。

## 1. 認証・認可

| 対象 | 方式 | 対策 |
| --- | --- | --- |
| 管理者 | `POST /api/admin/login`（`ADMIN_PASSWORD`） | HMAC 署名トークン（有効期限4時間）、定時間比較、IP単位5回/5分・全体40回/10分のレート制限、同一オリジン必須 |
| 生徒 | Google ID トークン（`GOOGLE_CLIENT_ID`） | 署名検証（Google 公開鍵）、`aud` / `iss` / `exp` / `iat` 検証、`email_verified === true` 必須、許可ドメイン限定（既定 `stu.seikyo.ed.jp`）、IP単位15回/10分のレート制限 |
| 生徒セッション | HMAC 署名 Cookie | `HttpOnly` / `SameSite=Lax` / `Secure`（HTTPS時）、12時間で失効 |

- 管理用 API（`PUT /api/content`、`PUT /api/congestion`、`PUT /api/student/schedule`）は Bearer トークン必須です。
- 生徒向けデータ（`GET /api/student/schedule`、`GET /api/student/sheet`）は生徒セッション必須です。
- 状態を変更する API は `Origin` が不一致なら 403 を返します（`functions/_middleware.ts`）。

## 2. 通信・ヘッダー

Cloudflare Pages は `public/_headers`、API は `functions/_middleware.ts` で付与します。

- `Content-Security-Policy`（`script-src` に `unsafe-inline` なし。インラインスクリプトは `public/boot.js` に分離済み）
- `Strict-Transport-Security`、`X-Content-Type-Options: nosniff`、`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`
- API 応答は既定で `Cache-Control: no-store`

## 3. 入力・出力

- リクエスト本文はサイズ上限付きで読み取り（content 4MB / congestion 512KB / login 8KB / schedule 4MB）
- D1 への書き込みはすべてバインドパラメータ
- 保存データは JSON としてのみ扱い、HTML として挿入しない（`dangerouslySetInnerHTML` は未使用）
- エラー応答は内部例外メッセージを返さない
- マップのポップアップは `textContent` で描画

## 4. レート制限

`rate_limits` テーブル（`db/schema.sql`）を使い、D1 上でカウントします。テーブルが無い環境では初回アクセス時に自動作成します。適用先は管理者ログインと生徒ログインです。

## 5. ローカル Node サーバー（`server.ts`）

本番配信は Cloudflare Pages ですが、`npm run dev` / `npm start` のサーバーも次のように制限しています。

- 管理者ログイン: パスワードのハードコードを廃止し、`ADMIN_PASSWORD` 未設定時は 503。トークンは HMAC 署名（4時間）
- `/api/upload-poster`: ローカルからのアクセスまたは管理者トークンが必要。拡張子は png/jpg/jpeg/webp/pdf のみ、8MB 上限
- `/api/app-data`（POST）: ローカルまたは管理者トークンが必要
- 外部URL取得（`?url=`）: `docs.google.com` / `script.google.com` / `script.googleusercontent.com` / `sheets.googleapis.com` のみ許可（SSRF 対策）
- リクエスト本文の上限を 10MB に縮小、`X-Powered-By` を無効化

## 6. Service Worker

`/api/*` と `/boot.js`、`/sw.js` はキャッシュ対象から除外し、生徒向けデータが端末キャッシュに残らないようにしています（キャッシュ名 `seikyo-fes-cache-v3`）。

## 7. 運用チェックリスト

1. **`ADMIN_PASSWORD` を変更する**（過去に `.env.example` に実値が含まれていました。リポジトリの履歴にも残っているため、同じ値は使わないでください）
2. Cloudflare Pages の環境変数に `ADMIN_PASSWORD`、`ADMIN_TOKEN_SECRET`、`STUDENT_SESSION_SECRET`、`GOOGLE_CLIENT_ID` を設定する（`ADMIN_TOKEN_SECRET` と `STUDENT_SESSION_SECRET` は32文字以上のランダム値）
3. `npx wrangler d1 execute sgfes-content --remote --file=db/schema.sql` で `rate_limits` を作成する（未実行でも自動生成されますが、明示的に適用してください）
4. 管理者パスワードを変更したら、GAS のスクリプトプロパティ `ADMIN_PASSWORD` も更新する
5. 不審なアクセスがあれば Cloudflare の WAF / Rate limiting ルールでも `/api/admin/login` を制限する
