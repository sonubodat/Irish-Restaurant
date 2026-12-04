# Architecture

## Phase 1
    Browser
      |-- static pages, assets ----> Cloudflare Worker (static assets)
      |-- POST /api/reservations --> same Worker --> Resend --> restaurant and guest email

- Astro builds every page to static HTML. Content comes from `src/data/*.json`.
- Browser scripts only for the 3D scene, scroll motion, cart and form.
- `src/lib/reservation-schema.ts` is used by both the form and the Worker.
- One Worker serves assets and API: one deploy, one origin, no CORS.
- No database and no always-on server.

## Phase 2
The same Worker gains availability, booking and payment routes, with Supabase PostgreSQL and Stripe Checkout. A booking is confirmed only by a verified Stripe webhook, never by the browser redirect.

## Rules
- Heading and restaurant information must not wait for 3D.
- Navigation and forms work without WebGL.
