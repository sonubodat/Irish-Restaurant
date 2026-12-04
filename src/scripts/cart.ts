// The guest's request list: ids and quantities only; names come from menu.json.
import menu from '../data/menu.json';
import { MAX_QTY } from '../lib/reservation-schema';

export interface CartLine { id: string; qty: number }

const KEY = 'chauve.request.v1';
export const dishNames = new Map(menu.map((m) => [m.id, m.name]));

// Unknown ids are dropped: the menu may have changed since they were saved.
function load(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((l) => dishNames.has(l?.id) && Number.isInteger(l.qty) && l.qty > 0)
      .map((l) => ({ id: l.id, qty: Math.min(l.qty, MAX_QTY) }));
  } catch {
    return [];
  }
}

let lines = load();
export const getCart = () => lines;

function changed() {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
    el.hidden = count === 0;
  });
  window.dispatchEvent(new Event('cart:change'));
}

export function setCart(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage blocked: the list still works until the page is left.
  }
  changed();
}

const live = document.createElement('p');
live.setAttribute('aria-live', 'polite');
live.className = 'sr-only';
document.body.append(live);

document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLElement>('[data-add-item]');
  const id = button?.dataset.addItem;
  if (!id || !dishNames.has(id)) return;
  const line = lines.find((l) => l.id === id);
  const full = line?.qty === MAX_QTY;
  if (!full) setCart(line ? lines.map((l) => (l === line ? { id, qty: l.qty + 1 } : l)) : [...lines, { id, qty: 1 }]);
  const name = dishNames.get(id);
  // Cleared first so adding the same dish twice is announced twice.
  live.textContent = '';
  setTimeout(() => {
    live.textContent = full ? `${name}: limit of ${MAX_QTY} reached` : `Added ${name} to your request`;
  }, 50);
});

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    lines = load();
    changed();
  }
});

changed();
