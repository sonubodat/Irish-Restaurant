import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL || 'https://example.com',
  trailingSlash: 'always',
  // Pages are rendered on each request by the Cloudflare Worker (SSR).
  output: 'server',
  // No sessions or image transforms are used, so no KV or Images bindings are needed.
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false,
  // Keep scripts external so a strict CSP stays possible.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
