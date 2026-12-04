# Tasks

Dates from the quotation: Phase 1 done December 2026; corrections and checklist first week of January 2027; handover late January; live end of January 2027.

## Done
- [x] One-page preview (hero, menu cards, hours)
- [x] docs/ folder
- [x] New folder structure

How each item was built: [BUILD_LOG.md](BUILD_LOG.md).

## 1. Foundation
- [x] TypeScript config; convert scripts to .ts
- [x] Tailwind v4 with palette and font tokens
- [x] Self-host fonts
- [x] Header with keyboard-usable mobile nav; Footer (21+ notice only if client confirms)

## 2. Pages
- [x] Data files: site, menu, drinks, specials, hours, reviews, gallery, events, jobs
- [x] Home, About, Menu, Drinks, Specials
- [x] Gallery, Reviews, Private Events, Jobs, Contact (map)
- [x] Reserve, Privacy, 404

## 3. Reservation and cart
- [x] Shared validation schema
- [x] Reservation Request Cart (localStorage) with not-a-booking wording
- [x] Request form with success and error states

## 4. Worker
- [x] POST /api/reservations
- [x] Honeypot, Turnstile, IP rate limit
- [x] Request ID and idempotency keys
- [x] Partial email failure handling; logs without guest details
- [x] Resend emails; log-only without a key

## 5. 3D and motion
- [x] Load three.js after the heading paints
- [x] Fallback image (no WebGL, data saver)
- [x] Lighter mobile settings; pause when hidden
- [x] Reduced motion check
- [x] Dispose unused resources; no layout shift

## 5b. Design and scene (added during the build, beyond the quoted 3D bottle)
- [x] Beer-bottle palette and printed-label redesign
- [x] Photo-real hero pint (Forma, Blender, canvas, GSAP); replaces the procedural three.js hero
- [x] Pub scene: Blender, TextureCraft, FigCraft, three.js
- [x] Signboard cards and scalloped header from the FigCraft design
- [x] Sources in `3d/`, private files in `_private/`
- [x] graphify and codebase-memory indexes
- [ ] Live scene's pint looks paler than the hero pint
- [ ] Test pub section: real phone, sideways, reduced motion, data saver, no WebGL, large text
- [ ] Owner confirms taps, stools and dishes exist; decide pricing for this extra work
- [ ] Delete unused files if agreed: `public/images/pint/01-35.webp`, `src/scripts/three/`

## 6. SEO and analytics
- [ ] Titles, descriptions, canonical, Open Graph, sitemap, robots, restaurant and menu JSON-LD
- [ ] Alt text, headings, internal links
- [x] Consent banner, withdrawal, form masking, privacy policy
- [x] GA4 and Clarity behind consent
- [x] noindex on preview

## 7. Release
- [x] wrangler.jsonc
- [x] Tests pass
- [ ] Production verification (PLAN.md section G)
- [ ] SPF, DKIM, DMARC
- [ ] Real iPhone and Android check
- [ ] Real email reaches the restaurant
- [ ] Domain, Search Console, go live
