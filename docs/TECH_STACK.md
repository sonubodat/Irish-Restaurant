# Tech stack

| Area | Choice | State |
|---|---|---|
| Site | Astro (static) | installed (7.4) |
| Language | TypeScript | in use |
| Styling | Tailwind CSS v4 | in use (theme tokens; component styles in global.css) |
| 3D | Three.js (GLTF, DRACO, KTX2 loaders for supplied models) | installed (0.187) |
| Motion | GSAP + ScrollTrigger, Lenis | installed |
| Packages | pnpm | in use |
| Hosting and API | Cloudflare Worker with static assets | to add |
| Email | Resend | to add |
| Spam protection | Cloudflare Turnstile | to add |
| Analytics | GA4, Microsoft Clarity, Search Console | to add |
| Phase 2 | Supabase PostgreSQL, Stripe Checkout and webhooks | later |

Not used: Next.js, React, React Three Fiber, Rust, Go, SQLite, any continuously running server. PostHog is optional and not planned.

Free tiers cover basic hosting. Do not promise that database, email or payment services stay free. Check current limits before release.
