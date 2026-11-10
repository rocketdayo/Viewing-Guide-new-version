export interface StudentEnv {
  GOOGLE_CLIENT_ID?: string;
  STUDENT_ALLOWED_DOMAINS?: string;
  STUDENT_SESSION_SECRET?: string;
  STUDENT_SHEET_URL?: string;
  STUDENT_SHEET_ID?: string;
  STUDENT_SHEET_CSV_URL?: string;
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?: string;
  ADMIN_TOKEN_SECRET?: string;
  ADMIN_PASSWORD?: string;
}

export const STUDENT_COOKIE = 'sgfes_student';
export const DEFAULT_ALLOWED_DOMAINS = ['stu.seikyo.ed.jp'];
export const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1f-zz17oYryqgRMMwCztH0W0oiK9eoD6WLEdb3zK1ysY/edit?gid=0#gid=0';

const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const encoder = new TextEncoder();

let keyCache: { keys: GoogleJwk[]; expiresAt: number } | null = null;

interface GoogleJwk {
  kid: string;
  n: string;
  e: string;
  alg?: string;
  kty?: string;
}

interface GoogleClaims {
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  email?: string;
  email_verified?: boolean;
  hd?: string;
  sub?: string;
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function base64UrlEncode(value: string): string {
  return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function parseJwtPart<T>(part: string): T | null {
  try {
    const decoded = new TextDecoder().decode(base64UrlToBytes(part));
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

async function loadGoogleKeys(force: boolean): Promise<GoogleJwk[]> {
  if (!force && keyCache && keyCache.expiresAt > Date.now()) {
    return keyCache.keys;
  }
  const response = await fetch(GOOGLE_CERTS_URL, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error('GOOGLE_CERTS_UNAVAILABLE');
  }
  const data = (await response.json()) as { keys?: GoogleJwk[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  keyCache = { keys, expiresAt: Date.now() + 50 * 60 * 1000 };
  return keys;
}

async function verifySignature(message: string, signature: Uint8Array, jwk: GoogleJwk): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      signature,
      encoder.encode(message)
    );
  } catch {
    return false;
  }
}

export function allowedDomains(env: StudentEnv): string[] {
  const configured = (env.STUDENT_ALLOWED_DOMAINS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_ALLOWED_DOMAINS;
}

export function isAllowedStudentEmail(email: string, domains: string[]): boolean {
  const normalized = email.trim().toLowerCase();
  return domains.some((domain) => normalized.endsWith(`@${domain}`));
}

export async function verifyGoogleCredential(
  credential: string,
  clientId: string,
  env: StudentEnv
): Promise<{ email: string; name?: string } | null> {
  const parts = credential.split('.');
  if (parts.length !== 3) return null;

  const header = parseJwtPart<{ alg?: string; kid?: string }>(parts[0]);
  const claims = parseJwtPart<GoogleClaims>(parts[1]);
  if (!header || !claims || header.alg !== 'RS256' || !header.kid) return null;

  if (claims.aud !== clientId) return null;
  if (claims.iss !== 'accounts.google.com' && claims.iss !== 'https://accounts.google.com') return null;
  const now = Date.now();
  if (!claims.exp || claims.exp * 1000 < now - 60_000) return null;
  if (claims.exp * 1000 > now + 24 * 60 * 60 * 1000) return null;
  if (typeof claims.iat === 'number' && claims.iat * 1000 > now + 5 * 60 * 1000) return null;
  if (claims.email_verified !== true) return null;
  if (!claims.email || claims.email.length > 320) return null;
  if (!isAllowedStudentEmail(claims.email, allowedDomains(env))) return null;

  const signature = base64UrlToBytes(parts[2]);
  const message = `${parts[0]}.${parts[1]}`;

  let keys = await loadGoogleKeys(false);
  let jwk = keys.find((item) => item.kid === header.kid);
  if (!jwk) {
    keys = await loadGoogleKeys(true);
    jwk = keys.find((item) => item.kid === header.kid);
  }
  if (!jwk) return null;
  if (!(await verifySignature(message, signature, jwk))) return null;

  return { email: claims.email.toLowerCase() };
}

export function studentSecret(env: StudentEnv): string | null {
  return env.STUDENT_SESSION_SECRET || env.ADMIN_TOKEN_SECRET || env.ADMIN_PASSWORD || null;
}

export function studentSheetUrl(env: StudentEnv): string {
  return env.STUDENT_SHEET_URL || DEFAULT_SHEET_URL;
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

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createStudentSession(
  secret: string,
  email: string,
  ttlSeconds = 60 * 60 * 12
): Promise<string> {
  const expires = Date.now() + ttlSeconds * 1000;
  const normalized = email.toLowerCase();
  const signature = await hmac(secret, `student:${expires}:${normalized}`);
  return `${expires}.${base64UrlEncode(normalized)}.${signature}`;
}

export async function readStudentSession(secret: string, token: string): Promise<{ email: string } | null> {
  const [expiresRaw, emailRaw, signature] = token.split('.');
  if (!expiresRaw || !emailRaw || !signature) return null;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Date.now()) return null;

  let email = '';
  try {
    email = new TextDecoder().decode(base64UrlToBytes(emailRaw));
  } catch {
    return null;
  }
  if (!email) return null;

  const expected = await hmac(secret, `student:${expires}:${email}`);
  if (!safeEqual(expected, signature)) return null;
  return { email };
}

export function readCookieValue(header: string, name: string): string | null {
  const parts = (header || '').split(';');
  for (const part of parts) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function readCookie(request: Request, name: string): string | null {
  return readCookieValue(request.headers.get('cookie') || '', name);
}

export function buildStudentCookie(value: string, maxAgeSeconds: number, secure: boolean): string {
  const attributes = [
    `${STUDENT_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) attributes.push('Secure');
  return attributes.join('; ');
}

export function isSecureRequest(request: Request): boolean {
  const url = new URL(request.url);
  return url.protocol === 'https:';
}

export async function authenticateStudent(
  request: Request,
  env: StudentEnv
): Promise<{ email: string } | null> {
  const secret = studentSecret(env);
  if (!secret) return null;
  const token = readCookie(request, STUDENT_COOKIE);
  if (!token) return null;
  return readStudentSession(secret, token);
}
