import { jsonResponse } from '../_shared';
import { buildStudentCookie, isSecureRequest } from './_auth';

export const onRequestPost: PagesFunction = async ({ request }) => {
  return jsonResponse({ success: true, authenticated: false }, 200, {
    'cache-control': 'no-store',
    'set-cookie': buildStudentCookie('', 0, isSecureRequest(request)),
  });
};
