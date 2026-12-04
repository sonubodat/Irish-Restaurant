# API

Not built yet. This is the contract to build against.

## POST /api/reservations
JSON body:

| Field | Type | Rules |
|---|---|---|
| name | string | required, 2-80 |
| email | string | required, valid email |
| phone | string | required, 7-20 characters with at least 7 digits |
| date | YYYY-MM-DD | required, today or later (America/New_York) |
| time | HH:MM | required |
| partySize | integer | required, 1-20 (larger groups use Private Events; confirm limit) |
| notes | string | optional, max 1000 |
| items | array of {id, qty} | optional, max 30; qty 1-20; id must exist in the menu data |
| requestId | UUID | required; same value on retry |
| website | string | honeypot, must be empty |
| turnstileToken | string | required |

Item names are looked up on the server; names or prices sent by the browser are ignored.

| Status | Body | Meaning |
|---|---|---|
| 200 | {"ok":true,"requestId":"...","ackSent":true} | Restaurant email accepted; ackSent false if the guest email failed |
| 400 | {"ok":false,"errors":{field:message}} | Validation failed |
| 403 | {"ok":false} | Turnstile failed |
| 429 | {"ok":false} | Too many requests |
| 502 | {"ok":false} | Restaurant email failed; ask the guest to call |

A filled honeypot returns 200 and sends nothing. If only the guest acknowledgement fails, return 200 with ackSent false and log it.

## Duplicates and limits
- Resend `Idempotency-Key`: `restaurant/<requestId>` and `guest/<requestId>`. Retries must send identical content, so no server timestamp in the email body. Time-limited; confirm behaviour in Resend docs.
- A retry needs a fresh Turnstile token.
- IP rate limit (Workers rate limiting binding).
- Logs: request ID, step, status. No guest details.

## Emails
- Restaurant: all fields and items; reply-to is the guest.
- Guest: "We received your request. It is not a booking or a food order; no table is guaranteed until the restaurant confirms. No payment has been taken."
- All user text is escaped.

## Phase 2 draft (not final)
- GET /api/availability?date=&partySize=
- POST /api/bookings (creates a short hold)
- POST /api/bookings/:id/checkout
- POST /api/webhooks/stripe (signature verified, safe to repeat)
- POST /api/bookings/:id/cancel (signed link)
- /api/admin/* (authenticated)
