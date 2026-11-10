import { jsonResponse, readDocument, readJsonBody, requireAdmin, writeDocument } from '../_shared';
import { StudentEnv, authenticateStudent } from './_auth';

interface ScheduleEnv extends StudentEnv {
  DB: D1Database;
}

const DOCUMENT_KEY = 'student_schedule';

export const onRequestGet: PagesFunction<ScheduleEnv> = async ({ request, env }) => {
  const session = await authenticateStudent(request, env);
  if (!session) {
    return jsonResponse({ success: false, error: 'Unauthorized' }, 401, { 'cache-control': 'no-store' });
  }
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'DB binding is not configured' }, 503);
  }

  try {
    const doc = await readDocument(env.DB, DOCUMENT_KEY);
    if (!doc) {
      return jsonResponse({ success: false, error: 'schedule is not initialized' }, 404, {
        'cache-control': 'no-store',
      });
    }
    return jsonResponse({ success: true, updatedAt: doc.updatedAt, data: JSON.parse(doc.body) }, 200, {
      'cache-control': 'no-store',
    });
  } catch (error) {
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to read schedule' },
      500
    );
  }
};

export const onRequestPut: PagesFunction<ScheduleEnv> = async ({ request, env }) => {
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'DB binding is not configured' }, 503);
  }

  const unauthorized = await requireAdmin(request, env);
  if (unauthorized) return unauthorized;

  try {
    const payload = await readJsonBody(request);
    const data = (payload as { data?: unknown })?.data ?? payload;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return jsonResponse({ success: false, error: 'data must be an object' }, 400);
    }

    const document = {
      ...(data as Record<string, unknown>),
      savedAt: new Date().toISOString(),
    };
    const updatedAt = await writeDocument(env.DB, DOCUMENT_KEY, JSON.stringify(document));

    return jsonResponse({ success: true, updatedAt }, 200, { 'cache-control': 'no-store' });
  } catch (error) {
    if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') {
      return jsonResponse({ success: false, error: 'payload too large' }, 413);
    }
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to save schedule' },
      400
    );
  }
};
