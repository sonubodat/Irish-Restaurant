# Tasks

Dates from the quotation: Phase 1 done December 2026; corrections and checklist first week of January 2027; handover late January; live end of January 2027.

## Done
- [x] One-page preview (hero, menu cards, hours)
- [x] docs/ folder
- [x] New folder structure

## 1. Foundation
- [x] TypeScript config; convert scripts to .ts
- [x] Tailwind v4 with palette and font tokens
- [x] Self-host fonts
- [x] Header with keyboard-usable mobile nav; Footer (21+ notice only if client confirms)

## 2. Pages
- [ ] Data files: site, menu, drinks, specials, hours, reviews, gallery, events, jobs
- [ ] Home, About, Menu, Drinks, Specials
- [ ] Gallery, Reviews, Private Events, Jobs, Contact (map)
- [ ] Reserve, Privacy, 404

## 3. Reservation and cart
- [ ] Shared validation schema
- [ ] Reservation Request Cart (localStorage) with not-a-booking wording
- [ ] Request form with success and error states

## 4. Worker
- [ ] POST /api/reservations
- [ ] Honeypot, Turnstile, IP rate limit
- [ ] Request ID and idempotency keys
- [ ] Partial email failure handling; logs without guest details
- [ ] Resend emails; log-only without a key

## 5. 3D and motion
- [x] Load three.js after the heading paints
- [x] Fallback image (no WebGL, data saver)
- [x] Lighter mobile settings; pause when hidden
- [x] Reduced motion check
- [x] Dispose unused resources; no layout shift

## 6. SEO and analytics
- [ ] Titles, descriptions, canonical, Open Graph, sitemap, robots, restaurant and menu JSON-LD
- [ ] Alt text, headings, internal links
- [ ] Consent banner, withdrawal, form masking, privacy policy
- [ ] GA4 and Clarity behind consent
- [x] noindex on preview

## 7. Release
- [ ] wrangler.jsonc
- [ ] Tests pass
- [ ] Production verification (PLAN.md section G)
- [ ] SPF, DKIM, DMARC
- [ ] Real iPhone and Android check
- [ ] Real email reaches the restaurant
- [ ] Domain, Search Console, go live
