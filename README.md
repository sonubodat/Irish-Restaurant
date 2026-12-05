# Restaurant site starter

Astro (server-rendered on Cloudflare Workers) + three.js + GSAP ScrollTrigger + Lenis.

    pnpm install
    pnpm run dev      # local preview
    pnpm run build    # output in dist/

- Text: `src/data/*.json`
- 3D hero: `src/scripts/three/pint.ts` (procedural stout pint),  scene in `src/scripts/three/hero.ts`
- Scroll animation: `src/scripts/scroll.ts`
- Cloudflare Workers (not Pages): `pnpm run build`, then `wrangler deploy`.
- Set the real domain in `astro.config.mjs`.
- No booking or cart yet. Add after the client is verified and the scope is agreed.
# Irish-Restaurant
# Irish-Restaurant
# Irish-Restaurant
