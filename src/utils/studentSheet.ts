export interface StudentSheetTab {
  name: string;
  rows: string[][];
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

export async function fetchStudentSheet(): Promise<StudentSheetResult> {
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
