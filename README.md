https://viewing-guide-new-version.pages.dev/

# 2026年度 清教学園高等学校 文化祭 公式鑑賞ガイド (SG fes Viewing Guide)

清教学園高等学校 文化祭の公式ウェブ鑑賞ガイドシステムです。
来場者のみなさまが、スマートフォンやPCからリアルタイムに企画情報や待機時間、タイムテーブル、校内マップ等を確認できるPWA対応Webアプリケーションです。

---

## 📁 ファイル構成

| 場所 | 内容 |
| --- | --- |
| `校内マップ/` | 校内マップ一式（HTML・図面・写真・スクリプト）。来年度はこのフォルダを差し替えるだけで更新できます |
| `資料/` | PDF 資料（式次第・しおり・パンフレットなど） |
| `写真/` | 単体の写真素材 |
| `src/` | サイト本体（React + TypeScript） |
| `public/` | サイトで配信する画像・アイコン・マニフェストなど |
| `functions/` | Cloudflare Pages Functions（API） |
| `db/` | D1 のテーブル定義（`schema.sql`） |
| `gas/` | スプレッドシートと D1 を同期する Apps Script |

マップの中身と更新方法は `校内マップ/README.md` にまとめています。

---

## 🌟 主な機能一覧

### 1. リアルタイム混雑・待機時間モニター (Live Congestion Sync)
- **各教室の待機時間可視化**: 高校1年・2年の全21クラス企画の混雑状況（空きあり / やや混雑 / 混雑中 / 整理券制）と推定待ち時間をリアルタイム表示。
- **Google Apps Script (GAS) 自動同期**: 運営本部および各クラスのスプレッドシートと双方向・自動で最新状態を同期。
- **大画面デジタルサイネージ機能 (Monitor View)**: 校内の大型テレビモニターやプロジェクターに全画面で待機状況・案内を常時自動スクロール投影可能。

### 2. クラス企画一覧 ＆ オンライン整理券案内 (Class Exhibits & Digital Tickets)
- **全21企画の検索・フィルター**: 学年（高1・高2）、ジャンル（劇・体験・展示・飲食・縁日）、校舎（本館・新館）、混雑度別の絞り込み。
- **企画詳細モーダル**: あらすじ・見どころ・タイムスケジュール・注意事項・整理券取得リンク（外部GAS/フォーム連携）を完備。
- **ダイレクトURL対応**: `/project/:id` や `/classes/:id` 形式の個別リンク共有に対応。

### 3. ステージ タイムテーブル (Stage Performance Schedule)
- **第一体育館 ＆ レクチャールーム**: 部活動・有志・クラス公演のスケジュールを時系列表示。
- **進行中バッジ**: 現在上演中・これから・終了のステータスを自動判定。
- **ワンタップ共有**: 演目・時間・場所の案内テキストをクリップボードにコピーして友達にシェア。

### 4. マイタイムライン ＆ スケジュール共有 (My Timeline)
- **カスタム予定表作成**: お気に入りに登録したクラス企画に訪問希望時間を設定。
- **自由予定の追加**: 「昼休み・カフェテリア」「友達と集合」「部活の応援」など自由なスケジュールを組み込み可能。
- **SNS・リンク共有**: LINE・X (旧Twitter) へのワンクリック共有や、友達と共有リンク経由でタイムラインの相互読み込みに対応。

### 5. 校内マップ ＆ 施設案内 (Campus Map & Directory)
- **フロア別案内**: 本館・新館（1F〜4F）のクラス配置図。
- **重要施設の位置案内**: 保健室（救護所）・職員室（本部/落とし物）・お手洗い・給水所・エコステーション（ゴミ箱）を網羅。

### 6. 特別企画・コンテンツ (Special Exhibits)
- **OB・入試希望者向け 校内ツアー**: 見どころを案内するガイド付きツアーの開催時刻・集合場所・案内チラシ。
- **献血コーナー**: 食堂前特設会場の実施要項・オンライン整理券案内。
- **同窓会（清教会）特別企画**: 「未来の仕事図鑑」＆「先輩グルメ」パンフレット閲覧機能。

### 7. よくある質問 ＆ 来場者マナーガイド (FAQ & Manners)
- **重要マナー**: 上履き持参（土足禁止）、校内撮影・SNS投稿マナー、ゴミ分別、飲食エリアのルール。
- **即時キーワード検索**: 気になる疑問をキーワードですぐに検索可能。

### 8. 国際化 ＆ オフライン対応 (i18n & PWA)
- **バイリンガル対応 (日英切り替え)**: 全主要画面を日本語・英語にワンタップで切り替え可能。
- **PWA (Progressive Web Apps)**: ホーム画面に追加してアプリとして起動可能。校内の通信混雑時でもService Workerによるキャッシュで快適に閲覧。

### 9. 運営管理パネル (Admin Management Console)
- **GAS連携URL設定**: 混雑状況・お知らせ配信用スプレッドシートのWeb App URL登録。
- **緊急速報・お知らせ配信**: 本部からのアナウンスをリアルタイムに全端末へプッシュ通知・表示。
- **データのエクスポート・インポート**: 企画・スケジュール等のバックアップおよび一括更新。

---

## 🛠️ 技術スタック

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Animation**: Motion (motion/react)
- **Icons**: Lucide React
- **Hosting**: GitHub Pages (`/Viewing-Guide/` パス完全互換) / Google Cloud Run
- **Data Synchronization**: Google Apps Script (GAS) REST API / LocalStorage Caching

---

## 🚀 開発・ローカル起動方法

### 必要環境
- Node.js 18.0 以上
- npm

### インストール & 起動
```bash
# 依存パッケージのインストール
npm install

# 開発サーバー起動（ポート 3000）
npm run dev

# プロダクションビルド（GitHub Pages / 配信用）
npm run build
```

---

---

## ☁️ Cloudflare でのデータ管理（D1）

クラス企画・タイムテーブル・お知らせ・混雑状況は、Google スプレッドシートに代えて Cloudflare D1 から配信できます。サイトは GitHub から Cloudflare Pages にインポート済みの構成を前提としています。

### 構成

| パス | 役割 |
| --- | --- |
| `functions/api/content.ts` | `GET /api/content`（公開・読み取り） / `PUT /api/content`（管理者・保存） |
| `functions/api/congestion.ts` | `GET /api/congestion` / `PUT /api/congestion`（混雑状況） |
| `functions/api/admin/login.ts` | `POST /api/admin/login`（HMAC 署名トークン発行） |
| `db/schema.sql` | `documents(key, body, updated_at)` テーブル定義 |
| `public/_routes.json` | Pages Functions を `/api/*` のみに限定 |

クライアントは起動時に `/api/content` を試し、取得成功時はクラウドモードで動作します（45秒ごとにお知らせ、60秒ごとに混雑状況を再取得）。API が存在しない環境（Express のみの `npm run dev` など）では、従来どおり GAS / ローカルキャッシュへ自動フォールバックします。

### 初回セットアップ

1. D1 データベースを作成します。

```bash
npx wrangler d1 create sgfes-content
```

2. スキーマを適用します。

```bash
npx wrangler d1 execute sgfes-content --remote --file=db/schema.sql
```

3. Cloudflare ダッシュボード → Workers & Pages → 該当プロジェクト → Settings → Bindings で D1 database を追加します（Variable name は `DB`）。

4. Settings → Variables and Secrets に `ADMIN_PASSWORD` を追加します（任意で `ADMIN_TOKEN_SECRET`。未設定の場合は `ADMIN_PASSWORD` を署名鍵として使用）。

5. 再デプロイします。

6. `/user=alladmin` にログインし、「Cloudflare 保存」タブから「現在のデータをクラウドに保存」を実行します。

以降は `/api/content` が優先され、GAS 同期は実行されません。

### GAS から送信する

`gas/uploadContent.gs` を Apps Script に貼り付け、スクリプトプロパティに `ADMIN_PASSWORD` を設定します（`CLOUD_BASE_URL` は `https://viewing-guide-new-version.pages.dev` を設定済み）。

```javascript
uploadContent({ projects: projects, schedules: schedules });
```

- トークンは毎回 `/api/admin/login` で取得します（有効期限12時間、保存は不要）
- `PUT /api/content` は既存ドキュメントとトップレベルのキーをマージするため、送ったキーだけが更新されます
- 本文の上限は 4MB。反映はページ再読み込み時（お知らせ・タイムテーブルは45秒ごと、混雑は60秒ごと）
- 失敗時は `401`（パスワード相違・トークン期限切れ）、`503`（`ADMIN_PASSWORD` 未設定）、`413`（サイズ超過）を返します

スプレッドシートから直接同期する場合は、同じ Apps Script プロジェクトに次のファイルを追加します。

- `gas/contentSync.gs` — お知らせシート（`ANNOUNCEMENT_SHEET_ID`）の同期
- `gas/classProjectSync.gs` — クラス企画シート（`CLASS_PROJECT_SHEET_ID`）の同期

どちらも `uploadContent()` を使うため、`gas/uploadContent.gs` と同じプロジェクトに置いてください。片方だけ貼って使うこともできます。

- `syncAnnouncementsToCloud()` / `syncClassProjectsToCloud()` — それぞれ単体で保存
- `syncAllToCloud()` — あるファイルだけで利用できる方をまとめて保存
- `installAutoSyncTrigger()` — 5分ごとの自動同期を設定（既存の同名トリガーは置き換え）
- 実行ログに件数（`お知らせ n 件を保存しました` など）を出力します

クラス企画シートは、1行目に `タイトル` を含む見出しがあればその見出し名から列を判定します。見出しがない場合は「クラス / タイトル / キャッチコピー / カテゴリ / 団体名 / 説明 / 所要時間 / 定員 / 注意 / 整理券 / 価格 / 見どころ1〜3」の並びとして読みます（先頭が `1A` 形式の旧レイアウトも可）。

- 説明欄の `会場: C棟3階 1-A教室` と `時間: 9:00〜14:30` は会場・時間として抽出し、本文からは取り除きます

### 混雑状況を入力と同時に送信する（`gas/congestionSync.gs`）

混雑状況の Apps Script プロジェクト（`status` シート）に `gas/congestionSync.gs` を追加すると、シートの内容を D1 の `congestion` ドキュメントへ送信できます。

- スクリプトプロパティ `ADMIN_PASSWORD` を設定します
- `syncCongestionToCloud()` — シート全件を `/api/congestion` へ PUT
- `installCongestionSyncTrigger()` — 5分ごとの自動実行（保険用・任意）
- クラス名は `1A` / `1-A` / `1年A組` / 全角表記に対応し、`1A` 形式のキーで保存します
- 状況は `smooth` / `moderate` / `crowded` / `ticket` / `closed` に変換し、詳細に「整理券」が含まれる場合は `ticket` にします

入力ページから即時反映する場合は、`sendStatusByKey()` の `setValues()` の直後に1行追加します。

```javascript
      sheet.getRange(i + 1, 3, 1, 4).setValues([[
        status,
        waitTime !== "" ? waitTime : 0,
        detail || "",
        now
      ]]);
      syncCongestionToCloud();
      return;
```

`syncCongestionToCloud()` は内部で例外を処理するため、同期に失敗してもシートへの保存は成功したままです（理由は実行ログに出ます）。

`gas/congestionCode.gs` は上記の呼び出しを組み込んだ `Code.gs` の完成版です。既存の `Code.gs` を置き換えても使えます（`syncCongestionToCloud()` の戻り値を待たずに返していた場合は、このファイルの形に合わせてください）。サイトは `/api/congestion` を優先して読み、空のときだけ GAS / CSV へフォールバックします。

### 生徒専用ページ（@stu.seikyo.ed.jp 限定）

生徒専用セクションは Google ログインで保護しています。ログイン後、サーバーが Google の ID トークン署名・`aud`・`iss`・有効期限・`email_verified`・メールドメインを検証し、`HttpOnly` Cookie（12時間）でセッションを保持します。スプレッドシートの URL もログイン後にだけ返します。

**Google Cloud Console**

1. 「APIとサービス」→「認証情報」→「OAuth クライアント ID を作成」→「ウェブ アプリケーション」
2. 承認済みの JavaScript 生成元に以下を追加（リダイレクト URI は不要）
   - `https://viewing-guide-new-version.pages.dev`
   - `http://localhost:3000`（ローカル確認用）
3. 発行されたクライアント ID を控える

**Cloudflare Pages の環境変数**（Production / Preview それぞれ）

| 変数 | 必須 | 内容 |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | 必須 | 上で発行したクライアント ID。未設定だとページは「準備中」表示になります |
| `STUDENT_SESSION_SECRET` | 必須 | セッション署名用のランダム文字列（例: `openssl rand -hex 32`） |
| `STUDENT_ALLOWED_DOMAINS` | 任意 | カンマ区切り。既定は `stu.seikyo.ed.jp`（教職員も許可するなら `stu.seikyo.ed.jp,seikyo.ed.jp`） |
| `STUDENT_SHEET_URL` | 任意 | 生徒専用スプレッドシートの URL（未設定なら既定のシート） |
| `STUDENT_SHEET_ID` | 任意 | サイト内表示に使うスプレッドシートの ID（`/spreadsheets/d/<ID>/` の部分） |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | 任意 | 読み取り用サービスアカウントのメールアドレス |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | 任意 | 同サービスアカウントの秘密鍵（PEM。改行は `\n` のままで可） |
| `STUDENT_SHEET_CSV_URL` | 任意 | CSV を返す URL（公開 CSV / GAS）。設定するとこちらを優先 |

**スプレッドシートをサイト内に表示する**

ログイン後、生徒専用セクションはスプレッドシートの内容をサイト内に読みやすく描画します（認証必須の `/api/student/sheet` がサーバー側で取得するため、シート自体を公開する必要はありません）。取得方法は次のどちらかです。

1. **サービスアカウント（推奨）** — シートを公開せずに読めます。
   - Google Cloud Console で「APIとサービス」→「ライブラリ」→ **Google Sheets API** を有効化
   - 「認証情報」→「サービスアカウントを作成」→ 作成したアカウントの「キー」→「鍵を追加」→ JSON を作成
   - JSON の `client_email` を `GOOGLE_SERVICE_ACCOUNT_EMAIL`、`private_key` を `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` に設定
   - スプレッドシートの「共有」で、その `client_email` を **閲覧者** として追加
   - `STUDENT_SHEET_ID` に対象シートの ID を設定
2. **CSV URL** — 「ファイル」→「共有」→「ウェブに公開」で CSV を発行するか、CSV を返す GAS の URL を `STUDENT_SHEET_CSV_URL` に設定します。ただし CSV の URL を知っていれば誰でも読めるため、内容が生徒限定ならサービスアカウント方式を使ってください。

表示はシートの内容に合わせて自動で整えます（見出し行・表・箇条書きを判定し、スマートフォンでは 1 行 1 カードに展開）。シート内検索と、見出しごとのジャンプ、再取得ボタンを備えています。未設定のときは「サイト内表示は準備中です」と表示し、従来どおりスプレッドシートへのリンクを出します。

**CSP**

Google Identity Services のため、`script-src` / `connect-src` に `https://accounts.google.com`、`frame-src` に `https://accounts.google.com` を許可してください（`server.ts` は設定済み）。Cloudflare 側で CSP ヘッダーを設定している場合は同じ値を追加します。

**ローカル確認**

```bash
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com STUDENT_SESSION_SECRET=devsecret STUDENT_DEV_AUTO_LOGIN=true npm run dev
```

`STUDENT_DEV_AUTO_LOGIN=true` は開発サーバー専用で、ログイン済み表示の確認に使います（Pages Functions には影響しません）。

### データの更新

- 管理画面の「JSONを読み込んで保存」から、`AppDataState` 形式の JSON を一括で保存できます。
- 混雑状況は `congestion` ドキュメント（`{"1A": {"level": "smooth", "waitTimeMinutes": 5, ...}}`）に保存します。
- ローカルで Functions を確認する場合は、ビルド後に Wrangler で起動します。

```bash
npm run build:pages
npx wrangler pages dev dist --d1=DB
```

---

## 🏫 清教学園高等学校
- **テーマ**: 清教エナジー！～1度しかない学園生活を楽しもう～
- **対象**: 全来場者（一般来場可能）
- **制作・運営**: 文化祭実行委員会 / 鑑賞ガイド開発チーム
