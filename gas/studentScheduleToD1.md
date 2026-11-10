# 高校生スケジュール → Cloudflare D1 同期

`gas/studentScheduleToD1.gs` は、次のスプレッドシートを読み取り、サイトの既存 API（`ADMIN_PASSWORD` でログイン → D1 保存）経由で Cloudflare D1 に書き込む Google Apps Script です。

- スプレッドシートID: `1f-zz17oYryqgRMMwCztH0W0oiK9eoD6WLEdb3zK1ysY`
- シート: `高校生スケジュール`（シートが増えても全シートを対象にします）
- 保存先: D1 の `documents` テーブル、キー `student_schedule`

Cloudflare の API トークンは不要です。`gas/uploadContent.gs` と同じ `ADMIN_PASSWORD` だけを使います。

## セットアップ

1. Google Apps Script の新規プロジェクトを作り、`gas/studentScheduleToD1.gs` の内容を貼り付けます。
2. プロジェクトの設定 → スクリプトプロパティに次を追加します。

| プロパティ | 値 |
| --- | --- |
| `ADMIN_PASSWORD` | Cloudflare Pages に設定してある `ADMIN_PASSWORD` と同じ文字列 |
| `CLOUD_BASE_URL` | 省略可。既定は `https://viewing-guide-new-version.pages.dev` |

3. `testCloudConnection` を実行するとログイン確認だけを行います（保存はしません）。
4. `syncStudentScheduleToD1` を実行すると同期されます。スプレッドシートのメニュー「SGfes」からも実行できます。

`ADMIN_PASSWORD` はスクリプトプロパティにだけ保存し、ソースコードやスプレッドシートには書かないでください。

## 送信先

| メソッド | パス | 認証 | 役割 |
| --- | --- | --- | --- |
| `POST` | `/api/admin/login` | `ADMIN_PASSWORD` | 12時間有効の管理者トークンを取得 |
| `PUT` | `/api/student/schedule` | 管理者トークン | スケジュールを D1 に保存 |
| `GET` | `/api/student/schedule` | 生徒ログインCookie | 保存済みスケジュールを取得 |

`functions/api/student/schedule.ts` が受け口です。書き込みは管理者トークン、読み出しは生徒ログインが必要なので、校内向けの内容が公開 API に出ることはありません。

## 保存される形

```json
{
  "source": "spreadsheet",
  "spreadsheetId": "1f-zz17...",
  "fetchedAt": "2026-11-10T00:00:00.000Z",
  "savedAt": "2026-11-10T00:00:01.000Z",
  "sheets": [
    {
      "name": "高校生スケジュール",
      "rows": [
        {
          "rowIndex": 2,
          "section": "SGfes 前日の流れ 9/17（木）【 準備 】",
          "timeLabel": "",
          "content": "SGfes 前日の流れ 9/17（木）【 準備 】",
          "extra": "",
          "isHeading": true
        }
      ]
    }
  ]
}
```

| フィールド | 内容 |
| --- | --- |
| `rowIndex` | シート上の行番号（1始まり） |
| `section` | 直前の見出し（`SGfes …` で始まる行） |
| `timeLabel` | 時刻セル（例: `8:25`, `9:00〜14:30`, `~14:25`）。時刻でない行は空 |
| `content` | 内容セル。時刻の無い行はA列とB列を連結 |
| `extra` | C列以降の内容（2列構成の日は `A ｜ B` のように連結） |
| `isHeading` | 見出し行なら `true` |

## 同期の動き

- 実行のたびに `student_schedule` ドキュメント全体を上書きします（行の追加・削除・並び替えがそのまま反映されます）。
- 本文は 4MB 上限（現在のシートは約16KB）。
- `installDailyTrigger` を実行すると、6時間ごとの自動同期トリガーを設定します（既存の同名トリガーは削除してから作り直します）。

## 注意

- サイト側の画面はまだこのドキュメントを読んでいません。表示に使う場合は `GET /api/student/schedule` を呼ぶ実装を追加してください。
- 保存には Cloudflare Pages の再デプロイ（`functions/api/student/schedule.ts` の反映）が必要です。
