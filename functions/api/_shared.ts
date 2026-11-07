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

const encoder = new TextEncoder();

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

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createToken(secret: string, ttlSeconds = 60 * 60 * 12): Promise<string> {
  const expires = Date.now() + ttlSeconds * 1000;
  const signature = await hmac(secret, `sgfes-admin:${expires}`);
  return `${expires}.${signature}`;
}

export async function verifyToken(token: string, secret: string): Promise<boolean> {
  const [expiresRaw, signature] = token.split('.');
  if (!expiresRaw || !signature) return false;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;
  const expected = await hmac(secret, `sgfes-admin:${expires}`);
  return safeEqual(expected, signature);
}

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
