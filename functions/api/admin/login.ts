import { Env, adminSecret, createToken, jsonResponse, readJsonBody, safeEqual } from '../_shared';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const secret = adminSecret(env);
  if (!secret || !env.ADMIN_PASSWORD) {
    return jsonResponse(
      { success: false, error: 'ADMIN_PASSWORD is not configured on this environment' },
      503
    );
  }

  let password = '';
  try {
    const payload = (await readJsonBody(request, 8 * 1024)) as { password?: string };
    password = typeof payload?.password === 'string' ? payload.password : '';
  } catch {
    return jsonResponse({ success: false, error: 'Invalid request body' }, 400);
  }

  if (!password || !safeEqual(password, env.ADMIN_PASSWORD)) {
    return jsonResponse({ success: false, error: 'Invalid credentials' }, 401);
  }

  const token = await createToken(secret);
  return jsonResponse({ success: true, token }, 200, { 'cache-control': 'no-store' });
};
