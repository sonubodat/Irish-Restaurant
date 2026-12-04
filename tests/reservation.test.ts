import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.ts';
import { validate, todayInNewYork, REQUEST_NOTICE } from '../src/lib/reservation-schema.ts';

const ID = '3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b';
const valid = () => ({
  name: 'Test Guest', email: 'guest@example.org', phone: '+1 (404) 555-0100',
  date: '2099-03-14', time: '19:30', partySize: 4, notes: 'Window seat',
  items: [{ id: 'boxty', qty: 2 }], requestId: ID, website: '', turnstileToken: 'tok',
});
const opts = { menuIds: new Set(['boxty']), today: '2026-12-04' };

let calls: { url: string; init: RequestInit }[] = [];
let logs: string[] = [];
let turnstileOk = true;
let failFor: string[] = [];
const realFetch = globalThis.fetch;
const realLog = console.log;

beforeEach(() => {
  calls = []; logs = []; turnstileOk = true; failFor = [];
  console.log = (...a: unknown[]) => { logs.push(a.join(' ')); };
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url.includes('turnstile')) return Response.json({ success: turnstileOk });
    const key = new Headers(init.headers).get('Idempotency-Key')!;
    return new Response('{}', { status: failFor.some((f) => key.startsWith(f)) ? 500 : 200 });
  }) as typeof fetch;
});
afterEach(() => { globalThis.fetch = realFetch; console.log = realLog; });

const env = (over: Record<string, unknown> = {}) => ({
  ASSETS: { fetch: async () => new Response('asset') },
  RESERVATION_LIMITER: { limit: async () => ({ success: true }) },
  RESEND_API_KEY: 're_test', TURNSTILE_SECRET_KEY: 'secret',
  RESERVATION_TO: 'to@example.org', RESERVATION_FROM: 'from@example.org',
  ...over,
});
const post = (body: unknown, e = env()) =>
  worker.fetch(new Request('https://x.test/api/reservations', {
    method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
  }), e);
const sent = () => calls.filter((c) => c.url.includes('resend'));
const mail = (i: number) => JSON.parse(sent()[i]!.init.body as string);

test('valid request sends both emails with idempotency keys', async () => {
  const res = await post(valid());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, requestId: ID, ackSent: true });
  assert.deepEqual(sent().map((c) => new Headers(c.init.headers).get('Idempotency-Key')), [`restaurant/${ID}`, `guest/${ID}`]);
  assert.equal(mail(0).reply_to, 'guest@example.org');
  assert.match(mail(0).text, /Boxty/);
  for (const m of [mail(0), mail(1)]) { assert.ok(m.text.includes(ID)); assert.ok(m.text.includes(REQUEST_NOTICE)); }
  assert.ok(!logs.join().includes('guest@example.org') && !logs.join().includes('Test Guest'));
});

test('a retry sends identical content', async () => {
  await post(valid()); await post(valid());
  assert.equal(sent()[0]!.init.body, sent()[2]!.init.body);
});

const bad: [string, unknown][] = [
  ['name', 'A'], ['name', 'x'.repeat(81)], ['name', 'Ann\r\nBcc: a@b.co'], ['name', 7],
  ['email', 'nope'], ['email', 'a@b.co\nx'], ['email', `${'a'.repeat(250)}@b.co`], ['email', 'a@b.co,c@d.co'],
  ['phone', '123'], ['phone', 'call me now'], ['phone', '(((----)))'], ['phone', '+1 (23) 45-6'],
  ['date', '2026-12-03'], ['date', '2027-02-30'], ['date', 'tomorrow'],
  ['time', '24:00'], ['time', '7pm'],
  ['partySize', 0], ['partySize', 21], ['partySize', 2.5], ['partySize', '4'],
  ['notes', 'x'.repeat(1001)],
  ['items', 'boxty'], ['items', [{ id: 'caviar', qty: 1 }]], ['items', [{ id: 'boxty', qty: 21 }]],
  ['items', [{ id: 'boxty', qty: 0 }]], ['items', Array(31).fill({ id: 'boxty', qty: 1 })], ['items', [null]],
  ['requestId', 'abc'],
];
test('each invalid field is a 400 naming that field, and nothing is sent', async () => {
  for (const [field, value] of bad) {
    const res = await post({ ...valid(), [field]: value });
    assert.equal(res.status, 400, `${field}=${String(value).slice(0, 30)}`);
    const body = await res.json() as { errors: Record<string, string> };
    assert.deepEqual(Object.keys(body.errors), [field]);
  }
  assert.equal(calls.length, 0);
});

test('validate trims, strips control characters, merges duplicate items', () => {
  const r = validate({ ...valid(), name: '  Ann\u0007 Lee ', notes: 'a\nb\u0000', items: [{ id: 'boxty', qty: 2 }, { id: 'boxty', qty: 3 }] }, opts);
  assert.ok(r.ok);
  assert.equal(r.data.name, 'Ann Lee');
  assert.equal(r.data.notes, 'a\nb');
  assert.deepEqual(r.data.items, [{ id: 'boxty', qty: 5 }]);
  assert.equal(validate(null, opts).ok, false);
});

test('today is the New York calendar date', () => {
  assert.equal(todayInNewYork(new Date('2026-12-05T04:59:00Z')), '2026-12-04');
  assert.equal(todayInNewYork(new Date('2026-12-05T05:00:00Z')), '2026-12-05');
  assert.equal(validate({ ...valid(), date: '2026-12-04' }, opts).ok, true);
});

test('honeypot looks successful and calls nothing', async () => {
  const res = await post({ ...valid(), website: 'http://spam' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, requestId: ID, ackSent: true });
  assert.equal(calls.length, 0);
});

test('failed or unconfigured Turnstile is a 403', async () => {
  turnstileOk = false;
  assert.equal((await post(valid())).status, 403);
  turnstileOk = true;
  assert.equal((await post(valid(), env({ TURNSTILE_SECRET_KEY: undefined }))).status, 403);
  assert.equal((await post({ ...valid(), turnstileToken: '' })).status, 403);
  assert.equal(sent().length, 0);
});

test('rate limited is a 429', async () => {
  const res = await post(valid(), env({ RESERVATION_LIMITER: { limit: async () => ({ success: false }) } }));
  assert.equal(res.status, 429);
  assert.equal(calls.length, 0);
});

test('oversized body is 413, bad JSON 400, wrong method 405, other paths are assets', async () => {
  assert.equal((await post('x'.repeat(17 * 1024))).status, 413);
  assert.equal((await post('{')).status, 400);
  assert.equal((await worker.fetch(new Request('https://x.test/api/reservations'), env())).status, 405);
  assert.equal(await (await worker.fetch(new Request('https://x.test/menu/'), env())).text(), 'asset');
});

test('restaurant send failure is a 502 and no guest email', async () => {
  failFor = ['restaurant/'];
  assert.equal((await post(valid())).status, 502);
  assert.equal(sent().length, 1);
});

test('guest send failure still succeeds with ackSent false', async () => {
  failFor = ['guest/'];
  const res = await post(valid());
  assert.equal(res.status, 200);
  assert.equal((await res.json() as { ackSent: boolean }).ackSent, false);
});

test('user HTML is escaped and client item names are ignored', async () => {
  await post({ ...valid(), notes: '<script>alert(1)</script>', items: [{ id: 'boxty', qty: 1, name: 'Free lobster', price: 0 }] });
  assert.ok(!mail(0).html.includes('<script>'));
  assert.ok(mail(0).html.includes('&lt;script&gt;'));
  assert.ok(!JSON.stringify(mail(0)).includes('Free lobster'));
  assert.ok(!mail(0).subject.includes('Test Guest'));
});

test('no Resend key: 502 without the dev flag, and no guest details logged', async () => {
  assert.equal((await post(valid(), env({ RESEND_API_KEY: undefined }))).status, 502);
  assert.equal(sent().length, 0);
  assert.ok(!logs.join().includes('guest@example.org'));
});

test('no Resend key with DEV_LOG_EMAILS=true logs the emails', async () => {
  const res = await post(valid(), env({ RESEND_API_KEY: undefined, DEV_LOG_EMAILS: 'true' }));
  assert.equal(res.status, 200);
  assert.equal(sent().length, 0);
  assert.ok(logs.join().includes('guest@example.org'));
});
