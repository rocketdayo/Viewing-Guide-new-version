import {
  clientAddress,
  consumeRateLimit,
  isSameOriginRequest,
  jsonResponse,
  readJsonBody,
} from '../_shared';
import {
  StudentEnv,
  buildStudentCookie,
  createStudentSession,
  isSecureRequest,
  studentSecret,
  studentSheetUrl,
  verifyGoogleCredential,
} from './_auth';

const IP_LIMIT = 15;
const IP_WINDOW_SECONDS = 10 * 60;

export const onRequestPost: PagesFunction<StudentEnv & { DB?: D1Database }> = async ({ request, env }) => {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ success: false, error: 'Cross-origin request rejected' }, 403, {
      'cache-control': 'no-store',
    });
  }

  const allowed = await consumeRateLimit(
    env.DB,
    `student-login:${clientAddress(request)}`,
    IP_LIMIT,
    IP_WINDOW_SECONDS
  );
  if (!allowed) {
    return jsonResponse({ success: false, error: 'Too many attempts. Try again later.' }, 429, {
      'cache-control': 'no-store',
      'retry-after': String(IP_WINDOW_SECONDS),
    });
  }

  const clientId = (env.GOOGLE_CLIENT_ID || '').trim();
  const secret = studentSecret(env);
  if (!clientId || !secret) {
    return jsonResponse(
      {
        success: false,
        error: 'Student login is not configured',
      },
      503,
      { 'cache-control': 'no-store' }
    );
  }

  let credential = '';
  try {
    const payload = (await readJsonBody(request, 16 * 1024)) as { credential?: string };
    credential = typeof payload?.credential === 'string' ? payload.credential : '';
  } catch {
    return jsonResponse({ success: false, error: 'Invalid request body' }, 400, {
      'cache-control': 'no-store',
    });
  }

  if (!credential) {
    return jsonResponse({ success: false, error: 'Missing credential' }, 400, {
      'cache-control': 'no-store',
    });
  }

  let account: { email: string } | null = null;
  try {
    account = await verifyGoogleCredential(credential, clientId, env);
  } catch {
    return jsonResponse({ success: false, error: 'Could not verify Google account' }, 502, {
      'cache-control': 'no-store',
    });
  }

  if (!account) {
    return jsonResponse(
      { success: false, error: 'This account is not allowed. Sign in with your school Google account.' },
      403,
      { 'cache-control': 'no-store' }
    );
  }

  const token = await createStudentSession(secret, account.email);
  return jsonResponse(
    {
      success: true,
      authenticated: true,
      email: account.email,
      sheetUrl: studentSheetUrl(env),
    },
    200,
    {
      'cache-control': 'no-store',
      'set-cookie': buildStudentCookie(token, 60 * 60 * 12, isSecureRequest(request)),
    }
  );
};
