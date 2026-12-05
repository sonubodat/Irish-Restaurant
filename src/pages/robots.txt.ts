import type { APIRoute } from 'astro';

export const prerender = true;

// Always crawlable so crawlers can see the noindex tag on preview builds.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`);
