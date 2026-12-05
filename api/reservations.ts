// Vercel entry for the reservation API. The logic lives in worker/index.ts.
import worker from '../worker/index.ts';

export const config = { runtime: 'edge' };

declare const process: { env: Record<string, string | undefined> };

export default function handler(req: Request): Promise<Response> {
  const headers = new Headers(req.headers);
  // The Worker reads Cloudflare's client IP header; replace it with Vercel's.
  headers.delete('CF-Connecting-IP');
  const ip = headers.get('x-real-ip');
  if (ip) headers.set('CF-Connecting-IP', ip);

  return worker.fetch(new Request(req, { headers }), {
    ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    RESERVATION_TO: process.env.RESERVATION_TO ?? '',
    RESERVATION_FROM: process.env.RESERVATION_FROM ?? '',
  });
}
