const CONGESTION_CLOUD_BASE_URL = 'https://viewing-guide-new-version.pages.dev';
const CONGESTION_STATUS_SHEET_NAME = 'status';
const CONGESTION_ADMIN_PASSWORD_PROPERTY = 'ADMIN_PASSWORD';

function syncCongestionToCloud() {
  try {
    const snapshot = buildCongestionSnapshot();
    const count = Object.keys(snapshot).length;
    if (count === 0) {
      throw new Error('status シートにクラス名が入っていません');
    }
    const updatedAt = pushCongestion(snapshot);
    Logger.log('混雑状況 ' + count + ' 件を保存しました ' + updatedAt);
    return { status: 'success', count: count, updatedAt: updatedAt };
  } catch (error) {
    const message = '混雑状況の同期に失敗しました: ' + error.toString();
    Logger.log(message);
    return { status: 'error', message: message };
  }
}

function buildCongestionSnapshot() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONGESTION_STATUS_SHEET_NAME);
  if (!sheet) return {};

  const values = sheet.getDataRange().getValues();
  const snapshot = {};

  for (let i = 1; i < values.length; i++) {
    const row = values[i] || [];
    const code = normalizeCongestionClassCode(row[0]);
    if (!code) continue;

    const statusText = String(row[2] === null || row[2] === undefined ? '' : row[2]).trim() || '未設定';
    const waitMinutes = toWaitMinutes(row[3]);
    const detailText = String(row[4] === null || row[4] === undefined ? '' : row[4]).trim();
    const rawWait = String(row[3] === null || row[3] === undefined || row[3] === '' ? 0 : row[3]).trim();

    snapshot[code] = {
      classCode: code,
      statusText: statusText,
      waitTimeMinutes: waitMinutes,
      detailText: detailText,
      level: congestionLevelFrom(statusText, waitMinutes, detailText),
      rawWait: rawWait,
      time: formatCongestionTime(row[5])
    };
  }

  return snapshot;
}

function pushCongestion(data) {
  const password = PropertiesService.getScriptProperties().getProperty(CONGESTION_ADMIN_PASSWORD_PROPERTY);
  if (!password) {
    throw new Error('スクリプトプロパティ ' + CONGESTION_ADMIN_PASSWORD_PROPERTY + ' が設定されていません');
  }

  const loginResponse = UrlFetchApp.fetch(CONGESTION_CLOUD_BASE_URL + '/api/admin/login', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ password: password }),
    muteHttpExceptions: true
  });

  const login = JSON.parse(loginResponse.getContentText());
  if (!login.success || !login.token) {
    throw new Error('ログインに失敗しました: ' + loginResponse.getResponseCode() + ' ' + loginResponse.getContentText());
  }

  const saveResponse = UrlFetchApp.fetch(CONGESTION_CLOUD_BASE_URL + '/api/congestion', {
    method: 'put',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + login.token },
    payload: JSON.stringify({ data: data }),
    muteHttpExceptions: true
  });

  const saved = JSON.parse(saveResponse.getContentText());
  if (!saved.success) {
    throw new Error('保存に失敗しました: ' + saveResponse.getResponseCode() + ' ' + saveResponse.getContentText());
  }

  return saved.updatedAt;
}

function congestionLevelFrom(statusText, waitMinutes, detailText) {
  const text = String(statusText || '');
  const detail = String(detailText || '');
  if (text.indexOf('休') >= 0 || text.indexOf('終了') >= 0 || text.indexOf('閉') >= 0 || text.indexOf('準備') >= 0 || text.indexOf('中止') >= 0) {
    return 'closed';
  }
  if (text.indexOf('券') >= 0 || detail.indexOf('整理券') >= 0) {
    return 'ticket';
  }
  if (text.indexOf('大混') >= 0 || text.indexOf('混んでいる') >= 0 || text.indexOf('混雑') >= 0 || waitMinutes >= 35) {
    return 'crowded';
  }
  if (text.indexOf('普通') >= 0 || text.indexOf('やや') >= 0 || waitMinutes >= 15) {
    return 'moderate';
  }
  return 'smooth';
}

function normalizeCongestionClassCode(value) {
  const raw = String(value === null || value === undefined ? '' : value);
  const normalized = raw.replace(/[Ａ-Ｚａ-ｚ０-９]/g, function (char) {
    return String.fromCharCode(char.charCodeAt(0) - 0xfee0);
  });
  const match = normalized.replace(/\s+/g, '').match(/^([12])(?:年)?[-_]?([A-K])(?:組)?$/i);
  if (!match) return '';
  return (match[1] + match[2]).toUpperCase();
}

function toWaitMinutes(value) {
  if (value === null || value === undefined || value === '') return 0;
  const digits = String(value).match(/(\d+)/);
  if (!digits) return 0;
  const minutes = parseInt(digits[1], 10);
  if (isNaN(minutes) || minutes < 0) return 0;
  return Math.min(minutes, 600);
}

function formatCongestionTime(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, 'JST', 'HH:mm');
  }
  return String(value === null || value === undefined ? '' : value).trim();
}

function installCongestionSyncTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'syncCongestionToCloud') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  ScriptApp.newTrigger('syncCongestionToCloud').timeBased().everyMinutes(5).create();
  return { status: 'success', message: '5分ごとの自動同期を設定しました' };
}
