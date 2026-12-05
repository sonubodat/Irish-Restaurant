import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { body, createBeer, drip } from './pint-life';

gsap.registerPlugin(ScrollTrigger);

const FRAMES = 36;

/** Scroll moves the pint beside the story and turns it; dragging turns it too. */
export function initPint() {
  const pint = document.getElementById('pint');
  const img = pint?.querySelector('img');
  const story = document.querySelector<HTMLElement>('.story');
  if (!pint || !img || !story) return;
  const stage = pint.parentElement!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

  // Reduced motion: the pint stays put and the story scrolls over it only on the first screen.
  if (still) stage.style.position = 'absolute';
  else {
    const narrow = matchMedia('(max-width: 700px)').matches;
    // The pint starts on the right (CSS) and crosses to the left for the last panel.
    const across = () => (narrow ? 0 : -innerWidth * 0.48);
    const lift = () => (narrow ? -0.17 : -0.02) * innerHeight;
    gsap
      .timeline({
        defaults: { duration: 1, ease: 'power1.inOut' },
        scrollTrigger: { trigger: story, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
      })
      .to(pint, { y: lift, rotation: narrow ? 0 : 4, scale: narrow ? 0.85 : 1.05 }, 0)
      .to(pint, { x: across, rotation: narrow ? 0 : -4 }, 1);
  }
  if (saveData) return; // one still frame is enough

  // Small screens load every second view: half the download.
  const step = matchMedia('(max-width: 700px)').matches ? 2 : 1;
  // Views are decoded once, up front, then painted on a canvas. Swapping <img> src would decode on every step.
  const frames: ImageBitmap[] = [];
  const canvas = document.createElement('canvas');
  canvas.width = 540; // the frames' real size (img.width is the on-screen size)
  canvas.height = 1012;
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d')!;
  let drag = 0;
  // The glass body never changes: draw it once and copy it each frame.
  const shade = document.createElement('canvas');
  shade.width = canvas.width;
  shade.height = canvas.height;
  body(shade.getContext('2d')!);
  let shown: ImageBitmap | undefined;
  let beer: ReturnType<typeof createBeer> | undefined;

  function draw(_time: number, deltaMs: number) {
    if (story!.getBoundingClientRect().bottom <= 0) return; // out of sight
    const progress = still ? 0 : Math.min(1, scrollY / Math.max(1, story!.offsetHeight - innerHeight));
    const turn = Math.round((progress * FRAMES * 2 + drag) / step) * step;
    const frame = frames[((turn % FRAMES) + FRAMES) % FRAMES] ?? shown; // not loaded, or failed: keep the current view
    if (!frame || (still && frame === shown)) return;
    shown = frame;
    const dt = Math.min(0.033, deltaMs / 1000);
    context.clearRect(0, 0, canvas.width, canvas.height);
    // Back to front: the glass body, the beer inside it, then the glass's own reflections and drops.
    context.drawImage(shade, 0, 0);
    const lean = (Number(gsap.getProperty(pint!, 'rotation')) * Math.PI) / 180;
    context.drawImage(beer!.paint(still ? 0 : dt, still ? 0 : lean), 0, 0);
    context.drawImage(frame, 0, 0);
    if (!still) drip(context, dt);
    if (!canvas.isConnected) {
      pint!.append(canvas);
      img!.style.visibility = 'hidden'; // keeps the layout and the alt text
    }
  }
  // Fetch the other views after the page has loaded, so they never delay the first screen.
  const picture = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(url);
    return createImageBitmap(await response.blob());
  };
  // One view at a time, so a single waiting promise is enough.
  const convert = (worker: Worker, url: string) =>
    new Promise<ImageBitmap | null>((resolve) => {
      worker.onmessage = (e: MessageEvent<ImageBitmap | null>) => resolve(e.data);
      worker.onerror = () => resolve(null);
      worker.postMessage(new URL(url, location.href).href);
    });
  const load = async () => {
    try {
      beer = createBeer(await picture('/images/liquid.webp'));
    } catch {
      return; // keep the still picture
    }
    if (still) beer.full();
    const worker = new Worker(new URL('./glass-worker.ts', import.meta.url), { type: 'module' });
    for (let i = 0; i < FRAMES; i += step) {
      // A missing view is skipped.
      const view = await convert(worker, `/images/glass/${String(i).padStart(2, '0')}.webp`);
      if (view) frames[i] = view;
      // Start pouring as soon as the first view is here; the rest arrive while it fills.
      if (i === 0 && frames[0]) {
        beer.pour();
        if (still) beer.full();
        gsap.ticker.add(draw);
      }
    }
    worker.terminate();
  };
  if (document.readyState === 'complete') load();
  else addEventListener('load', load, { once: true });

  // Scrolling jolts the glass; the beer answers.
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const moved = Math.max(-60, Math.min(60, scrollY - lastY));
    lastY = scrollY;
    beer?.shove(moved * 0.0016, moved * 0.5);
  }, { passive: true });

  let lastX: number | null = null;
  addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('a, button, header, nav')) return;
    if (story.getBoundingClientRect().bottom < innerHeight * 0.5) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    lastX = e.clientX;
  });
  addEventListener('pointermove', (e) => {
    if (lastX === null) return;
    const moved = e.clientX - lastX;
    drag += moved / 10; // 360px of drag is one full turn
    beer?.shove(moved * 0.006, moved * 0.9);
    lastX = e.clientX;
  });
  const release = () => (lastX = null);
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
}
