import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL || 'https://example.com',
  trailingSlash: 'always',
  // Keep scripts external so a strict CSP stays possible.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
