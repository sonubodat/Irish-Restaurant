import * as THREE from 'three';

// Measured from the reference photo: [pixel y, half width] in a 1126x2000 view.
const PROFILE: [number, number][] = [
  [1672, 0], [1668, 120], [1652, 160], [1625, 173], [1580, 178], [1000, 178],
  [970, 172], [920, 154], [870, 132], [820, 112], [770, 105], [620, 103],
  [520, 97], [410, 83], [340, 73], [326, 74], [318, 80], [296, 80], [288, 72], [262, 70],
];
const LIQUID_Y = 615;
const LABEL = { top: 1017, bottom: 1537, from: -64, to: 64 };

const y = (px: number) => (1672 - px) / 400;
const r = (px: number) => px / 400;
const point = ([py, half]: [number, number]) => new THREE.Vector2(r(half), y(py));

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function radiusAt(h: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const a = point(PROFILE[i - 1]);
    const b = point(PROFILE[i]);
    if (h >= a.y && h <= b.y && b.y > a.y) return a.x + ((b.x - a.x) * (h - a.y)) / (b.y - a.y);
  }
  return r(80);
}

function glass() {
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(PROFILE.map(point), 96),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.08, ior: 1.5,
      specularIntensity: 1, envMapIntensity: 1.4, side: THREE.FrontSide,
    }),
  );
  mesh.name = 'glass';
  return mesh;
}

// ponytail: opaque glowing liquid. three.js cannot see one transmissive mesh through another.
// Mottled amber: darker edges and base, bright refraction flecks like the photo.
function beerTexture() {
  const random = seeded(11);
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  const fade = g.createLinearGradient(0, 0, 0, 1024);
  fade.addColorStop(0, '#d8b630');
  fade.addColorStop(0.45, '#b88a06');
  fade.addColorStop(0.85, '#a87400');
  fade.addColorStop(1, '#d6a514');
  g.fillStyle = fade;
  g.fillRect(0, 0, 1024, 1024);
  const flecks = ['#ffe773', '#8a5c00', '#fff3b0', '#6f4a00', '#c9c25a'];
  for (let i = 0; i < 5000; i++) {
    g.globalAlpha = 0.1 + random() * 0.35;
    g.fillStyle = flecks[Math.floor(random() * flecks.length)];
    g.beginPath();
    g.ellipse(random() * 1024, random() * 1024, 2 + random() ** 3 * 22, 1 + random() * 5, 0, 0, Math.PI * 2);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function beer() {
  const inner = PROFILE.filter(([py]) => py > LIQUID_Y).map(([py, half]) => point([py, Math.max(half - 5, 0)]));
  const top = y(LIQUID_Y);
  inner.push(new THREE.Vector2(r(98), top), new THREE.Vector2(0, top));
  const mesh = new THREE.Mesh(
    new THREE.LatheGeometry(inner, 96),
    new THREE.MeshPhysicalMaterial({
      map: beerTexture(), emissive: 0xffffff, emissiveMap: beerTexture(), emissiveIntensity: 0.18,
      roughness: 0.1, metalness: 0.35, clearcoat: 1,
    }),
  );
  mesh.name = 'beer';
  return mesh;
}

function foam() {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(r(94), r(4), 8, 96),
    new THREE.MeshStandardMaterial({ color: 0xfff6d0, roughness: 0.6 }),
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = y(LIQUID_Y);
  mesh.name = 'foam';
  return mesh;
}

function cap() {
  const group = new THREE.Group();
  group.name = 'cap';
  const metal = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.7, roughness: 0.32 });

  // Crimped skirt: 21 flutes, like a real crown cork.
  const skirt = new THREE.CylinderGeometry(r(80), r(83), r(40), 168, 4, true);
  const p = skirt.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const angle = Math.atan2(p.getX(i), p.getZ(i));
    const depth = 0.5 - p.getY(i) / r(40);
    const k = 1 + 0.045 * depth * Math.cos(angle * 21);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  skirt.computeVertexNormals();
  const side = new THREE.Mesh(skirt, metal);
  side.position.y = y(265);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r(76), r(80), r(7), 96), metal);
  lid.position.y = y(241.5);
  group.add(side, lid);
  return group;
}

// Chauve house label, painted on a canvas. Edit the words here.
function labelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1000;
  const g = canvas.getContext('2d')!;
  const font = (size: number) => `${size}px "IM Fell English SC", Georgia, serif`;
  g.fillStyle = '#efe3c6';
  g.fillRect(0, 0, 768, 1000);
  g.fillStyle = '#0f2a1f';
  g.fillRect(22, 22, 724, 956);
  g.strokeStyle = '#d4a443';
  g.lineWidth = 8;
  g.strokeRect(44, 44, 680, 912);
  g.lineWidth = 3;
  g.strokeRect(60, 60, 648, 880);

  // Shamrock: three heart leaves and a stem.
  g.fillStyle = '#d4a443';
  g.save();
  g.translate(384, 225);
  for (let i = 0; i < 3; i++) {
    g.save();
    g.rotate((i * Math.PI * 2) / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-95, -45, -60, -140, 0, -92);
    g.bezierCurveTo(60, -140, 95, -45, 0, 0);
    g.fill();
    g.restore();
  }
  g.strokeStyle = '#d4a443';
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(5, 80, 50, 110);
  g.stroke();
  g.restore();

  g.textAlign = 'center';
  g.font = font(230);
  g.fillText('Chauve', 384, 560, 580);
  g.fillStyle = '#efe3c6';
  g.font = font(84);
  g.fillText('House pour', 384, 690, 560);
  g.fillRect(234, 740, 300, 3);
  g.font = font(52);
  g.fillText('Irish restaurant & bar', 384, 820, 560);
  g.fillText('Atlanta, Georgia', 384, 890, 560);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function label(texture: THREE.Texture) {
  const height = y(LABEL.top) - y(LABEL.bottom);
  const start = THREE.MathUtils.degToRad(LABEL.from);
  const length = THREE.MathUtils.degToRad(LABEL.to - LABEL.from);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r(179.2), r(179.2), height, 96, 1, true, start, length),
    new THREE.MeshStandardMaterial({ map: texture, color: 0xfff1da, alphaTest: 0.5, roughness: 0.55 }),
  );
  mesh.position.y = y(LABEL.bottom) + height / 2;
  mesh.name = 'label';
  return mesh;
}

// The photo shows one side only, so the back label is a plain placeholder.
function backLabel() {
  const height = y(LABEL.top) - y(LABEL.bottom);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r(179), r(179), height * 0.7, 64, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.6 }),
  );
  mesh.position.y = y(LABEL.bottom) + height * 0.45;
  mesh.name = 'back-label';
  return mesh;
}

function glints() {
  const group = new THREE.Group();
  group.name = 'glints';
  const material = new THREE.MeshBasicMaterial({
    color: 0xcfe8ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const neck = PROFILE.filter(([py]) => py <= LIQUID_Y && py >= 340).map(([py, half]) => point([py, half + 1]));
  for (const [from, length] of [[-1.05, 0.5], [0.85, 0.22], [-0.25, 0.08]]) {
    group.add(new THREE.Mesh(new THREE.LatheGeometry(neck, 16, from, length), material));
  }
  return group;
}

function droplets(count = 900) {
  const random = seeded(7);
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.35,
      envMapIntensity: 2.5, depthWrite: false,
    }),
    count,
  );
  const dummy = new THREE.Object3D();
  const labelBottom = y(LABEL.bottom);
  const labelTop = y(LABEL.top);
  for (let i = 0; i < count; ) {
    const h = 0.12 + random() * (y(LIQUID_Y) - 0.15);
    const angle = random() * Math.PI * 2;
    if (h > labelBottom - 0.02 && h < labelTop + 0.02) continue;
    const radius = radiusAt(h);
    const size = 0.004 + random() ** 4 * 0.022;
    dummy.position.set(Math.sin(angle) * radius, h, Math.cos(angle) * radius);
    dummy.lookAt(0, h, 0);
    dummy.scale.set(size, size * (1 + random() * 0.4), size * 0.45);
    dummy.updateMatrix();
    mesh.setMatrixAt(i++, dummy.matrix);
  }
  mesh.name = 'condensation';
  return mesh;
}

/** Group centred on the origin, 3.6 units tall, front of the label facing +Z. */
export function createBottleModel(dropletCount = 900) {
  const body = new THREE.Group();
  body.add(beer(), foam(), glass(), glints(), cap(), label(labelTexture()), backLabel(), droplets(dropletCount));
  body.position.y = -1.8;

  const model = new THREE.Group();
  model.name = 'bottle';
  model.add(body);
  return model;
}
