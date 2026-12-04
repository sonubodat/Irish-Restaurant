// Shared by the browser, the Worker and the tests. Rules: docs/API.md.
export const REQUEST_NOTICE =
  'This is a request, not a booking. No payment is taken, no table is guaranteed, no food order is confirmed. The restaurant must confirm.';

export const MAX_QTY = 20;

export interface Reservation {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  partySize: number;
  notes: string;
  items: { id: string; qty: number }[];
  requestId: string;
}

export type Result = { ok: true; data: Reservation } | { ok: false; errors: Record<string, string> };

export const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function todayInNewYork(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);
}

// Strips control and bidi-override characters; keeps tab and newline for notes.
const clean = (v: unknown) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim() : '';
const multiline = (v: unknown) => typeof v === 'string' && /[\r\n]/.test(v);
const isInt = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= max;

function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

export function validate(input: unknown, { menuIds, today }: { menuIds: Set<string>; today: string }): Result {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = clean(raw.name);
  if (multiline(raw.name) || name.length < 2 || name.length > 80) errors.name = 'Enter your name (2 to 80 characters).';

  const email = clean(raw.email);
  if (multiline(raw.email) || email.length > 254 || !/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/.test(email))
    errors.email = 'Enter a valid email address.';

  const phone = clean(raw.phone);
  if (multiline(raw.phone) || !/^[0-9 +()\-.]{7,20}$/.test(phone) || phone.replace(/\D/g, '').length < 7) errors.phone = 'Enter a phone number (at least 7 digits, 20 characters at most).';

  const date = clean(raw.date);
  if (!isRealDate(date)) errors.date = 'Choose a date.';
  else if (date < today) errors.date = 'Choose today or a later date.';

  const time = clean(raw.time);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.time = 'Choose a time.';

  if (!isInt(raw.partySize, 20)) errors.partySize = 'Enter a party size from 1 to 20.';

  const rawNotes = raw.notes ?? '';
  const notes = clean(typeof rawNotes === 'string' ? rawNotes.replace(/\r\n?/g, '\n') : '');
  if (typeof rawNotes !== 'string' || notes.length > 1000) errors.notes = 'Keep notes to 1000 characters or fewer.';

  const rawItems = raw.items ?? [];
  const qty = new Map<string, number>();
  const badItems = 'Check the dishes in your request and try again.';
  if (!Array.isArray(rawItems) || rawItems.length > 30) errors.items = badItems;
  else {
    for (const item of rawItems) {
      const { id, qty: n } = (item ?? {}) as { id?: unknown; qty?: unknown };
      if (typeof id !== 'string' || !menuIds.has(id) || !isInt(n, MAX_QTY)) errors.items = badItems;
      else qty.set(id, (qty.get(id) ?? 0) + n);
    }
    if ([...qty.values()].some((n) => n > MAX_QTY)) errors.items = `Each dish is limited to ${MAX_QTY}.`;
  }

  const requestId = clean(raw.requestId);
  if (!UUID_V4.test(requestId)) errors.requestId = 'Something went wrong. Reload the page and try again.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      name, email, phone, date, time, notes, requestId,
      partySize: raw.partySize as number,
      items: [...qty].map(([id, n]) => ({ id, qty: n })),
    },
  };
}
