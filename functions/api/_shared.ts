export interface Env {
  DB: D1Database;
  ADMIN_PASSWORD?: string;
  ADMIN_TOKEN_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  STUDENT_ALLOWED_DOMAINS?: string;
  STUDENT_SESSION_SECRET?: string;
  STUDENT_SHEET_URL?: string;
}

export const JSON_HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
};


export function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

export function adminSecret(env: Env): string | null {
  return env.ADMIN_TOKEN_SECRET || env.ADMIN_PASSWORD || null;
}

import { verifyToken } from './_token';

export { createToken, safeEqual, verifyToken } from './_token';

export async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  const secret = adminSecret(env);
  if (!secret) {
    return jsonResponse(
      { success: false, error: 'ADMIN_PASSWORD is not configured on this environment' },
      503
    );
  }
  const header = request.headers.get('authorization') || '';
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!token || !(await verifyToken(token, secret))) {
    return jsonResponse({ success: false, error: 'Unauthorized' }, 401);
  }
  return null;
}

export async function readDocument(
  db: D1Database,
  key: string
): Promise<{ body: string; updatedAt: string } | null> {
  const row = await db
    .prepare('SELECT body, updated_at FROM documents WHERE key = ?')
    .bind(key)
    .first<{ body: string; updated_at: string }>();
  if (!row) return null;
  return { body: row.body, updatedAt: row.updated_at };
}

export async function writeDocument(
  db: D1Database,
  key: string,
  body: string
): Promise<string> {
  const now = new Date().toISOString();
  await db
    .prepare(
      'INSERT INTO documents (key, body, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at'
    )
    .bind(key, body, now)
    .run();
  return now;
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function clientAddress(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const candidate = request.headers.get('cf-connecting-ip') || forwarded.split(',')[0] || 'unknown';
  return candidate.trim().slice(0, 64) || 'unknown';
}

let rateTableReady = false;

async function ensureRateTable(db: D1Database): Promise<void> {
  if (rateTableReady) return;
  try {
    await db
      .prepare(
        'CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)'
      )
      .run();
  } catch {
    return;
  }
  rateTableReady = true;
}

export async function consumeRateLimit(
  db: D1Database | undefined,
  bucket: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  if (!db) return true;

  await ensureRateTable(db);
  const now = Date.now();
  const expiresAt = now + windowSeconds * 1000;
  try {
    const row = await db
      .prepare(
        'INSERT INTO rate_limits (key, count, expires_at) VALUES (?, 1, ?) ' +
          'ON CONFLICT(key) DO UPDATE SET ' +
          'count = CASE WHEN rate_limits.expires_at <= ? THEN 1 ELSE rate_limits.count + 1 END, ' +
          'expires_at = CASE WHEN rate_limits.expires_at <= ? THEN ? ELSE rate_limits.expires_at END ' +
          'RETURNING count'
      )
      .bind(bucket, expiresAt, now, now, expiresAt)
      .first<{ count: number }>();

    if (Math.random() < 0.05) {
      await db.prepare('DELETE FROM rate_limits WHERE expires_at < ?').bind(now - 3_600_000).run();
    }

    return (row?.count ?? 0) <= limit;
  } catch {
    return true;
  }
}

export async function readJsonBody(request: Request, limit = 4 * 1024 * 1024): Promise<unknown> {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > limit) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const text = await request.text();
  if (text.length > limit) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  return JSON.parse(text);
}
