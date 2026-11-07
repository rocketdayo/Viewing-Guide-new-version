import { jsonResponse } from '../_shared';
import { StudentEnv, authenticateStudent, studentSheetUrl } from './_auth';

export const onRequestGet: PagesFunction<StudentEnv> = async ({ request, env }) => {
  const session = await authenticateStudent(request, env);
  if (!session) {
    return jsonResponse({ success: true, authenticated: false }, 200, {
      'cache-control': 'no-store',
    });
  }

  return jsonResponse(
    {
      success: true,
      authenticated: true,
      email: session.email,
      sheetUrl: studentSheetUrl(env),
    },
    200,
    { 'cache-control': 'no-store' }
  );
};
