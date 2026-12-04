// Analytics load only after consent. Nothing here ever sends form values.
const GA4 = import.meta.env.PUBLIC_GA4_ID as string | undefined;
const CLARITY = import.meta.env.PUBLIC_CLARITY_ID as string | undefined;
const KEY = 'chauve.consent';

type Queue = ((...args: unknown[]) => void) & { q?: unknown[] };
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: Queue; clarity?: Queue }
}

const read = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
let choice = read();
let loaded = false;

function inject(src: string) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.append(script);
}

function load() {
  if (loaded) return;
  loaded = true;
  if (GA4) {
    window.dataLayer ??= [];
    // gtag.js expects the arguments object itself, not an array.
    window.gtag = function () { window.dataLayer!.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4, { anonymize_ip: true });
    inject(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4)}`);
  }
  if (CLARITY) {
    window.clarity ??= function () { (window.clarity!.q ??= []).push(arguments); };
    window.clarity('consent');
    inject(`https://www.clarity.ms/tag/${encodeURIComponent(CLARITY)}`);
  }
}

export function track(name: string): void {
  if (choice !== 'granted') return;
  window.gtag?.('event', name);
  window.clarity?.('event', name);
}

function clearCookies() {
  const parts = location.hostname.split('.');
  const domains = ['', ...parts.map((_, i) => `; domain=.${parts.slice(i).join('.')}`)];
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (!/^(_ga|_clck|_clsk)/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  }
}

const bar = document.getElementById('consent');
const show = (open: boolean) => {
  if (!bar) return;
  bar.hidden = !open;
  // Keep the end of the page reachable above the bar.
  document.body.style.paddingBottom = open ? `${bar.offsetHeight}px` : '';
};

function choose(next: 'granted' | 'denied') {
  const withdrawn = choice === 'granted' && next === 'denied';
  choice = next;
  try { localStorage.setItem(KEY, next); } catch { /* choice lasts for this page only */ }
  show(false);
  if (withdrawn) {
    clearCookies();
    location.reload();
  } else if (next === 'granted') load();
}

document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-consent], [data-consent-open], [data-track]');
  if (!el) return;
  if (el.dataset.consent) choose(el.dataset.consent === 'granted' ? 'granted' : 'denied');
  if (el.hasAttribute('data-consent-open')) {
    show(true);
    bar?.querySelector('button')?.focus();
  }
  if (el.dataset.track) track(el.dataset.track);
});

// The banner is only rendered when an analytics ID is set.
if (bar) {
  if (choice === 'granted') load();
  else if (choice !== 'denied') show(true);
}
