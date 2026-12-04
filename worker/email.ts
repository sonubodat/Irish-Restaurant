import { REQUEST_NOTICE, type Reservation } from '../src/lib/reservation-schema.ts';

// No server timestamps: a retry with the same Idempotency-Key must send identical content.
export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
  reply_to?: string;
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

// One source for both formats, so everything in the HTML is escaped in one place.
const render = (paragraphs: string[]) => ({
  text: paragraphs.join('\n\n'),
  html: paragraphs.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('\n'),
});

const when = (r: Reservation) => `${r.date} at ${r.time}, party of ${r.partySize}`;

export function restaurantEmail(r: Reservation, names: Map<string, string>, to: string): Email {
  const dishes = r.items.map((i) => `${i.qty} x ${names.get(i.id)}`).join('\n') || 'None';
  return {
    to,
    reply_to: r.email,
    subject: `Table request: ${when(r)}`,
    ...render([
      `Name: ${r.name}`,
      `Email: ${r.email}`,
      `Phone: ${r.phone}`,
      `Date: ${r.date}`,
      `Time: ${r.time}`,
      `Party size: ${r.partySize}`,
      `Notes:\n${r.notes || 'None'}`,
      `Dishes of interest:\n${dishes}`,
      `Request ID: ${r.requestId}`,
      REQUEST_NOTICE,
    ]),
  };
}

// Goes to an address anyone can type, so it carries no free text.
export function guestEmail(r: Reservation): Email {
  return {
    to: r.email,
    subject: `We received your request: ${when(r)}`,
    ...render([
      'We received your request. It is not a booking or a food order; no table is guaranteed until the restaurant confirms. No payment has been taken.',
      `Requested: ${when(r)}`,
      `Request ID: ${r.requestId}`,
      REQUEST_NOTICE,
    ]),
  };
}
