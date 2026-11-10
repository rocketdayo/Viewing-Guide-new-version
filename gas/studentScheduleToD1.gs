const SPREADSHEET_ID = '1f-zz17oYryqgRMMwCztH0W0oiK9eoD6WLEdb3zK1ysY';

const DEFAULT_CLOUD_BASE_URL = 'https://viewing-guide-new-version.pages.dev';
const SCHEDULE_PATH = '/api/student/schedule';
const LOGIN_PATH = '/api/admin/login';

const PROP_CLOUD_BASE_URL = 'CLOUD_BASE_URL';
const PROP_ADMIN_PASSWORD = 'ADMIN_PASSWORD';

const MAX_CELL_LENGTH = 4000;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('SGfes')
    .addItem('D1へスケジュールを送信', 'syncStudentScheduleToD1')
    .addItem('クラウド接続を確認', 'testCloudConnection')
    .addToUi();
}

function syncStudentScheduleToD1() {
  const props = PropertiesService.getScriptProperties();
  const password = props.getProperty(PROP_ADMIN_PASSWORD);
  if (!password) {
    throw new Error('スクリプトプロパティ ' + PROP_ADMIN_PASSWORD + ' を設定してください');
  }
  const baseUrl = cloudBaseUrl(props);

  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  const syncedAt = new Date().toISOString();
  const sheets = spreadsheet.getSheets().map(parseSheet);
  const totalRows = sheets.reduce(function (sum, sheet) {
    return sum + sheet.rows.length;
  }, 0);

  const token = loginToCloud(baseUrl, password);
  const response = UrlFetchApp.fetch(baseUrl + SCHEDULE_PATH, {
    method: 'put',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify({
      data: {
        source: 'spreadsheet',
        spreadsheetId: SPREADSHEET_ID,
        fetchedAt: syncedAt,
        sheets: sheets
      }
    }),
    muteHttpExceptions: true
  });

  const saved = parseResponse(response);
  if (!saved.success) {
    throw new Error('保存に失敗しました: ' + response.getResponseCode() + ' ' + response.getContentText());
  }
  if (!saved.updatedAt) {
    throw new Error('保存日時が返りませんでした: ' + response.getContentText());
  }

  const message =
    sheets.length + 'シート / ' + totalRows + '行を保存しました（' + saved.updatedAt + '）';
  Logger.log(message);
  return { status: 'success', message: message, updatedAt: saved.updatedAt, sheets: sheets.length, rows: totalRows };
}

function testCloudConnection() {
  const props = PropertiesService.getScriptProperties();
  const password = props.getProperty(PROP_ADMIN_PASSWORD);
  if (!password) {
    throw new Error('スクリプトプロパティ ' + PROP_ADMIN_PASSWORD + ' を設定してください');
  }
  const baseUrl = cloudBaseUrl(props);
  const token = loginToCloud(baseUrl, password);
  const message = 'ログインに成功しました: ' + baseUrl + '（トークン有効期限12時間）';
  Logger.log(message);
  Logger.log('トークン先頭: ' + token.slice(0, 12) + '…');
  return { status: 'success', message: message };
}

function cloudBaseUrl(props) {
  const configured = props.getProperty(PROP_CLOUD_BASE_URL);
  const base = configured || DEFAULT_CLOUD_BASE_URL;
  return base.replace(/\/+$/, '');
}

function loginToCloud(baseUrl, password) {
  const response = UrlFetchApp.fetch(baseUrl + LOGIN_PATH, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ password: password }),
    muteHttpExceptions: true
  });
  const login = parseResponse(response);
  if (!login.success || !login.token) {
    throw new Error('ログインに失敗しました: ' + response.getResponseCode() + ' ' + response.getContentText());
  }
  return login.token;
}

function parseResponse(response) {
  try {
    return JSON.parse(response.getContentText());
  } catch (error) {
    throw new Error('応答を解析できませんでした: ' + response.getResponseCode() + ' ' + response.getContentText());
  }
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
        isHeading: true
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
      isHeading: false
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

function installDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'syncStudentScheduleToD1') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  ScriptApp.newTrigger('syncStudentScheduleToD1').timeBased().everyHours(6).create();
}
