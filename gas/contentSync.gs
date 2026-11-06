const ANNOUNCEMENT_SHEET_ID = '1Ajv5ErGHjhIz740IaB-IqhywYkV66dREwOdk7G3EiEg';

function syncAllToCloud() {
  try {
    const parts = [];
    if (typeof syncAnnouncementsToCloud === 'function') {
      parts.push('お知らせ ' + syncAnnouncementsToCloud().count + ' 件');
    }
    if (typeof syncClassProjectsToCloud === 'function') {
      parts.push('クラス企画 ' + syncClassProjectsToCloud().count + ' 件');
    }
    if (parts.length === 0) {
      throw new Error('同期できるスクリプトが見つかりません');
    }
    const message = parts.join(' / ') + 'を保存しました';
    Logger.log(message);
    return { status: 'success', message: message };
  } catch (error) {
    const message = '同期に失敗しました: ' + error.toString();
    Logger.log(message);
    return { status: 'error', message: message };
  }
}

function syncAnnouncementsToCloud() {
  const sheet = SpreadsheetApp.openById(ANNOUNCEMENT_SHEET_ID).getSheets()[0];
  const values = sheet.getDataRange().getValues();
  const announcements = [];
  const seen = {};

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    if (!row || row.length === 0) continue;

    const firstCell = String(row[0] || '').trim();
    if (!firstCell || firstCell.indexOf('日時') >= 0) continue;

    const title = String(row[2] || '').trim();
    if (!title) continue;

    const timestamp = formatSheetDate(row[0]);
    const dedupeKey = timestamp + '|' + title;
    if (seen[dedupeKey]) continue;
    seen[dedupeKey] = true;

    announcements.push({
      id: makeId('ann-', dedupeKey),
      timestamp: timestamp,
      category: normalizeAnnouncementCategory(row[1]),
      title: title,
      content: String(row[3] || '').trim(),
      isPinned: row[4] === true || String(row[4] || '').toLowerCase() === 'true'
    });
  }

  announcements.sort(function (a, b) {
    return b.timestamp.localeCompare(a.timestamp);
  });

  if (announcements.length === 0) {
    throw new Error('お知らせシートにデータがありません');
  }

  uploadContent({ announcements: announcements });
  Logger.log('お知らせ ' + announcements.length + ' 件を保存しました');
  return { status: 'success', count: announcements.length, data: announcements };
}

function normalizeAnnouncementCategory(raw) {
  const text = String(raw || '');
  if (text.indexOf('重要') >= 0 || text.indexOf('緊急') >= 0) return '重要';
  if (text.indexOf('混雑') >= 0) return '混雑情報';
  if (text.indexOf('変更') >= 0 || text.indexOf('中止') >= 0) return 'プログラム変更';
  return '一般案内';
}

function formatSheetDate(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy/MM/dd HH:mm');
  }
  return String(value || '').trim();
}

function makeId(prefix, text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text, Utilities.Charset.UTF_8);
  let hex = '';
  for (let i = 0; i < 8; i++) {
    const value = (bytes[i] + 256) % 256;
    hex += ('0' + value.toString(16)).slice(-2);
  }
  return prefix + hex;
}

function installAutoSyncTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'syncAllToCloud') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  ScriptApp.newTrigger('syncAllToCloud').timeBased().everyMinutes(5).create();
  return { status: 'success', message: '5分ごとの自動同期を設定しました' };
}
