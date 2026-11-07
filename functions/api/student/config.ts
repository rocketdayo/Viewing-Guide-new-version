import { jsonResponse } from '../_shared';
import { StudentEnv, allowedDomains } from './_auth';

export const onRequestGet: PagesFunction<StudentEnv> = async ({ env }) => {
  const clientId = (env.GOOGLE_CLIENT_ID || '').trim();
  return jsonResponse(
    {
      success: true,
      enabled: Boolean(clientId),
      clientId: clientId || null,
      domains: allowedDomains(env),
    },
    200,
    { 'cache-control': 'no-store' }
  );
};
