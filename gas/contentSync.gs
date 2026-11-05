const ANNOUNCEMENT_SHEET_ID = '1Ajv5ErGHjhIz740IaB-IqhywYkV66dREwOdk7G3EiEg';
const CLASS_PROJECT_SHEET_ID = '1RgOhPj3OjILxv1oGNzfDxLucK68WbX0T2eNGXpHjdjI';

const CLASS_METADATA = {
  '1A': { grade: '1年', classNumber: '1年A組', building: 'C棟', floor: '3F', location: 'C棟 3F 1-A教室' },
  '1B': { grade: '1年', classNumber: '1年B組', building: 'C棟', floor: '3F', location: 'C棟 3F 1-B教室' },
  '1C': { grade: '1年', classNumber: '1年C組', building: 'C棟', floor: '3F', location: 'C棟 3F 1-C教室' },
  '1D': { grade: '1年', classNumber: '1年D組', building: 'C棟', floor: '3F', location: 'C棟 3F 1-D教室' },
  '1E': { grade: '1年', classNumber: '1年E組', building: 'C棟', floor: '2F', location: 'C棟 2F 1-E教室' },
  '1F': { grade: '1年', classNumber: '1年F組', building: 'C棟', floor: '2F', location: 'C棟 2F 1-F教室' },
  '1G': { grade: '1年', classNumber: '1年G組', building: 'C棟', floor: '2F', location: 'C棟 2F 1-G教室' },
  '1H': { grade: '1年', classNumber: '1年H組', building: 'C棟', floor: '2F', location: 'C棟 2F 1-H教室' },
  '1I': { grade: '1年', classNumber: '1年I組', building: 'C棟', floor: '2F', location: 'C棟 2F 1-I教室' },
  '1J': { grade: '1年', classNumber: '1年J組', building: 'C棟', floor: '2F', location: 'C棟 2F 1-J教室' },
  '2A': { grade: '2年', classNumber: '2年A組', building: 'M棟', floor: 'B2F', location: 'M棟 B2F 2-A教室' },
  '2B': { grade: '2年', classNumber: '2年B組', building: 'M棟', floor: 'B2F', location: 'M棟 B2F 2-B教室' },
  '2C': { grade: '2年', classNumber: '2年C組', building: 'M棟', floor: 'B2F', location: 'M棟 B2F 2-C教室' },
  '2D': { grade: '2年', classNumber: '2年D組', building: 'M棟', floor: 'B1F', location: 'M棟 B1F 2-D教室' },
  '2E': { grade: '2年', classNumber: '2年E組', building: 'M棟', floor: 'B1F', location: 'M棟 B1F 2-E教室' },
  '2F': { grade: '2年', classNumber: '2年F組', building: 'M棟', floor: 'B1F', location: 'M棟 B1F 2-F教室' },
  '2G': { grade: '2年', classNumber: '2年G組', building: 'M棟', floor: '1F', location: 'M棟 1F 2-G教室' },
  '2H': { grade: '2年', classNumber: '2年H組', building: 'M棟', floor: '1F', location: 'M棟 1F 2-H教室' },
  '2I': { grade: '2年', classNumber: '2年I組', building: 'M棟', floor: '1F', location: 'M棟 1F 2-I教室' },
  '2J': { grade: '2年', classNumber: '2年J組', building: 'M棟', floor: 'B1F', location: 'M棟 B1F 2-J教室' },
  '2K': { grade: '2年', classNumber: '2年K組', building: 'M棟', floor: '1F', location: 'M棟 1F 2-K教室' }
};

function syncAllToCloud() {
  try {
    const announcementResult = syncAnnouncementsToCloud();
    const projectResult = syncClassProjectsToCloud();
    const message = 'お知らせ ' + announcementResult.count + ' 件 / クラス企画 ' + projectResult.count + ' 件を保存しました';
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

    const pinned = row[4] === true || String(row[4] || '').toLowerCase() === 'true';

    announcements.push({
      id: makeId('ann-', dedupeKey),
      timestamp: timestamp,
      category: normalizeAnnouncementCategory(row[1]),
      title: title,
      content: String(row[3] || '').trim(),
      isPinned: pinned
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

function syncClassProjectsToCloud() {
  const sheet = SpreadsheetApp.openById(CLASS_PROJECT_SHEET_ID).getSheets()[0];
  const values = sheet.getDataRange().getValues();
  const existing = readExistingProjects();
  const projects = [];
  const usedIds = {};

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    if (!row || row.length === 0) continue;

    const firstCell = String(row[0] || '').trim();
    if (!firstCell || firstCell.indexOf('クラス') >= 0 || firstCell.toLowerCase() === 'id') continue;

    const legacy = isLegacyLayout(firstCell);
    const meta = resolveClassMeta(firstCell);
    if (!meta) continue;

    const offset = legacy ? 1 : 0;
    const title = String(row[1 + offset] || '').trim();
    if (!title) continue;

    const previous = existing['p-' + meta.code.toLowerCase()] || {};
    const catchphrase = String(row[2 + offset] || '').trim();
    const categoryRaw = String(row[3 + offset] || '').trim();
    const organizer = legacy ? '' : String(row[4 + offset] || '').trim();
    const descriptionRaw = String(row[5 + offset] || '').trim();
    const duration = String(row[6 + offset] || '').trim();
    const capacity = String(row[7 + offset] || '').trim();
    const rulesRaw = String(row[8 + offset] || '').trim();
    const ticketRaw = String(row[9 + offset] || '').trim();
    const menuPrice = String(row[10 + offset] || '').trim();
    const highlights = [
      String(row[11 + offset] || '').trim(),
      String(row[12 + offset] || '').trim(),
      String(row[13 + offset] || '').trim()
    ].filter(function (item) {
      return item.length > 0;
    });

    const parsed = parseDescription(descriptionRaw);
    const id = 'p-' + meta.code.toLowerCase();
    if (usedIds[id]) continue;
    usedIds[id] = true;

    const project = {
      id: id,
      grade: meta.grade,
      classNumber: meta.classNumber,
      title: title,
      catchphrase: catchphrase,
      category: normalizeProjectCategory(categoryRaw),
      rawCategory: categoryRaw,
      location: parsed.location || meta.location,
      building: meta.building,
      floor: meta.floor,
      description: parsed.summary || descriptionRaw,
      fullDetails: descriptionRaw,
      highlights: highlights,
      duration: duration,
      capacity: capacity,
      organizer: organizer,
      timeSlot: parsed.time,
      menuPrice: menuPrice,
      ticketText: ticketRaw,
      rules: parseList(rulesRaw),
      congestion: {
        level: 'smooth',
        waitTimeMinutes: 0,
        ticketRequired: isTicketRequired(ticketRaw)
      }
    };

    if (previous.imageUrl) project.imageUrl = previous.imageUrl;
    if (previous.posterPdf) project.posterPdf = previous.posterPdf;
    if (!project.highlights.length && previous.highlights) project.highlights = previous.highlights;

    projects.push(project);
  }

  if (projects.length === 0) {
    throw new Error('クラス企画シートにデータがありません');
  }

  projects.sort(function (a, b) {
    return a.id.localeCompare(b.id);
  });

  uploadContent({ projects: projects });
  Logger.log('クラス企画 ' + projects.length + ' 件を保存しました');
  return { status: 'success', count: projects.length, data: projects };
}

function readExistingProjects() {
  const map = {};
  try {
    const current = fetchCloudContent();
    if (current && current.success && current.data && Array.isArray(current.data.projects)) {
      current.data.projects.forEach(function (project) {
        if (project && project.id) map[project.id] = project;
      });
    }
  } catch (error) {
    return map;
  }
  return map;
}

function isLegacyLayout(firstCell) {
  return /^[12][A-K]$/i.test(firstCell.replace(/[\s\-_]/g, ''));
}

function resolveClassMeta(firstCell) {
  const compact = firstCell.replace(/[\s\-_]/g, '').toUpperCase();
  const direct = compact.match(/^([12])([A-K])$/);
  if (direct) {
    return buildClassMeta(direct[1] + direct[2]);
  }
  const japanese = firstCell.replace(/\s+/g, '').match(/^([12])年([A-K])組?/);
  if (japanese) {
    return buildClassMeta(japanese[1] + japanese[2]);
  }
  return null;
}

function buildClassMeta(code) {
  const meta = CLASS_METADATA[code];
  if (!meta) return null;
  return {
    code: code,
    grade: meta.grade,
    classNumber: meta.classNumber,
    building: meta.building,
    floor: meta.floor,
    location: meta.location
  };
}

function parseDescription(text) {
  if (!text) return { summary: '', location: '', time: '' };

  const lines = text.split(/\r?\n/);
  const summaryLines = [];
  let location = '';
  let time = '';

  lines.forEach(function (line) {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (/^(会場|場所|教室)\s*[:：]/.test(trimmed)) {
      location = trimmed.replace(/^(会場|場所|教室)\s*[:：]\s*/, '');
      return;
    }
    if (/^(時間|開催時間|営業時間)\s*[:：]/.test(trimmed)) {
      time = trimmed.replace(/^(時間|開催時間|営業時間)\s*[:：]\s*/, '');
      return;
    }
    summaryLines.push(trimmed);
  });

  return {
    summary: summaryLines.join('\n'),
    location: location,
    time: time
  };
}

function parseList(text) {
  if (!text) return [];
  return text
    .split(/\r?\n|、/)
    .map(function (item) {
      return item.trim().replace(/^[・\-*]\s*/, '');
    })
    .filter(function (item) {
      return item.length > 0;
    });
}

function isTicketRequired(ticketRaw) {
  if (!ticketRaw) return false;
  const text = String(ticketRaw);
  if (text.indexOf('なし') >= 0 || text.indexOf('不要') >= 0) return false;
  if (text.toLowerCase() === 'no') return false;
  return text.indexOf('あり') >= 0 || text.indexOf('要') >= 0 || text.toLowerCase() === 'yes';
}

function normalizeAnnouncementCategory(raw) {
  const text = String(raw || '');
  if (text.indexOf('重要') >= 0 || text.indexOf('緊急') >= 0) return '重要';
  if (text.indexOf('混雑') >= 0) return '混雑情報';
  if (text.indexOf('変更') >= 0 || text.indexOf('中止') >= 0) return 'プログラム変更';
  return '一般案内';
}

function normalizeProjectCategory(raw) {
  const text = String(raw || '');
  if (text.indexOf('カフェ') >= 0 || text.indexOf('飲食') >= 0 || text.indexOf('喫茶') >= 0) return 'カフェ・飲食';
  if (text.indexOf('縁日') >= 0 || text.indexOf('ゲーム') >= 0 || text.indexOf('祭り') >= 0) return '縁日・ゲーム';
  if (
    text.indexOf('ホラー') >= 0 ||
    text.indexOf('お化け屋敷') >= 0 ||
    text.indexOf('脱出') >= 0 ||
    text.indexOf('アトラクション') >= 0 ||
    text.indexOf('体験') >= 0 ||
    text.indexOf('謎解き') >= 0
  ) {
    return 'アトラクション・体験';
  }
  if (text.indexOf('展示') >= 0 || text.indexOf('研究') >= 0) return '展示・研究';
  if (text.indexOf('演劇') >= 0 || text.indexOf('劇') >= 0) return '演劇・劇';
  if (text.indexOf('ステージ') >= 0 || text.indexOf('音楽') >= 0) return 'ステージ・音楽';
  if (text.indexOf('進路') >= 0 || text.indexOf('特別') >= 0) return '特別企画・進路';
  return 'アトラクション・体験';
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
