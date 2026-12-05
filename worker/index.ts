import menu from '../src/data/menu.json' with { type: 'json' };
import { UUID_V4, todayInNewYork, validate } from '../src/lib/reservation-schema.ts';
import { guestEmail, restaurantEmail, type Email } from './email.ts';

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  RESERVATION_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESERVATION_TO: string;
  RESERVATION_FROM: string;
  DEV_LOG_EMAILS?: string;
}

const MAX_BODY = 16 * 1024;
const names = new Map(menu.map((m) => [m.id, m.name]));
const menuIds = new Set(names.keys());

const reply = (status: number, body: object = { ok: false }) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

// Never pass guest details here.
const log = (requestId: string, step: string, status: number | string) =>
  console.log(JSON.stringify({ requestId, step, status }));

/** Reads at most MAX_BODY bytes; null if the body is larger. */
async function readBody(req: Request): Promise<string | null> {
  if (!req.body) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for await (const chunk of req.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_BODY) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

async function passesTurnstile(secret: string | undefined, token: unknown, ip: string | null): Promise<boolean> {
  if (!secret || typeof token !== 'string' || !token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: form, signal: AbortSignal.timeout(10_000),
    });
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

async function send(env: Env, kind: 'restaurant' | 'guest', requestId: string, email: Email): Promise<boolean> {
  if (!env.RESEND_API_KEY) {
    // Log-only mode needs the explicit dev flag; otherwise a missing key is a failure.
    if (env.DEV_LOG_EMAILS !== 'true') {
      log(requestId, `${kind}_email`, 'not_configured');
      return false;
    }
    console.log(`[DEV_LOG_EMAILS] ${kind}\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}`);
    return true;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `${kind}/${requestId}`,
      },
      body: JSON.stringify({ from: env.RESERVATION_FROM, ...email }),
      signal: AbortSignal.timeout(10_000),
    });
    log(requestId, `${kind}_email`, res.status);
    return res.ok;
  } catch {
    log(requestId, `${kind}_email`, 'network_error');
    return false;
  }
}

async function reserve(req: Request, env: Env): Promise<Response> {
  const ip = req.headers.get('CF-Connecting-IP');
  if (env.RESERVATION_LIMITER && !(await env.RESERVATION_LIMITER.limit({ key: ip ?? 'unknown' })).success) return reply(429);

  const text = await readBody(req);
  if (text === null) return reply(413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, { ok: false, errors: {} });
  }

  if (body?.website) {
    const fake = typeof body.requestId === 'string' && UUID_V4.test(body.requestId) ? body.requestId : crypto.randomUUID();
    return reply(200, { ok: true, requestId: fake, ackSent: true });
  }

  const result = validate(body, { menuIds, today: todayInNewYork() });
  if (result.ok === false) return reply(400, { ok: false, errors: result.errors });
  const data = result.data;
  const { requestId } = data;

  if (!(await passesTurnstile(env.TURNSTILE_SECRET_KEY, body.turnstileToken, ip))) {
    log(requestId, 'turnstile', 403);
    return reply(403);
  }

  if (!(await send(env, 'restaurant', requestId, restaurantEmail(data, names, env.RESERVATION_TO)))) return reply(502);
  const ackSent = await send(env, 'guest', requestId, guestEmail(data));
  log(requestId, 'done', 200);
  return reply(200, { ok: true, requestId, ackSent });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (new URL(req.url).pathname !== '/api/reservations') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    return reserve(req, env);
  },
};
