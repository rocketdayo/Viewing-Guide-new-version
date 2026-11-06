const CLASS_PROJECT_SHEET_ID = '1J2OgH0TQu4TzdlPLbxpBma8o9LPg97j0bZjQHnibTAs';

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

function syncClassProjectsToCloud() {
  const sheet = SpreadsheetApp.openById(CLASS_PROJECT_SHEET_ID).getSheets()[0];
  const values = sheet.getDataRange().getValues();
  const header = findHeader(values);
  const headerLayout = header ? buildHeaderLayout(header.labels) : null;
  const existing = readExistingProjects();
  const projects = [];
  const usedIds = {};

  Logger.log(header ? '見出し行: ' + header.labels.join(' | ') : '見出し行が見つからないため位置で読み取ります');

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    if (!row || row.length === 0) continue;
    if (header && i === header.index) continue;

    const firstCell = String(row[0] || '').trim();
    if (!firstCell) continue;

    const meta = resolveClassMeta(firstCell);
    if (!meta) continue;

    const layout = headerLayout || positionalLayout(firstCell);
    const title = readCell(row, layout.titleIndex);
    if (!title) continue;

    const id = 'p-' + meta.code.toLowerCase();
    if (usedIds[id]) continue;
    usedIds[id] = true;

    const previous = existing[id] || {};
    const categoryRaw = readCell(row, layout.categoryIndex);
    const descriptionRaw = readCell(row, layout.descriptionIndex);
    const ticketRaw = readCell(row, layout.ticketIndex);
    const parsed = parseDescription(descriptionRaw);
    const highlights = layout.highlightsIndexes
      .map(function (index) {
        return readCell(row, index);
      })
      .filter(function (item) {
        return item.length > 0;
      });

    const project = {
      id: id,
      grade: meta.grade,
      classNumber: meta.classNumber,
      title: title,
      catchphrase: readCell(row, layout.catchphraseIndex),
      category: normalizeProjectCategory(categoryRaw),
      rawCategory: categoryRaw,
      location: parsed.location || readCell(row, layout.locationIndex) || meta.location,
      building: meta.building,
      floor: meta.floor,
      description: parsed.summary || descriptionRaw,
      fullDetails: descriptionRaw,
      highlights: highlights.length > 0 ? highlights : previous.highlights || [],
      duration: readCell(row, layout.durationIndex),
      capacity: readCell(row, layout.capacityIndex),
      organizer: readCell(row, layout.organizerIndex),
      timeSlot: parsed.time,
      menuPrice: readCell(row, layout.priceIndex),
      ticketText: ticketRaw,
      rules: parseList(readCell(row, layout.rulesIndex)),
      congestion: {
        level: 'smooth',
        waitTimeMinutes: 0,
        ticketRequired: isTicketRequired(ticketRaw)
      }
    };

    if (previous.imageUrl) project.imageUrl = previous.imageUrl;
    if (previous.posterPdf) project.posterPdf = previous.posterPdf;

    projects.push(project);
  }

  if (projects.length === 0) {
    throw new Error('クラス企画シートにデータがありません。1列目のクラス名を確認してください');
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

function findHeader(values) {
  const limit = Math.min(values.length, 5);
  for (let i = 0; i < limit; i++) {
    const row = values[i] || [];
    const labels = row.map(function (cell) {
      return String(cell === null || cell === undefined ? '' : cell).trim();
    });
    const hasTitle = labels.some(function (label) {
      return label.indexOf('タイトル') >= 0 || label.indexOf('企画名') >= 0;
    });
    if (hasTitle) {
      return { index: i, labels: labels };
    }
  }
  return null;
}

function buildHeaderLayout(labels) {
  const titleIndex = findLabel(labels, ['タイトル', '企画名']);
  if (titleIndex < 0) return null;

  const highlightStart = findLabel(labels, ['見どころ']);
  return {
    classIndex: pickLabel(labels, ['クラス', '組'], titleIndex - 1),
    titleIndex: titleIndex,
    catchphraseIndex: pickLabel(labels, ['キャッチコピー', 'キャッチ', '一言'], titleIndex + 1),
    categoryIndex: pickLabel(labels, ['カテゴリ', 'ジャンル', '分類'], titleIndex + 2),
    organizerIndex: pickLabel(labels, ['団体名', '団体', '出展者', '企画者'], titleIndex + 3),
    descriptionIndex: pickLabel(labels, ['説明', '内容', '詳細'], titleIndex + 4),
    locationIndex: pickLabel(labels, ['会場', '場所', '教室'], -1),
    durationIndex: pickLabel(labels, ['所要時間', '所要', '時間'], titleIndex + 5),
    capacityIndex: pickLabel(labels, ['定員', '人数', '入場'], titleIndex + 6),
    rulesIndex: pickLabel(labels, ['注意'], titleIndex + 7),
    ticketIndex: pickLabel(labels, ['整理券', 'チケット', '券'], titleIndex + 8),
    priceIndex: pickLabel(labels, ['価格', '料金', '値段', '金額'], titleIndex + 9),
    highlightsIndexes:
      highlightStart >= 0
        ? [highlightStart, highlightStart + 1, highlightStart + 2]
        : [titleIndex + 10, titleIndex + 11, titleIndex + 12]
  };
}

function positionalLayout(firstCell) {
  const legacy = /^[12][A-K]$/i.test(firstCell.replace(/[\s\-_]/g, ''));
  const offset = legacy ? 1 : 0;
  return {
    classIndex: 0,
    titleIndex: 1 + offset,
    catchphraseIndex: 2 + offset,
    categoryIndex: 3 + offset,
    organizerIndex: legacy ? -1 : 4,
    locationIndex: legacy ? 5 : -1,
    descriptionIndex: 5 + offset,
    durationIndex: 6 + offset,
    capacityIndex: 7 + offset,
    rulesIndex: 8 + offset,
    ticketIndex: 9 + offset,
    priceIndex: 10 + offset,
    highlightsIndexes: [11 + offset, 12 + offset, 13 + offset]
  };
}

function findLabel(labels, keywords) {
  for (let i = 0; i < labels.length; i++) {
    const label = labels[i];
    for (let k = 0; k < keywords.length; k++) {
      if (label.indexOf(keywords[k]) >= 0) return i;
    }
  }
  return -1;
}

function pickLabel(labels, keywords, fallback) {
  const index = findLabel(labels, keywords);
  return index >= 0 ? index : fallback;
}

function readCell(row, index) {
  if (index === undefined || index === null || index < 0) return '';
  const value = row[index];
  if (value === null || value === undefined) return '';
  return String(value).trim();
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
