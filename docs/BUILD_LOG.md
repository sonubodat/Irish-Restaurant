# Build log: what was done and how
As of 2026-12-04. Nothing is committed or deployed.

| Step | What | How |
|---|---|---|
| 1. Plan | Docs and Phase 1 plan from the quotation | `PLAN.md`, `PRD.md` |
| 2. Site | All pages, request cart and form, Worker, consent, tests | Astro, TypeScript, Tailwind, Cloudflare Worker, Resend, `node --test` |
| 3. Look | Golden beer-bottle palette, flat printed style, Cinzel hero name | `global.css`; see `UI_UX.md` |
| 4. Hero pint | Photo-real pint that pours, turns on drag, with moving foam and drops | Forma geometry → Blender Cycles (36 glass views + liquid layer) → canvas; GSAP |
| 5. Pub scene | Four-stop walk along a bar on the home page | grey-box → FigCraft storyboard → Blender with baked light → three.js |
| 6. Tidy | Sources moved to `3d/`; business files to `_private/` (gitignored) | paths updated and rebuilt |
| 7. Design | Hanging signboards, scalloped green header, shamrock logo, pint progress | FigCraft script → SVG parts → CSS |
| 8. Scene detail | New stew, own walnut and oak, shamrock tap badges, smoother bread cuts | TextureCraft + Blender |
| 9. Code graphs | graphify and codebase-memory indexes | see `ARCHITECTURE.md` |

## Lessons worth keeping
- Render the glass and the liquid as separate layers, or movement warps the glass.
- Render the glass on black and turn brightness into transparency in the browser.
- Bake the `room` group last; baked first it came out black.
- TextureCraft's wood preset reads as stripes; use our own noise layers, stretched in `scene.py`.
- FigCraft cannot load the site's web fonts; `design.py` converts the lettering to vectors.
- Give FigCraft export frames unique names (`ui-*`), or a layer with the same name is exported instead.

## Checked
Type check, build and 14 tests; headless browser at 1280 and 375 wide; pub scroll about 60 fps on this Mac.

## Not checked
Real phones, phone held sideways, reduced motion, data saver, no WebGL, enlarged text, real email delivery.
