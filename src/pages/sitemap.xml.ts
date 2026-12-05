import type { APIRoute } from 'astro';

export const prerender = true;

const routes = ['', 'about', 'menu', 'drinks', 'specials', 'gallery', 'reviews', 'private-events', 'jobs', 'contact', 'reserve', 'privacy'];

export const GET: APIRoute = ({ site }) => {
  const urls = routes.map((r) => `<url><loc>${new URL(r ? `/${r}/` : '/', site).href}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
