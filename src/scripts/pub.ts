/** Scroll walks the camera along the bar. Stills crossfade until (or instead of) the live scene. */
export function initPub() {
  const section = document.querySelector<HTMLElement>('.pub');
  if (!section) return;
  const view = section.querySelector<HTMLElement>('.pub-view')!;
  const stills = [...view.querySelectorAll<HTMLImageElement>('.pub-still')];
  // 0 at the first stop, 3 at the last.
  const where = () => {
    const box = section.getBoundingClientRect();
    return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight))) * (stills.length - 1);
  };
  const pints = [...view.querySelectorAll('.pub-progress span')];
  const steps = [...section.querySelectorAll('.pub-step')];
  let last = -1;
  const pick = () => {
    const on = Math.round(where());
    if (on === last) return; // same stop: leave the page alone
    last = on;
    // One more pint fills at each stop; the plate sits on the side away from the board.
    pints.forEach((pint, i) => pint.classList.toggle('full', i <= on));
    view.dataset.side = steps[on].classList.contains('right') ? 'right' : 'left';
    stills.forEach((img, i) => img.classList.toggle('on', i === on));
  };
  addEventListener('scroll', pick, { passive: true });
  pick();

  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // three.js and the model are only fetched when the visitor is close.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    import('./pub-3d').then((m) => m.start(view, where)).catch((error) => console.warn('Pub scene stays as pictures:', error));
  }, { rootMargin: '120% 0px' });
  near.observe(section);
}
