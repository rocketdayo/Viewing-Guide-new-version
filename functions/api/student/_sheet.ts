import type { StudentEnv } from './_auth';

export interface StudentSheetTab {
  name: string;
  rows: string[][];
}

export interface StudentSheetPayload {
  source: 'service-account' | 'csv';
  fetchedAt: string;
  sheets: StudentSheetTab[];
}

const MAX_SHEETS = 8;
const MAX_ROWS = 400;
const MAX_COLS = 14;
const MAX_CELL = 1600;
const MAX_CSV_BYTES = 512 * 1024;
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TOKEN_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const encoder = new TextEncoder();

let tokenCache: { token: string; expiresAt: number } | null = null;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === ',') {
      row.push(cell);
      cell = '';
      continue;
    }
    if (char === '\r') continue;
    if (char === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      continue;
    }
    cell += char;
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function normalizeRows(input: string[][]): string[][] {
  const rows = input
    .slice(0, MAX_ROWS)
    .map((row) =>
      row
        .slice(0, MAX_COLS)
        .map((cell) => (typeof cell === 'string' ? cell : String(cell ?? '')).replace(/\r/g, '').slice(0, MAX_CELL))
    );

  while (rows.length > 0 && rows[rows.length - 1].every((cell) => !cell.trim())) {
    rows.pop();
  }

  let columns = 0;
  for (const row of rows) {
    for (let index = row.length - 1; index >= 0; index--) {
      if (row[index] && row[index].trim()) {
        columns = Math.max(columns, index + 1);
        break;
      }
    }
  }
  if (columns === 0) return [];

  return rows.map((row) => {
    const next = row.slice(0, columns);
    while (next.length < columns) next.push('');
    return next;
  });
}

function base64UrlFromBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index++) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlFromText(value: string): string {
  return base64UrlFromBytes(encoder.encode(value));
}

function pemToDer(pem: string): Uint8Array {
  const body = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function readServiceAccount(env: StudentEnv): { email: string; key: string } | null {
  const email = (env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const key = (env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '').trim();
  if (!email || !key.includes('PRIVATE KEY')) return null;
  return { email, key };
}

export function isSheetConfigured(env: StudentEnv): boolean {
  if ((env.STUDENT_SHEET_CSV_URL || '').trim()) return true;
  return Boolean((env.STUDENT_SHEET_ID || '').trim() && readServiceAccount(env));
}

async function getAccessToken(email: string, key: string): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) {
    return tokenCache.token;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlFromText(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64UrlFromText(
    JSON.stringify({
      iss: email,
      scope: TOKEN_SCOPE,
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
    })
  );
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToDer(key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    encoder.encode(`${header}.${claims}`)
  );
  const assertion = `${header}.${claims}.${base64UrlFromBytes(new Uint8Array(signature))}`;

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error('SHEET_TOKEN_FAILED');
  }
  const data = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('SHEET_TOKEN_FAILED');
  }
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Math.max(60, (data.expires_in || 3600) - 60) * 1000,
  };
  return data.access_token;
}

async function loadFromServiceAccount(env: StudentEnv): Promise<StudentSheetTab[]> {
  const sheetId = (env.STUDENT_SHEET_ID || '').trim();
  const account = readServiceAccount(env);
  if (!sheetId || !account) {
    throw new Error('SHEET_NOT_CONFIGURED');
  }

  const token = await getAccessToken(account.email, account.key);
  const metaResponse = await fetch(
    `${SHEETS_API}/${encodeURIComponent(sheetId)}?fields=sheets(properties(title,hidden))`,
    { headers: { authorization: `Bearer ${token}` } }
  );
  if (!metaResponse.ok) {
    throw new Error(metaResponse.status === 401 || metaResponse.status === 403 ? 'SHEET_FORBIDDEN' : 'SHEET_UNAVAILABLE');
  }

  const meta = (await metaResponse.json()) as {
    sheets?: { properties?: { title?: string; hidden?: boolean } }[];
  };
  const tabs = (meta.sheets || [])
    .map((entry) => entry.properties || {})
    .filter((properties) => Boolean(properties.title) && !properties.hidden)
    .slice(0, MAX_SHEETS) as { title: string }[];

  if (tabs.length === 0) {
    throw new Error('SHEET_EMPTY');
  }

  const ranges = tabs
    .map((tab) => `ranges=${encodeURIComponent(`'${tab.title.replace(/'/g, "''")}'!A1:N${MAX_ROWS}`)}`)
    .join('&');
  const valuesResponse = await fetch(
    `${SHEETS_API}/${encodeURIComponent(sheetId)}/values:batchGet?${ranges}&valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS`,
    { headers: { authorization: `Bearer ${token}` } }
  );
  if (!valuesResponse.ok) {
    throw new Error(valuesResponse.status === 401 || valuesResponse.status === 403 ? 'SHEET_FORBIDDEN' : 'SHEET_UNAVAILABLE');
  }

  const values = (await valuesResponse.json()) as { valueRanges?: { values?: string[][] }[] };
  return tabs
    .map((tab, index) => ({
      name: tab.title,
      rows: normalizeRows(values.valueRanges?.[index]?.values || []),
    }))
    .filter((tab) => tab.rows.length > 0);
}

async function loadFromCsv(url: string): Promise<StudentSheetTab[]> {
  const response = await fetch(url, {
    headers: { accept: 'text/csv, text/plain, */*' },
    redirect: 'follow',
  });
  if (!response.ok) {
    throw new Error(response.status === 401 || response.status === 403 ? 'SHEET_FORBIDDEN' : 'SHEET_UNAVAILABLE');
  }

  const text = (await response.text()).slice(0, MAX_CSV_BYTES);
  if (/^\s*<!doctype html/i.test(text) || /accounts\.google\.com/i.test(text)) {
    throw new Error('SHEET_FORBIDDEN');
  }

  const rows = normalizeRows(parseCsv(text));
  if (rows.length === 0) {
    throw new Error('SHEET_EMPTY');
  }
  return [{ name: '', rows }];
}

export async function loadStudentSheet(env: StudentEnv): Promise<StudentSheetPayload> {
  const csvUrl = (env.STUDENT_SHEET_CSV_URL || '').trim();
  if (csvUrl) {
    return {
      source: 'csv',
      fetchedAt: new Date().toISOString(),
      sheets: await loadFromCsv(csvUrl),
    };
  }
  return {
    source: 'service-account',
    fetchedAt: new Date().toISOString(),
    sheets: await loadFromServiceAccount(env),
  };
}
