# Architecture

## Runtime (Phase 1)
    Browser
      |-- pages (SSR), assets -----> Cloudflare Worker (+ static assets)
      |-- POST /api/reservations --> same Worker --> Resend --> restaurant and guest email

- Astro renders pages on each request (SSR, `@astrojs/cloudflare`); `robots.txt` and `sitemap.xml` are built once. Content comes from `src/data/*.json`.
- Worker entry is `worker/ssr.ts`: the API goes to `worker/index.ts`, everything else is rendered, with the headers from `public/_headers` added.
- `src/lib/reservation-schema.ts` is used by both the form (`scripts/reserve.ts`) and the Worker (`worker/index.ts`; mail in `worker/email.ts`).
- One Worker serves assets and API: one deploy, one origin, no CORS. No database, no always-on server.
- Not deployed yet.

## Browser scripts
| Loaded on | Script | Does |
|---|---|---|
| every page | `scroll.ts`, `cart.ts`, `consent.ts` | smooth scroll, request cart, analytics consent |
| home | `pint-turn.ts` + `pint-life.ts` + `glass-worker.ts` | hero pint: Blender frames on canvas, drawn liquid, foam, drops |
| home | `motion.ts` | GSAP entrance and reveals |
| home | `pub.ts` → `pub-3d.ts` | bar walk: stills first; three.js and `pub.glb` load only when near |
| reserve | `reserve.ts` | validate and send the request |

`src/scripts/three/` (hero, pint, atmosphere) is the earlier procedural hero. Nothing imports it; kept for now.

## Asset pipeline (offline; only outputs ship)
    TextureCraft 3d/pub-scene/textures, 3d/pint/photo/texturecraft  --> texture maps
    Blender      3d/pint/photo/render_turn.py  --> public/images/glass/, liquid.webp
    Blender      3d/pub-scene/scene.py         --> public/images/pub/, public/models/pub.glb (then meshopt)
    FigCraft     3d/pub-scene/design/design.py --> design.figcraft, public/images/pub-ui/*.svg
Forma made the pint geometry (`3d/pint/photo/hq.glb`). Commands are in [AGENTS.md](AGENTS.md) and the `3d/` READMEs.

## Code graphs
Two local indexes of the code; `_private/`, `public/`, build output and secrets are excluded (`.graphifyignore`, `.cbmignore`).

- **graphify** (code only; docs and images were not analysed): `graphify-out/graph.html`, `GRAPH_REPORT.md`. Refresh: `graphify update .`
- **codebase-memory**: project `Users-sonubodat-Documents-Irish-Restaurant`. Query:
  `codebase-memory-mcp cli get_architecture '{"project":"Users-sonubodat-Documents-Irish-Restaurant","aspects":["all"]}'`

Both can guess links wrongly (for example graphify joins `initHero` to the Worker's `render`). Check the source before relying on an edge.

## Phase 2
The same Worker gains availability, booking and payment routes, with Supabase PostgreSQL and Stripe Checkout. A booking is confirmed only by a verified Stripe webhook, never by the browser redirect.

## Rules
- Heading and restaurant information must not wait for 3D.
- Navigation and forms work without WebGL.
