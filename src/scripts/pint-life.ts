/** The beer is its own body of liquid behind a rigid glass: level, pour, head and waves.
 *  All numbers are pixels in the 540x1012 renders (images/liquid.webp and images/glass/). */

const W = 540, H = 1012;
const LEFT = 44, RIGHT = 496, MID = 270;
const FLOOR = 896;   // inside bottom of the glass
const FULL = 222;    // where stout meets head in a full pint
const HEAD = 144;    // thickness of a settled head
const N = 56;        // surface points
const STEP = (RIGHT - LEFT) / (N - 1);
const POUR = 4.2;    // seconds to fill

export function createBeer(liquid: ImageBitmap) {
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const c = layer.getContext('2d')!;
  const height = new Float32Array(N); // wave height at each point, positive is down
  const speed = new Float32Array(N);
  let tilt = 0, tiltSpeed = 0, age = 0, clock = 0;
  const specks = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: 30 + Math.random() * 55 }));

  const level = () => {
    const t = Math.min(1, age / POUR);
    return FLOOR + (FULL - FLOOR) * (1 - (1 - t) ** 1.7);
  };

  /** A knock from outside: `across` sets the surface rocking, `down` ripples it. */
  function shove(across: number, down = 0) {
    tiltSpeed += across;
    if (down) for (let i = 0; i < N; i++) speed[i] += down * Math.sin((i / N) * Math.PI * 3 + clock);
  }

  function step(dt: number, lean: number) {
    clock += dt;
    age += dt;
    // Gravity: the surface stays level even when the glass leans, overshooting a little.
    tiltSpeed += ((-lean - tilt) * 38 - tiltSpeed * 2.4) * dt;
    tilt = Math.max(-0.2, Math.min(0.2, tilt + tiltSpeed * dt));
    for (let i = 0; i < N; i++) {
      const near = height[Math.max(0, i - 1)] + height[Math.min(N - 1, i + 1)];
      speed[i] += ((near - 2 * height[i]) * 420 - height[i] * 9) * dt;
      speed[i] *= Math.exp(-dt * 1.7);
    }
    for (let i = 0; i < N; i++) height[i] += speed[i] * dt;
    if (age < POUR + 0.2) {
      const hit = Math.round(N * 0.56) + Math.floor(Math.random() * 5) - 2; // where the stream lands
      speed[hit] += (Math.random() * 260 + 80) * dt * 8;
    } else if (Math.random() < dt * 5) {
      speed[Math.floor(Math.random() * N)] += (Math.random() - 0.5) * 46; // never quite still
    }
  }

  /** Paints the beer, then clips it to the inside of the glass. */
  function paint(dt: number, lean: number) {
    step(dt, lean);
    const base = level();
    const poured = FLOOR - base;
    // The head builds thick and creamy, then settles.
    const settle = Math.max(0, 1 - Math.abs(age - POUR) / 2.5);
    const head = Math.min(HEAD + settle * 34, poured * 0.8);
    const surface = Array.from({ length: N }, (_, i) => {
      const x = LEFT + i * STEP;
      return Math.min(FLOOR, base + height[i] + (x - MID) * Math.tan(tilt));
    });
    const top = (i: number) => Math.max(66, surface[i] - head);

    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < N - 1; i++) {
      const x = LEFT + i * STEP;
      const w = STEP + 1;
      const line = surface[i];
      // stout, from the rendered liquid
      if (line < 228) c.drawImage(liquid, x, 228, w, 2, x, line, w, 228 - line + 1);
      const from = Math.max(228, line);
      if (from < FLOOR) c.drawImage(liquid, x, from, w, FLOOR - from, x, from, w, FLOOR - from);
      // head, squashed or stretched to its present thickness
      const crown = top(i);
      c.drawImage(liquid, x, 84, w, 134, x, crown, w, line - crown + 1);
      c.drawImage(liquid, x, 42, w, 42, x, crown - Math.min(36, head * 0.3), w, Math.min(36, head * 0.3) + 1);
    }
    // cream tinge where fresh foam is still separating from the stout
    const fresh = Math.max(0, 1 - Math.max(0, age - POUR) / 3);
    c.globalCompositeOperation = 'source-atop';
    const tinge = c.createLinearGradient(0, base, 0, base + 40 + fresh * 380);
    tinge.addColorStop(0, `rgba(214,160,96,${0.35 + fresh * 0.5})`);
    tinge.addColorStop(1, 'rgba(214,160,96,0)');
    c.fillStyle = tinge;
    c.fillRect(LEFT, base, RIGHT - LEFT, 40 + fresh * 380);
    // fine bubbles: they sink along the sides while a stout settles
    c.fillStyle = `rgba(240,214,170,${0.25 + fresh * 0.5})`;
    for (const s of specks) {
      s.y = (s.y + (s.v * dt) / 700) % 1;
      const x = s.x < 0.5 ? LEFT + 30 + s.x * 150 : RIGHT - 30 - (1 - s.x) * 150;
      const y = base + 6 + s.y * Math.max(0, FLOOR - base - 6);
      c.beginPath();
      c.arc(x + s.y * (s.x < 0.5 ? 30 : -30), y, s.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(liquid, 0, 0); // the render's outline is the inside of the glass
    c.globalCompositeOperation = 'source-over';

    // the stream, falling from the tap above
    if (age < POUR) {
      const end = surface[Math.round(N * 0.56)] - head * 0.5;
      const x = LEFT + (RIGHT - LEFT) * 0.56;
      const thin = Math.min(1, age * 5, (POUR - age) * 2.5);
      c.beginPath();
      for (let y = 0; y <= end; y += 12) c.lineTo(x - 9 * thin + Math.sin(y * 0.05 - clock * 22) * 1.6 + y * 0.006, y);
      for (let y = end; y >= 0; y -= 12) c.lineTo(x + 9 * thin + Math.sin(y * 0.047 - clock * 19) * 1.6 - y * 0.006, y);
      const pour = c.createLinearGradient(x - 10, 0, x + 10, 0);
      pour.addColorStop(0, '#5a1c06');
      pour.addColorStop(0.35, '#d99a4e');
      pour.addColorStop(0.6, '#8a3a0c');
      pour.addColorStop(1, '#3a1004');
      c.fillStyle = pour;
      c.fill();
    }
    return layer;
  }

  return { paint, shove, pour: () => (age = 0), full: () => (age = POUR + 10) };
}

// Outer edges of the glass at a few heights: [y, left, right].
const EDGES = [[230, 44, 496], [400, 76, 462], [600, 96, 446], [900, 116, 424]];
const edgesAt = (y: number) => {
  const i = Math.max(1, EDGES.findIndex(([ey]) => ey >= y));
  const [y0, l0, r0] = EDGES[i - 1];
  const [y1, l1, r1] = EDGES[i];
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  return [l0 + (l1 - l0) * t, r0 + (r1 - r0) * t];
};

/** The empty glass has no dark of its own: a faint body, walls and heavy base so it reads on amber. */
export function body(c: CanvasRenderingContext2D) {
  c.beginPath();
  c.moveTo(48, 74);
  c.bezierCurveTo(44, 150, 34, 200, 44, 260);
  for (const [y, l] of EDGES.slice(1)) c.lineTo(l, y);
  c.quadraticCurveTo(120, 988, 150, 992);
  c.lineTo(390, 992);
  c.quadraticCurveTo(420, 988, 424, 900);
  for (const [y, , r] of EDGES.slice(0, -1).reverse()) c.lineTo(r, y);
  c.bezierCurveTo(506, 200, 496, 150, 492, 74);
  c.closePath();
  c.fillStyle = 'rgba(70,44,0,0.14)';
  c.fill();
  c.strokeStyle = 'rgba(55,32,0,0.55)';
  c.lineWidth = 5;
  c.stroke();
  // the thick foot of the glass, darkest where it is deepest
  c.save();
  c.clip();
  const foot = c.createLinearGradient(0, 892, 0, 992);
  foot.addColorStop(0, 'rgba(35,14,0,0.55)');
  foot.addColorStop(0.45, 'rgba(40,18,0,0.82)');
  foot.addColorStop(1, 'rgba(25,10,0,0.7)');
  c.fillStyle = foot;
  c.fillRect(0, 892, 540, 100);
  c.restore();
}

interface Drop { u: number; y: number; from: number; r: number; speed: number; wait: number }

const spawn = (wait = Math.random() * 3): Drop => {
  const y = 250 + Math.random() * 360;
  return { u: 0.07 + Math.random() * 0.86, y, from: y, r: 4 + Math.random() * 5, speed: 0, wait };
};
const drops = Array.from({ length: 14 }, (_, i) => spawn(1 + i * 0.4));

/** Drops on the outside of the glass: swell, cling, run down in jerks, leave a wet trail. */
export function drip(c: CanvasRenderingContext2D, dt: number) {
  for (const [i, d] of drops.entries()) {
    if (d.wait > 0) d.wait -= dt;
    else {
      if (Math.random() < dt * 1.6) d.speed = 40 + Math.random() * 160;
      d.speed *= Math.exp(-dt * 1.4);
      d.y += d.speed * dt + 5 * dt;
      if (d.y > 905) { drops[i] = spawn(); continue; }
    }
    const [l, r] = edgesAt(d.y);
    const x = l + (r - l) * d.u + Math.sin(d.y * 0.05 + i) * 1.5;
    const grown = d.r * Math.min(1, Math.max(0.25, 1 - d.wait / 2));
    const tail = Math.min(90, d.y - d.from);
    if (tail > 2) {
      const trail = c.createLinearGradient(0, d.y - tail, 0, d.y);
      trail.addColorStop(0, '#ffe6bd00');
      trail.addColorStop(1, '#ffe6bd66');
      c.fillStyle = trail;
      c.fillRect(x - grown * 0.35, d.y - tail, grown * 0.7, tail);
    }
    const long = grown * (1.25 + Math.min(0.6, d.speed / 200));
    c.beginPath();
    c.ellipse(x, d.y, grown, long, 0, 0, Math.PI * 2);
    c.fillStyle = '#c8741f40';
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = '#ffd9a070';
    c.stroke();
    c.beginPath();
    c.ellipse(x - grown * 0.3, d.y - long * 0.4, grown * 0.28, grown * 0.4, 0, 0, Math.PI * 2);
    c.fillStyle = '#fffaf0e6';
    c.fill();
  }
}
