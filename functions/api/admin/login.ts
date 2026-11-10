import {
  Env,
  adminSecret,
  clientAddress,
  consumeRateLimit,
  createToken,
  isSameOriginRequest,
  jsonResponse,
  readJsonBody,
  safeEqual,
} from '../_shared';

const IP_LIMIT = 5;
const IP_WINDOW_SECONDS = 5 * 60;
const GLOBAL_LIMIT = 40;
const GLOBAL_WINDOW_SECONDS = 10 * 60;

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ success: false, error: 'Cross-origin request rejected' }, 403, {
      'cache-control': 'no-store',
    });
  }

  const secret = adminSecret(env);
  if (!secret || !env.ADMIN_PASSWORD) {
    return jsonResponse({ success: false, error: 'Admin login is not configured' }, 503, {
      'cache-control': 'no-store',
    });
  }

  const address = clientAddress(request);
  const perIp = await consumeRateLimit(env.DB, `admin-login:${address}`, IP_LIMIT, IP_WINDOW_SECONDS);
  const global = await consumeRateLimit(env.DB, 'admin-login:global', GLOBAL_LIMIT, GLOBAL_WINDOW_SECONDS);
  if (!perIp || !global) {
    return jsonResponse({ success: false, error: 'Too many attempts. Try again later.' }, 429, {
      'cache-control': 'no-store',
      'retry-after': String(IP_WINDOW_SECONDS),
    });
  }

  let password = '';
  try {
    const payload = (await readJsonBody(request, 8 * 1024)) as { password?: string };
    password = typeof payload?.password === 'string' ? payload.password : '';
  } catch {
    return jsonResponse({ success: false, error: 'Invalid request body' }, 400, {
      'cache-control': 'no-store',
    });
  }

  if (!password || password.length > 200 || !safeEqual(password, env.ADMIN_PASSWORD)) {
    return jsonResponse({ success: false, error: 'Invalid credentials' }, 401, {
      'cache-control': 'no-store',
    });
  }

  const token = await createToken(secret, 60 * 60 * 4);
  return jsonResponse({ success: true, token }, 200, { 'cache-control': 'no-store' });
};
