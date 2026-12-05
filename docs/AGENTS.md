# Guide for any agent working on this site

Read this first, then [PLAN.md](PLAN.md) and [TASKS.md](TASKS.md).

## Commands (project root)
    pnpm dev            # the owner runs this; do not stop or restart it
    pnpm test           # reservation schema and Worker tests
    pnpm exec astro check
    pnpm run build      # output in dist/client and dist/server
If the dev server shows 404 for new pages, ask the owner to restart it. To check a build without it:
`pnpm preview --port 4399` (stop it with `pnpm exec astro preview stop`).

## Rules
- No commit, push or deploy unless the owner asks. No real email sends.
- Never invent prices, address, phone, hours, reviews, ratings or facilities. Menu, drinks, specials and events are samples and stay labelled.
- Private files (quotations, spreadsheet, client emails, everything in `_private/`) never go into `docs/`, `src/` or `public/`.
- The reservation form is a request, never a booking, order or payment.
- No new frameworks. Client verification is still open: see [OWNER_TODO.md](OWNER_TODO.md).
- Ask the owner whether to use a headless or visible browser before testing.

## Hero (the part most often changed)
Two separate things on one canvas: a **rigid glass** (ray-traced, 36 views) and the **beer inside it** (one ray-traced picture, animated).
Draw order: glass body shade, beer, glass reflections, running drops. Never warp the glass layer.

| File | Role |
|---|---|
| `src/components/home/Hero.astro` | heading, counter, buttons, still picture (no-JavaScript and data-saver view) |
| `src/scripts/pint-turn.ts` | loads layers, scroll movement, turning, passes knocks to the beer |
| `src/scripts/pint-life.ts` | liquid: pour, level, head, waves, surface stays level when the glass leans; glass shade; drops. Frame pixel coordinates (540x1012): recheck after re-rendering |
| `src/scripts/motion.ts` | GSAP entrance and scroll reveals; off with reduced motion |
| `public/images/liquid.webp` | stout and head alone, transparent |
| `public/images/glass/00..35.webp` | empty glass as light on black (converted to transparency in the browser) |
| `public/images/pint/00.webp` | still full pint |
| `3d/pint/photo/` | Forma geometry, Blender scripts, `texturecraft/` surface maps |

Render (glass: about 20 minutes, uses the GPU; liquid: seconds):

    B=/Applications/Blender.app/Contents/MacOS/Blender
    $B --background --factory-startup --python 3d/pint/photo/render_turn.py -- "$PWD/3d/pint/photo" "$PWD/public/images/glass" 80 36 glass
    $B --background --factory-startup --python 3d/pint/photo/render_turn.py -- "$PWD/3d/pint/photo" "$PWD/public/images" 80 1 liquid

Surface maps (foam bubbles, fingerprints) come from TextureCraft; its command-line tool is in `~/Downloads/texturecraft-cli-0.6.1-macos-universal/`.
In `3d/pint/photo/texturecraft/`: `texturecraft-cli batch foam.json`, then `texturecraft-cli export foam.tcraft out_foam --size 1024` (same for glass).

The earlier live three.js pint (`src/scripts/three/`; three itself is used by the pub scene) is unused but kept so it can be restored.

Check after any hero change: 360, 375, 768 portrait, 1100 and 1280 px; text clear of the glass; no console errors.

## Pub scene
Second section of the home page: scroll moves a camera along a Blender-built, light-baked bar. See `3d/pub-scene/README.md`.

## Tools on this machine
- Skills library: `~/.mcphub/skills/<name>/SKILL.md` (used here: ponytail, frontend-design, ui-ux-pro-max, tdd, workers-best-practices, forma).
- 3D model experiment: [3d/](../3d/README.md).

Header and pub boards: drawn in FigCraft by `3d/pub-scene/design/design.py`, exported to `public/images/pub-ui/`. Change shapes there, not by editing the SVGs.

Code graphs: `graphify update .` after code changes; see the "Code graphs" section of `ARCHITECTURE.md`.
