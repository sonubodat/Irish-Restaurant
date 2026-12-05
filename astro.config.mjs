import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

// Vercel sets VERCEL=1 while building. There the pages are plain static files and
// the reservation API is api/reservations.ts.
const onVercel = Boolean(process.env.VERCEL);

export default defineConfig({
  site: process.env.SITE_URL || 'https://example.com',
  trailingSlash: 'always',
  // Cloudflare: pages are rendered on each request by the Worker (SSR).
  output: onVercel ? 'static' : 'server',
  // No sessions or image transforms are used, so no KV or Images bindings are needed.
  adapter: onVercel ? undefined : cloudflare({ imageService: 'passthrough' }),
  session: false,
  // Keep scripts external so a strict CSP stays possible.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
