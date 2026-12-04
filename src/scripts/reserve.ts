import { MAX_QTY, todayInNewYork, validate } from '../lib/reservation-schema';
import { dishNames, getCart, setCart } from './cart';
import { track } from './consent';

interface Turnstile {
  render(el: HTMLElement, opts: { sitekey: string; theme: 'dark'; size: 'flexible' }): string;
  getResponse(id: string): string | undefined;
  reset(id: string): void;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>('reservation');
const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const summary = $('error-summary');
const status = $('form-status');
const FIELDS = ['name', 'email', 'phone', 'date', 'time', 'partySize', 'notes'];

// Same id on retry (so nothing is sent twice); any edit makes it a new request.
let requestId: string | null = null;

/* Cart */
const list = $('cart-list');
const row = $<HTMLTemplateElement>('cart-row');
const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.trunc(n) || 1));
const setQty = (id: string, qty: number) => setCart(getCart().map((l) => (l.id === id ? { id, qty: clamp(qty) } : l)));

// Rows are only rebuilt when the set of dishes changes, so focus stays on the stepper.
function renderCart() {
  const cart = getCart();
  $('cart-empty').hidden = cart.length > 0;
  const shown = [...list.children].map((li) => (li as HTMLElement).dataset.id);
  if (shown.join() !== cart.map((l) => l.id).join()) {
    list.replaceChildren(
      ...cart.map(({ id }) => {
        const li = (row.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
        const name = dishNames.get(id)!;
        li.dataset.id = id;
        li.querySelector('.dish')!.textContent = name;
        const input = li.querySelector('input')!;
        input.setAttribute('aria-label', `Quantity of ${name}`);
        input.addEventListener('change', () => setQty(id, input.valueAsNumber));
        li.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((b) => {
          const step = Number(b.dataset.step);
          b.setAttribute('aria-label', `${step > 0 ? 'One more' : 'One fewer'} ${name}`);
          b.addEventListener('click', () => setQty(id, input.valueAsNumber + step));
        });
        const remove = li.querySelector<HTMLButtonElement>('.remove')!;
        remove.setAttribute('aria-label', `Remove ${name}`);
        remove.addEventListener('click', () => {
          setCart(getCart().filter((l) => l.id !== id));
          $('cart-title').focus();
        });
        return li;
      }),
    );
  }
  cart.forEach((l, i) => (list.children[i]!.querySelector('input')!.value = String(l.qty)));
}
window.addEventListener('cart:change', () => {
  requestId = null;
  renderCart();
});
renderCart();

/* Errors */
function showErrors(errors: Record<string, string>) {
  for (const name of FIELDS) {
    const input = $(name);
    const message = errors[name];
    const error = $(`${name}-error`);
    error.textContent = message ?? '';
    error.hidden = !message;
    input.removeAttribute('aria-invalid');
    const described = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== error.id);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      described.push(error.id);
    }
    if (described.length) input.setAttribute('aria-describedby', described.join(' '));
    else input.removeAttribute('aria-describedby');
  }
  $('items-error').textContent = errors.items ?? '';
  $('items-error').hidden = !errors.items;

  const entries = Object.entries(errors);
  summary.hidden = entries.length === 0;
  const heading = document.createElement('p');
  heading.textContent = 'Please check the following:';
  const ul = document.createElement('ul');
  for (const [name, message] of entries) {
    const li = document.createElement('li');
    const target = name === 'items' ? 'cart-title' : FIELDS.includes(name) ? name : null;
    const node = document.createElement(target ? 'a' : 'span');
    node.textContent = message;
    if (target) {
      node.setAttribute('href', `#${target}`);
      node.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation(); // keep smooth scrolling from fighting the focus move
        $(target).focus();
      });
    }
    li.append(node);
    ul.append(li);
  }
  summary.replaceChildren(heading, ul);
  if (entries.length) summary.focus();
}

function fail(message: string, offerCall = false) {
  status.textContent = message;
  const call = $<HTMLTemplateElement>('call-link').content.querySelector('a');
  if (offerCall && call) status.append(' ', call.cloneNode(true));
}

/* Turnstile */
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
let widget: string | undefined;
const sitekey = form.dataset.sitekey;
if (sitekey) {
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onload = () => (widget = api()!.render($('turnstile'), { sitekey, theme: 'dark', size: 'flexible' }));
  script.onerror = () => fail('The security check could not load. Reload the page and try again.', true);
  document.head.append(script);
} else {
  $('turnstile').textContent = 'Online requests are not switched on yet.';
}

/* Form */
$<HTMLInputElement>('date').min = todayInNewYork();
form.addEventListener('input', () => {
  requestId = null;
  $('notes-count').textContent = `${$<HTMLTextAreaElement>('notes').value.length} of 1000 characters`;
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (submit.disabled) return;
  status.textContent = '';

  const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
  requestId ??= crypto.randomUUID();
  const body = {
    ...Object.fromEntries(FIELDS.map((f) => [f, values[f] ?? ''])),
    partySize: Number(values.partySize),
    items: getCart(),
    requestId,
    website: values.website ?? '',
  };
  const checked = validate(body, { menuIds: new Set(dishNames.keys()), today: todayInNewYork() });
  showErrors(checked.ok ? {} : checked.errors);
  if (!checked.ok) return;

  const turnstileToken = widget === undefined ? undefined : api()?.getResponse(widget);
  if (!turnstileToken) return fail('Please complete the security check, then send again.');

  submit.disabled = true;
  submit.textContent = 'Sending...';
  const notSent = 'We could not send your request. Nothing was booked.';
  try {
    const res = await fetch('/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, turnstileToken }),
      signal: AbortSignal.timeout(45_000),
    });
    if (res.status === 200) {
      const result = (await res.json()) as { requestId: string; ackSent: boolean };
      $('reference').textContent = result.requestId;
      $('no-ack').hidden = result.ackSent;
      $('request').hidden = true;
      $('success').hidden = false;
      $('success').querySelector('h2')!.focus();
      form.reset();
      setCart([]);
      requestId = null;
      track('reservation_sent');
    } else if (res.status === 400) {
      const { errors } = (await res.json()) as { errors?: Record<string, string> };
      if (errors && Object.keys(errors).length) showErrors(errors);
      else fail(notSent, true);
    } else if (res.status === 403) fail('Security check failed, please try again.');
    else if (res.status === 429) fail('Too many requests, wait a minute.');
    else fail(notSent, true);
  } catch {
    // A timeout may still have reached the restaurant; the same id makes a retry safe.
    fail(notSent, true);
  } finally {
    submit.disabled = false;
    submit.textContent = 'Send request';
    if (widget !== undefined) api()?.reset(widget);
  }
});

submit.disabled = !sitekey;
