import { onRequest } from './functions/api/[[route]].ts';
import type { CloudflareD1Database } from './shared/db-adapter.ts';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  DB?: CloudflareD1Database;
  ASSETS: AssetsFetcher;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      if (!env.DB) {
        return new Response(
          JSON.stringify({
            error: 'Chưa gắn kết Cloudflare D1 Database (binding: DB) cho Worker.',
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-Content-Type-Options': 'nosniff',
              'Cache-Control': 'no-store',
            },
          }
        );
      }

      const apiResponse = await onRequest({
        request,
        env: {
          DB: env.DB,
          ADMIN_PASSCODE: env.ADMIN_PASSCODE,
          SESSION_SECRET: env.SESSION_SECRET,
        },
      });

      const headers = new Headers(apiResponse.headers);
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
      return new Response(apiResponse.body, {
        status: apiResponse.status,
        statusText: apiResponse.statusText,
        headers,
      });
    }

    return env.ASSETS.fetch(request);
  },
};
