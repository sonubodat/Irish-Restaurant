<!-- Approved 2026-12-04. Revised 2026-12-04 after review: approved with revisions. -->
# Chauve Irish Restaurant: Phase 1 website plan

## Context
`1.md` is the client quotation (Triviq Solution for Charlotte Cole). A working one-page preview already exists: Astro 7.4, three 0.187, GSAP 3.15, Lenis, with a procedural bottle. The goal is to turn it into the full Phase 1 site on the chosen stack, with a clean file structure and a `docs/` folder that holds the plan, tasks, API, database and so on. Keep and extend the prototype; do not rewrite it.

**Stack:** Astro (static), TypeScript, pnpm, Tailwind CSS, Three.js, GSAP + ScrollTrigger (Lenis stays), Cloudflare, Resend.
**One change from your pasted notes:** deploy one Cloudflare Worker that serves the static assets and `/api/*`, instead of Pages plus a separate Worker. One deploy, one origin, no CORS.

## Status
Docs written and files moved into the new folders. No features built yet. Building starts only on request.

## Target file structure (folders created; new files come during the build)
```
Irish Restaurant/
  docs/
    README.md  PRD.md  PLAN.md  TASKS.md  ARCHITECTURE.md  TECH_STACK.md
    FOLDER_STRUCTURE.md  API.md  DATABASE.md  UI_UX.md  ASSETS.md  SEO_ANALYTICS.md
    SECURITY_PRIVACY.md  TESTING.md  DEPLOYMENT.md  ENVIRONMENT.md  OWNER_TODO.md
  src/
    pages/       index about menu drinks specials gallery reviews private-events jobs contact reserve privacy 404
    layouts/     Base.astro
    components/  layout/ (Header, Footer)  home/ (Hero, MenuCards, Visit)  ui/  forms/ (ReservationForm, Cart)
    scripts/     three/ (hero, bottle, atmosphere)  scroll.ts  cart.ts  reserve.ts
    data/        site menu drinks specials hours reviews gallery events jobs (.json)
    lib/         reservation-schema.ts   (shared by browser and Worker)
    styles/      global.css
  worker/        index.ts  email.ts
  tests/         reservation.test.ts
  public/        images/ models/ fonts/
  astro.config.mjs  wrangler.jsonc  tsconfig.json  .dev.vars.example
```
- Move existing files into these folders; keep their behaviour.
- Remove `package-lock.json` (pnpm only).
- Quotations, internal spreadsheet, client emails and `_private/` stay where they are. They are never copied into `docs/`, `src/` or `public/`.
- Run `git init` for a safety net, with `.gitignore` covering private files and `.dev.vars`. No commit or push unless you ask. `1.md` is a quotation, so add it to `.gitignore` too.

## Step 2: docs
Short and specific to this project, no filler.
- **PRD**: pages, features, the acceptance checklist copied from the quotation, out of scope.
- **PLAN / TASKS**: milestones below with checkboxes, plus the quotation dates (Phase 1 done Dec 2026, checklist first week of Jan 2027, live end of Jan 2027).
- **API**: `POST /api/reservations` (fields, validation, errors, Turnstile, emails). Phase 2 endpoints marked as draft.
- **DATABASE**: Phase 1 has no database. Phase 2 draft Supabase schema (tables, slots, reservations, payments, admins), with duplicate-booking constraint.
- **OWNER_TODO**: open questions and client items (below).

## Step 3: build milestones
1. **Foundation**: TypeScript, Tailwind v4 with the quotation palette and fonts as theme tokens (from `src/styles/global.css`), self-hosted fonts, Header with keyboard-usable mobile nav, Footer. The 21+ notice appears only if the client confirms it (section H).
2. **Pages**: all ten quoted pages plus Reserve, Privacy and 404, driven by `src/data/*.json`. Placeholders are clearly labelled. No invented reviews, prices, address or phone.
3. **Reservation Request Cart (not an online ordering system)**: a reservation enquiry with optional menu selections and quantities (localStorage). Fields: name, email, phone, date, time, party size, notes, items.
4. **Worker** (see A and B): validate with the shared schema, honeypot and Turnstile, send restaurant notification and guest acknowledgement via Resend, escape user input. Without a key in local dev, log the email and send nothing. If the send fails, return an error; never show false success.
5. **3D and motion** (see D): reuse `hero.js`, `bottle.js`, `atmosphere.js`, `scroll.js`. Load three.js after the heading paints, show a fallback image when there is no WebGL or data saver is on, use a lower pixel ratio and fewer bubbles on mobile, pause when offscreen or hidden, respect reduced motion.
6. **SEO, privacy and analytics** (see C and E): per-page title and description, sitemap, robots, Restaurant JSON-LD (confirmed fields only), GA4 and Clarity only when an ID is set and consent is given.
7. **Deploy readiness**: `wrangler.jsonc`, DEPLOYMENT.md. Preview stays `noindex` until launch.

## Required safeguards (must be met in Phase 1)

### A. Reservation request protection
The form, the cart and the guest email all say:
> This is a request, not a booking. No payment is taken, no table is guaranteed, no food order is confirmed. The restaurant must confirm.

- The browser creates a request ID (UUID) per submission and reuses it on retry; editing the form creates a new one. It is shown to the guest and included in both emails.
- Duplicate protection without a database: disable the button while sending, and pass the ID to Resend as the `Idempotency-Key` (kept for a limited time, about 24 hours; confirm in Resend docs while building).
- IP rate limit with the Workers rate limiting binding (approximate, so a brake rather than a guarantee).
- Validate and sanitise every field on the server.
- Success means the restaurant email was accepted by Resend. If it fails, show an error and keep the form filled.
- If only the guest acknowledgement fails, report success, say the confirmation email could not be sent, and log it. Do not resend the restaurant email.

### B. Email reliability
Verify the sending domain; set SPF, DKIM and DMARC; keep the Resend key in Worker secrets; structured logs with request ID, step and status only, never guest details.

### C. Privacy and consent
- Cookie banner with accept and reject given equal weight.
- GA4 and Clarity do not load before consent.
- A footer link reopens the choice so consent can be withdrawn.
- Reservation and contact fields are masked in session recordings; no form values sent to analytics.
- Privacy policy with data retention; the restaurant approves it and any disclosures.

### D. 3D performance
- Heading, navigation and essential content are usable before the scene loads; the animation never blocks the page.
- Lazy-load Three.js and each model only when needed.
- Supplied models are GLB/glTF, with Draco and KTX2 where they help. The current bottle is drawn in code.
- Dispose of unused geometries, materials and textures.
- Reserve layout space so nothing shifts.
- Static fallback for unsupported devices. Test on a lower-end Android phone.
- No React or other rendering framework.

### E. SEO
- Unique title and meta description per page; canonical URLs; Open Graph tags.
- Sitemap and robots.txt.
- Restaurant JSON-LD (local business details) and menu structured data, from confirmed information only.
- Alt text, one H1 per page with ordered headings, internal links.
- Search Console verification; name, address, phone and map location match everywhere.
- Never invent reviews, ratings, address or business details.

### F. Scope boundaries
Phase 1 has no admin dashboard, database, online ordering or checkout, payment, live availability, inventory or customer accounts. Our team maintains content in JSON files.
- Phase 2 (quoted): live availability and online payment.
- A reservation admin dashboard is proposed for Phase 2 but is **not** in the quotation; agree it in writing first.
- A client-facing CMS for menu, images and promotions is a separate, later quote.

### G. Production verification
- [ ] Reservation submission
- [ ] Email success, full failure and partial failure
- [ ] Duplicate submissions
- [ ] Spam protection and rate limit
- [ ] WebGL unavailable
- [ ] Reduced motion
- [ ] Mobile performance, including a lower-end Android phone
- [ ] No secrets in the built frontend
- [ ] Production domain and HTTPS
- [ ] Consent accept, reject and withdraw

### H. Before substantial paid work
1. Verify the restaurant and client identity.
2. Confirm who may sign.
3. Client pays Triviq Solution directly; no overpayments.
4. Never forward money to consultants, suppliers or third parties.
5. Agree domain ownership in writing. The review advises registering it in the client's name; quotation term 8 passes ownership on final payment. Resolve this first.
6. Ask the client whether they want a 21+ notice and where. The current preview footer has one; do not treat it as approved.

## Verification
- `pnpm astro check`, `pnpm build`, `pnpm test` (schema and Worker handler: valid, invalid, spam, send failure).
- `wrangler dev`: submit a reservation with a cart and check the logged emails.
- Browser at 375px and desktop: every page, nav, no horizontal overflow, reduced motion, WebGL off, console clean.
- Not verifiable here, so left unchecked in TASKS: real iPhone and Android, and a real email reaching the restaurant.

## Assumptions and open items (also go into OWNER_TODO)
- **Client verification.** The enquiry thread has common overpayment-scam signs (new business, "consultant", very flexible budget). Your quotation and draft reply already guard against this. Do not pay or forward money to anyone, and confirm the business registration before spending money on it.
- The cart definition is our assumption; get the client's written confirmation.
- The 21 Nov-era feature email offered an **admin panel**, but the quotation does not include one. Content stays in JSON, updated by us. Get written confirmation before signing.
- `chauveirishrestaurant.com` may belong to someone else.
- The bottle shape was traced from a reference photo of what looks like a branded beer bottle. Confirm the final shape and photo licences before launch.
- Still needed from the client: logo, photos, menu, drinks, prices, hours, address, phone, email, reviews with permission.
