# Testing

## Today
    pnpm run build

## Once built
- `pnpm astro check`, `pnpm run build`, `pnpm test`
- Tests: valid, invalid, past date, unknown item, honeypot, email failure.
- `wrangler dev`: send a request with a cart; check the logged emails.
- Browser at 360px, 375px and desktop: every page, nav, overflow, console.
- Reduced motion, WebGL off, slow network.
- Keyboard only pass.

## Manual before release
- Real iPhone and Android.
- Real request reaches the restaurant inbox and the guest.
- Contact buttons, map and links.
- The acceptance checklist in [PRD.md](PRD.md).

## Production verification
See section G of [PLAN.md](PLAN.md).
