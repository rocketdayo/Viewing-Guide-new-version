const SPREADSHEET_ID = '1f-zz17oYryqgRMMwCztH0W0oiK9eoD6WLEdb3zK1ysY';

const SHEET_TABLE = 'student_schedule_sheets';
const ROW_TABLE = 'student_schedule_rows';

const PROP_ACCOUNT_ID = 'CLOUDFLARE_ACCOUNT_ID';
const PROP_DATABASE_ID = 'CLOUDFLARE_D1_DATABASE_ID';
const PROP_API_TOKEN = 'CLOUDFLARE_API_TOKEN';

const MAX_CELL_LENGTH = 4000;
const BATCH_SIZE = 40;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('SGfes')
    .addItem('D1へスケジュールを送信', 'syncStudentScheduleToD1')
    .addItem('D1接続とテーブルを確認', 'checkD1Connection')
    .addToUi();
}

function syncStudentScheduleToD1() {
  const props = PropertiesService.getScriptProperties();
  const accountId = props.getProperty(PROP_ACCOUNT_ID);
  const databaseId = props.getProperty(PROP_DATABASE_ID);
  const apiToken = props.getProperty(PROP_API_TOKEN);

  if (!accountId || !databaseId || !apiToken) {
    throw new Error(
      'スクリプトプロパティに ' +
        PROP_ACCOUNT_ID +
        ' / ' +
        PROP_DATABASE_ID +
        ' / ' +
        PROP_API_TOKEN +
        ' を設定してください'
    );
  }

  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  const syncedAt = new Date().toISOString();
  const parsedSheets = spreadsheet.getSheets().map(parseSheet);

  const statements = buildSchemaStatements();

  parsedSheets.forEach(function (parsed) {
    statements.push({
      sql: 'DELETE FROM ' + ROW_TABLE + ' WHERE spreadsheet_id = ? AND sheet_name = ?',
      params: [SPREADSHEET_ID, parsed.name]
    });

    parsed.rows.forEach(function (row) {
      statements.push({
        sql:
          'INSERT INTO ' +
          ROW_TABLE +
          ' (spreadsheet_id, sheet_name, row_index, section, time_label, content, extra, is_heading) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        params: [
          SPREADSHEET_ID,
          parsed.name,
          row.rowIndex,
          row.section,
          row.timeLabel,
          row.content,
          row.extra,
          row.isHeading
        ]
      });
    });

    statements.push({
      sql:
        'INSERT INTO ' +
        SHEET_TABLE +
        ' (spreadsheet_id, sheet_name, row_count, synced_at) VALUES (?, ?, ?, ?) ' +
        'ON CONFLICT (spreadsheet_id, sheet_name) DO UPDATE SET row_count = excluded.row_count, synced_at = excluded.synced_at',
      params: [SPREADSHEET_ID, parsed.name, parsed.rows.length, syncedAt]
    });
  });

  const executed = executeBatch(accountId, databaseId, apiToken, statements);
  const totalRows = parsedSheets.reduce(function (sum, sheet) {
    return sum + sheet.rows.length;
  }, 0);
  const message =
    parsedSheets.length +
    'シート / ' +
    totalRows +
    '行をD1へ送信しました（' +
    executed +
    'ステートメント）';

  Logger.log(message);
  return { status: 'success', message: message, syncedAt: syncedAt, sheets: parsedSheets.length, rows: totalRows };
}

function checkD1Connection() {
  const props = PropertiesService.getScriptProperties();
  const statement = {
    sql: 'SELECT sheet_name, row_count, synced_at FROM ' + SHEET_TABLE + ' ORDER BY sheet_name'
  };
  const rows = executeQuery(
    props.getProperty(PROP_ACCOUNT_ID),
    props.getProperty(PROP_DATABASE_ID),
    props.getProperty(PROP_API_TOKEN),
    [statement]
  );
  Logger.log(JSON.stringify(rows, null, 2));
  return rows;
}

function parseSheet(sheet) {
  const values = sheet.getDataRange().getDisplayValues();
  const rows = [];
  let section = '';

  values.forEach(function (rawRow, index) {
    const cells = rawRow.map(normalizeCell);
    const hasContent = cells.some(function (cell) {
      return cell !== '';
    });
    if (!hasContent) return;

    const first = cells[0];
    const second = cells[1] || '';
    const rest = cells.slice(2).filter(function (cell) {
      return cell !== '';
    });
    const isHeading = second === '' && first.indexOf('SGfes') === 0;

    if (isHeading) {
      section = first;
      rows.push({
        rowIndex: index + 1,
        section: section,
        timeLabel: '',
        content: first,
        extra: rest.join(' ｜ '),
        isHeading: 1
      });
      return;
    }

    const timeLabel = isTimeLabel(first) ? first : '';
    const content = timeLabel ? second : joinParts([first, second]);

    rows.push({
      rowIndex: index + 1,
      section: section,
      timeLabel: timeLabel,
      content: content,
      extra: rest.join(' ｜ '),
      isHeading: 0
    });
  });

  return {
    name: sheet.getName(),
    rows: rows
  };
}

function normalizeCell(value) {
  const text = String(value === null || value === undefined ? '' : value)
    .replace(/\r\n?/g, '\n')
    .trim();
  return text.length > MAX_CELL_LENGTH ? text.slice(0, MAX_CELL_LENGTH) : text;
}

function joinParts(parts) {
  return parts
    .filter(function (part) {
      return part !== '';
    })
    .join(' ');
}

function isTimeLabel(value) {
  return /^[~〜]?\s*\d{1,2}[:：]\d{2}/.test(value);
}

function buildSchemaStatements() {
  return [
    {
      sql:
        'CREATE TABLE IF NOT EXISTS ' +
        SHEET_TABLE +
        ' (spreadsheet_id TEXT NOT NULL, sheet_name TEXT NOT NULL, row_count INTEGER NOT NULL, synced_at TEXT NOT NULL, PRIMARY KEY (spreadsheet_id, sheet_name))'
    },
    {
      sql:
        'CREATE TABLE IF NOT EXISTS ' +
        ROW_TABLE +
        ' (spreadsheet_id TEXT NOT NULL, sheet_name TEXT NOT NULL, row_index INTEGER NOT NULL, section TEXT, time_label TEXT, content TEXT, extra TEXT, is_heading INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (spreadsheet_id, sheet_name, row_index))'
    },
    {
      sql:
        'CREATE INDEX IF NOT EXISTS ' +
        ROW_TABLE +
        '_sheet_index ON ' +
        ROW_TABLE +
        ' (spreadsheet_id, sheet_name, row_index)'
    }
  ];
}

function executeBatch(accountId, databaseId, apiToken, statements) {
  let offset = 0;
  while (offset < statements.length) {
    const chunk = statements.slice(offset, offset + BATCH_SIZE);
    executeQuery(accountId, databaseId, apiToken, chunk);
    offset += chunk.length;
  }
  return statements.length;
}

function executeQuery(accountId, databaseId, apiToken, statements) {
  if (!accountId || !databaseId || !apiToken) {
    throw new Error('Cloudflare D1の接続情報が不足しています');
  }

  const url =
    'https://api.cloudflare.com/client/v4/accounts/' +
    encodeURIComponent(accountId) +
    '/d1/database/' +
    encodeURIComponent(databaseId) +
    '/query';

  const response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + apiToken },
    payload: JSON.stringify({ batch: statements }),
    muteHttpExceptions: true
  });

  const body = response.getContentText();
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch (error) {
    throw new Error('D1の応答を解析できませんでした: ' + response.getResponseCode() + ' ' + body);
  }

  if (!parsed.success) {
    const detail = (parsed.errors || [])
      .map(function (item) {
        return item.code + ': ' + item.message;
      })
      .join(' / ');
    throw new Error('D1の実行に失敗しました: ' + response.getResponseCode() + ' ' + detail);
  }

  const results = parsed.result || [];
  results.forEach(function (item) {
    if (item && item.success === false) {
      throw new Error('D1のステートメントが失敗しました: ' + JSON.stringify(item));
    }
  });

  const last = results.length > 0 ? results[results.length - 1] : null;
  return last && last.results ? last.results : [];
}

function installDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'syncStudentScheduleToD1') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  ScriptApp.newTrigger('syncStudentScheduleToD1').timeBased().everyHours(6).create();
}
