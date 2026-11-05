import {
  Env,
  JSON_HEADERS,
  jsonResponse,
  readDocument,
  requireAdmin,
  readJsonBody,
  writeDocument,
} from './_shared';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  if (!env.DB) {
    return jsonResponse({ success: false, error: 'DB binding is not configured' }, 503);
  }

  try {
    const doc = await readDocument(env.DB, 'content');
    if (!doc) {
      return jsonResponse({ success: false, error: 'content is not initialized' }, 404);
    }

    return new Response(
      JSON.stringify({ success: true, updatedAt: doc.updatedAt, data: JSON.parse(doc.body) }),
      {
        status: 200,
        headers: {
          ...JSON_HEADERS,
          'cache-control': 'public, max-age=15, stale-while-revalidate=45',
        },
      }
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to read content' },
      500
    );
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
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

    const existing = await readDocument(env.DB, 'content');
    let merged: Record<string, unknown> = data as Record<string, unknown>;
    if (existing) {
      try {
        const previous = JSON.parse(existing.body);
        if (previous && typeof previous === 'object' && !Array.isArray(previous)) {
          merged = {
            ...(previous as Record<string, unknown>),
            ...(data as Record<string, unknown>),
          };
        }
      } catch {
        merged = data as Record<string, unknown>;
      }
    }

    const updatedAt = await writeDocument(env.DB, 'content', JSON.stringify(merged));

    return jsonResponse({ success: true, updatedAt }, 200, { 'cache-control': 'no-store' });
  } catch (error) {
    if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') {
      return jsonResponse({ success: false, error: 'payload too large' }, 413);
    }
    return jsonResponse(
      { success: false, error: error instanceof Error ? error.message : 'Failed to save content' },
      400
    );
  }
};
