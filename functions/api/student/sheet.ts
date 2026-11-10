import { jsonResponse } from '../_shared';
import { StudentEnv, authenticateStudent } from './_auth';
import { isSheetConfigured, loadStudentSheet } from './_sheet';

export const onRequestGet: PagesFunction<StudentEnv> = async ({ request, env }) => {
  const session = await authenticateStudent(request, env);
  if (!session) {
    return jsonResponse({ success: false, error: 'Unauthorized' }, 401, {
      'cache-control': 'no-store',
    });
  }

  if (!isSheetConfigured(env)) {
    return jsonResponse(
      { success: false, code: 'SHEET_NOT_CONFIGURED', error: 'The spreadsheet source is not configured.' },
      503,
      { 'cache-control': 'no-store' }
    );
  }

  try {
    const payload = await loadStudentSheet(env);
    return jsonResponse({ success: true, ...payload }, 200, {
      'cache-control': 'no-store',
    });
  } catch (error) {
    const raw = error instanceof Error ? error.message : '';
    const known = ['SHEET_TOKEN_FAILED', 'SHEET_NOT_CONFIGURED', 'SHEET_FORBIDDEN', 'SHEET_EMPTY'];
    const code = known.includes(raw) ? raw : 'SHEET_UNAVAILABLE';
    return jsonResponse(
      { success: false, code, error: 'Could not load the spreadsheet.' },
      502,
      { 'cache-control': 'no-store' }
    );
  }
};
