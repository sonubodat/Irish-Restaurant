# Tech stack

| Area | Choice | State |
|---|---|---|
| Site | Astro (static) | installed (7.4) |
| Language | TypeScript | in use |
| Styling | Tailwind CSS v4 | in use (theme tokens; component styles in global.css) |
| 3D | Three.js (GLTF, DRACO, KTX2 loaders for supplied models) | installed (0.187) |
| Motion | GSAP + ScrollTrigger, Lenis | installed |
| Asset tools (offline) | Blender, TextureCraft, FigCraft, Forma | in use |
| Packages | pnpm | in use |
| Hosting and API | Cloudflare Worker with static assets | in the code; needs accounts and keys |
| Email | Resend | in the code; needs accounts and keys |
| Spam protection | Cloudflare Turnstile | in the code; needs accounts and keys |
| Analytics | GA4, Microsoft Clarity, Search Console | in the code; needs accounts and keys |
| Phase 2 | Supabase PostgreSQL, Stripe Checkout and webhooks | later |

Not used: Next.js, React, React Three Fiber, Rust, Go, SQLite, any continuously running server. PostHog is optional and not planned.

Free tiers cover basic hosting. Do not promise that database, email or payment services stay free. Check current limits before release.
