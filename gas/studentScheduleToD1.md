# 高校生スケジュール → Cloudflare D1 同期

`gas/studentScheduleToD1.gs` は、次のスプレッドシートを読み取り、Cloudflare D1 に書き込む Google Apps Script です。

- スプレッドシートID: `1f-zz17oYryqgRMMwCztH0W0oiK9eoD6WLEdb3zK1ysY`
- シート: `高校生スケジュール`（シートが増えても全シートを対象にします）

## セットアップ

1. Google Apps Script の新規プロジェクトを作り、`gas/studentScheduleToD1.gs` の内容を貼り付けます。
2. プロジェクトの設定 → スクリプトプロパティに次を追加します。

| プロパティ | 値 | 取得場所 |
| --- | --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | 32桁のアカウントID | ダッシュボード右上のアカウント選択、または Workers & Pages 右側の「Account ID」 |
| `CLOUDFLARE_D1_DATABASE_ID` | D1 のデータベースUUID | Workers & Pages → D1 → `sgfes-content` を開いた画面の「Database ID」 |
| `CLOUDFLARE_API_TOKEN` | D1 の編集権限を持つ API トークン | マイプロフィール → API トークン → トークンを作成 → カスタム → 権限 `Account` / `D1` / `Edit` |

`CLOUDFLARE_API_TOKEN` は作成時に一度だけ表示されるので、そのまま貼り付けます（`Bearer ` は付けません）。Global API Key は使わないでください。

3. `checkD1Connection` を実行すると、D1 に届いているシート一覧がログに出ます。
4. `syncStudentScheduleToD1` を実行すると同期されます。スプレッドシートのメニューに「SGfes」が増えるので、そこからも実行できます。

API トークンはスクリプトプロパティにだけ保存し、ソースコードやスプレッドシートには書かないでください。

## 書き込み先

`db/schema.sql` と同じ2テーブルです。スクリプト実行時に存在しなければ自動で作成します。

### `student_schedule_sheets`

| 列 | 内容 |
| --- | --- |
| `spreadsheet_id` | スプレッドシートID |
| `sheet_name` | シート名 |
| `row_count` | 取り込んだ行数 |
| `synced_at` | 同期した日時（ISO 8601） |

### `student_schedule_rows`

| 列 | 内容 |
| --- | --- |
| `spreadsheet_id` | スプレッドシートID |
| `sheet_name` | シート名 |
| `row_index` | シート上の行番号（1始まり） |
| `section` | 直前の見出し（例: `SGfes 当日の流れ 9/18（金）…`） |
| `time_label` | 時刻セル（例: `8:25`, `9:00〜14:30`, `~14:25`）。時刻でない行は空 |
| `content` | 内容セル。時刻の無い行はA列とB列を連結 |
| `extra` | C列以降の内容（2列構成の日は `A ｜ B` のように連結） |
| `is_heading` | 見出し行なら 1 |

## 同期の動き

- シートごとに既存行を削除してから入れ直します（行番号が主キー）。
- 実行は 40 ステートメントずつのバッチで Cloudflare の D1 HTTP API に送ります。
- `installDailyTrigger` を実行すると、6時間ごとの自動同期トリガーを設定します（既存の同名トリガーは削除してから作り直します）。

## 注意

- 同期は「シートの内容をそのまま D1 に置く」だけで、サイト側の表示はまだこのテーブルを読んでいません。
- 列を増やした場合は `parseSheet` の `extra` の扱いを確認してください。
