export interface StudentSheetTab {
  name: string;
  rows: string[][];
  blocks?: SheetBlock[];
}

export interface StudentSheetPayload {
  source: string;
  fetchedAt: string;
  sheets: StudentSheetTab[];
}

export type StudentSheetStatus = 'ok' | 'unauthorized' | 'unconfigured' | 'error';

export interface StudentSheetResult {
  status: StudentSheetStatus;
  payload?: StudentSheetPayload;
}

export type SheetBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'table'; header: string[]; rows: string[][] };

const HEADING_LIMIT = 64;

const isEmpty = (value: string | undefined) => !value || !value.trim();

function buildTable(input: string[][]): SheetBlock | null {
  if (input.length === 0) return null;

  const width = input.reduce((max, row) => Math.max(max, row.length), 0);
  const used: number[] = [];
  for (let column = 0; column < width; column++) {
    if (input.some((row) => !isEmpty(row[column]))) used.push(column);
  }
  if (used.length === 0) return null;

  const trimmed = input.map((row) => used.map((column) => (row[column] || '').trim()));
  const single = trimmed.length === 1;
  const header = single ? [] : trimmed[0];
  const rows = single ? trimmed : trimmed.slice(1);

  return { kind: 'table', header, rows };
}

export function buildSheetBlocks(rows: string[][]): SheetBlock[] {
  const blocks: SheetBlock[] = [];
  let table: string[][] = [];

  const flushTable = () => {
    if (table.length === 0) return;
    const block = buildTable(table);
    if (block) blocks.push(block);
    table = [];
  };

  for (const raw of rows) {
    if (!Array.isArray(raw)) continue;
    const filled = raw.filter((cell) => !isEmpty(cell));

    if (filled.length === 0) {
      flushTable();
      continue;
    }

    if (filled.length === 1) {
      flushTable();
      const text = filled[0].trim();
      const isValueLine =
        /[。、,，]$/.test(text) ||
        /\d{1,2}[:：]\d{2}/.test(text) ||
        /^(最終更新|更新日|更新\s*[:：])/.test(text);
      if (text.length <= HEADING_LIMIT && !isValueLine) {
        blocks.push({ kind: 'heading', text });
      } else {
        blocks.push({ kind: 'text', text });
      }
      continue;
    }

    table.push(raw);
  }

  flushTable();
  return blocks;
}

interface ScheduleRow {
  timeLabel?: string;
  content?: string;
  extra?: string;
  isHeading?: boolean;
}

interface ScheduleSheet {
  name?: string;
  rows?: ScheduleRow[];
}

function buildScheduleBlocks(rows: ScheduleRow[]): SheetBlock[] {
  const blocks: SheetBlock[] = [];
  let table: string[][] = [];

  const flushTable = () => {
    if (table.length === 0) return;
    blocks.push({ kind: 'table', header: [], rows: table });
    table = [];
  };

  for (const row of rows) {
    const content = (row?.content || '').trim();
    if (row?.isHeading) {
      flushTable();
      if (content) blocks.push({ kind: 'heading', text: content });
      continue;
    }

    const cells = scheduleRowToCells(row);
    const filled = cells.filter((cell) => cell !== '');
    if (filled.length === 0) continue;

    if (content.indexOf('更新の可能性') === 0) {
      flushTable();
      blocks.push({ kind: 'text', text: filled.join('\n') });
      continue;
    }

    const last = table[table.length - 1];
    if (!cells[0] && last) {
      const text = filled.join('\n');
      last[1] = last[1] ? last[1] + '\n' + text : text;
      continue;
    }

    if (!cells[0]) {
      flushTable();
      blocks.push({ kind: 'text', text: filled.join('\n') });
      continue;
    }

    table.push(cells);
  }

  flushTable();
  return blocks;
}

const scheduleRowToCells = (row: ScheduleRow): string[] => {
  const time = (row.timeLabel || '').trim();
  const content = (row.content || '').trim();
  const extra = (row.extra || '')
    .split(' ｜ ')
    .map((cell) => cell.trim())
    .filter((cell) => cell !== '');
  return [time, content, ...extra];
};

async function fetchStudentSchedule(): Promise<StudentSheetResult | null> {
  try {
    const response = await fetch('/api/student/schedule', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (response.status === 401) return { status: 'unauthorized' };
    if (!response.ok) return null;

    const payload = (await response.json()) as {
      success?: boolean;
      data?: { fetchedAt?: string; source?: string; sheets?: ScheduleSheet[] };
    };
    const schedule = payload?.data;
    if (!payload.success || !schedule || !Array.isArray(schedule.sheets)) return null;

    const sheets = schedule.sheets
      .map((sheet) => {
        const scheduleRows = Array.isArray(sheet?.rows) ? sheet.rows : [];
        return {
          name: sheet?.name || '',
          rows: scheduleRows
            .map(scheduleRowToCells)
            .filter((cells) => cells.some((cell) => cell !== '')),
          blocks: buildScheduleBlocks(scheduleRows),
        };
      })
      .filter((sheet) => sheet.rows.length > 0);

    if (sheets.length === 0) return null;

    return {
      status: 'ok',
      payload: {
        source: schedule.source || 'd1',
        fetchedAt: schedule.fetchedAt || new Date().toISOString(),
        sheets,
      },
    };
  } catch {
    return null;
  }
}

export async function fetchStudentSheet(): Promise<StudentSheetResult> {
  const schedule = await fetchStudentSchedule();
  if (schedule) return schedule;

  try {
    const response = await fetch('/api/student/sheet', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (response.status === 401) return { status: 'unauthorized' };
    if (response.status === 503) return { status: 'unconfigured' };
    if (!response.ok) return { status: 'error' };

    const data = (await response.json()) as {
      success?: boolean;
      source?: string;
      fetchedAt?: string;
      sheets?: { name?: string; rows?: string[][] }[];
    };
    if (!data.success || !Array.isArray(data.sheets)) return { status: 'error' };

    return {
      status: 'ok',
      payload: {
        source: data.source || 'sheet',
        fetchedAt: data.fetchedAt || new Date().toISOString(),
        sheets: data.sheets.map((sheet) => ({
          name: sheet.name || '',
          rows: Array.isArray(sheet.rows) ? sheet.rows : [],
        })),
      },
    };
  } catch {
    return { status: 'error' };
  }
}
