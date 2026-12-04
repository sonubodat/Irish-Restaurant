import * as THREE from 'three';

// A procedural pint of Irish stout. Units: 3.5 tall, y = 0 at the middle.
const TOP = 1.62;
const LIQUID_BASE = -1.45; // clear heavy glass below this
const HEAD_BASE = 1.08;
const WALL = 0.035;
const LOGO = { bottom: -0.75, top: 0.4, arc: 1.5 };

// [height, radius] of the glass wall: straight taper, then the bulge near the top.
const SIDE = new THREE.SplineCurve(
  ([[-1.7, 0.575], [-0.8, 0.635], [0.1, 0.695], [0.65, 0.74], [0.95, 0.835], [1.17, 0.86], [1.4, 0.835], [TOP, 0.825]])
    .map(([h, radius]) => new THREE.Vector2(h, radius)),
).getPoints(160);

function radiusAt(h: number) {
  const found = SIDE.findIndex((p) => p.x >= h);
  const i = found < 0 ? SIDE.length - 1 : Math.max(1, found); // rounding can step just past the ends
  const a = SIDE[i - 1];
  const b = SIDE[i];
  return THREE.MathUtils.mapLinear(h, a.x, b.x, a.y, b.y);
}

/** Evenly spaced lathe points following the glass wall, offset outwards. */
function wall(from: number, to: number, offset = 0, steps = 64) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const h = from + ((to - from) * i) / steps;
    return new THREE.Vector2(radiusAt(h) + offset, h);
  });
}

const lathe = (points: THREE.Vector2[], material: THREE.Material, from?: number, length?: number, segments = 96) =>
  new THREE.Mesh(new THREE.LatheGeometry(points, segments, from, length), material);

function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function canvasTexture(size: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function glass() {
  const points = [new THREE.Vector2(0, -1.75), new THREE.Vector2(0.54, -1.75), ...wall(-1.71, TOP)];
  return lathe(points, new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.08, ior: 1.5, envMapIntensity: 1.4,
  }));
}

// ponytail: opaque liquid. three.js cannot see one transmissive mesh through another.
// The ruby light at the silhouette and base is added in the shader.
// settle: 0 = just poured (tan cascade), 1 = settled black. Clears from the bottom up, as a real stout does.
function stout(uniforms: Record<string, THREE.IUniform>) {
  const material = new THREE.MeshPhysicalMaterial({ color: 0x090302, roughness: 0.18, clearcoat: 0.6, envMapIntensity: 0.35 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.settle = uniforms.settle;
    shader.uniforms.time = uniforms.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight, vAngle;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeight = position.y; vAngle = atan(position.x, position.z + 1e-5);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight, vAngle;\nuniform float settle, time;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float edge = clamp(1. - abs(dot(normal, normalize(vViewPosition))), 0., 1.); // pow() of a negative is NaN
        float foot = 1. - smoothstep(${LIQUID_BASE.toFixed(2)}, -.85, vHeight);
        totalEmissiveRadiance += vec3(.23, .022, .006) * pow(edge, 2.5) + vec3(.13, .014, .004) * foot * (.35 + edge);
        float level = (vHeight - (${LIQUID_BASE.toFixed(2)})) / ${(HEAD_BASE - LIQUID_BASE).toFixed(2)};
        float cloud = smoothstep(settle * 1.35 - .35, settle * 1.35, level);
        float streak = .75 + .25 * sin(vAngle * 38. + sin(vHeight * 9. + time * 3.) * 2.) * sin(vHeight * 21. + time * 5.);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .09, .025), cloud);
        totalEmissiveRadiance += vec3(.2, .1, .028) * cloud * streak;`);
  };
  const points = [new THREE.Vector2(0, LIQUID_BASE), ...wall(LIQUID_BASE + 0.04, HEAD_BASE, -WALL)];
  return lathe(points, material);
}

function head() {
  const random = seeded(5);
  const texture = canvasTexture(512, (g) => {
    g.fillStyle = '#f1dfb6';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = random() < 0.5 ? '#fff4d6' : '#d9bd88';
      g.globalAlpha = 0.2 + random() * 0.4;
      g.beginPath();
      g.arc(random() * 512, random() * 512, 0.6 + random() ** 3 * 4, 0, Math.PI * 2);
      g.fill();
    }
  });
  const inner = radiusAt(TOP) - WALL;
  const dome = [[inner, 1.65], [inner - 0.05, 1.7], [inner * 0.7, 1.74], [inner * 0.35, 1.755], [0, 1.76]];
  const points = [...wall(HEAD_BASE, TOP, -WALL, 24), ...dome.map(([x, h]) => new THREE.Vector2(x, h))];
  return lathe(points, new THREE.MeshStandardMaterial({
    map: texture, roughness: 0.85, emissive: 0x2a2112,
  }));
}

/** Bright edges where light catches the lip, the foot and the thick base. */
function rims() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0xe8f4ef, metalness: 0.6, roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false,
  });
  for (const [h, radius, tube] of [[TOP, radiusAt(TOP), 0.016], [-1.71, 0.565, 0.03], [LIQUID_BASE, radiusAt(LIQUID_BASE), 0.008]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 96), material);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = h;
    group.add(ring);
  }
  return group;
}

function glints() {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0xcfe8ff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const points = wall(-1.65, 1.55, 0.006);
  for (const [from, length] of [[-1.1, 0.2], [0.95, 0.09], [-0.82, 0.04]]) {
    group.add(lathe(points, material, from, length, 8));
  }
  return group;
}

// Gold house mark printed on the glass, facing +Z.
function houseMark() {
  const texture = canvasTexture(768, (g) => {
    g.fillStyle = g.strokeStyle = '#dcae4e';
    g.save();
    g.translate(384, 250);
    for (let i = 0; i < 3; i++) {
      g.save();
      g.rotate((i * Math.PI * 2) / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-130, -62, -82, -192, 0, -126);
      g.bezierCurveTo(82, -192, 130, -62, 0, 0);
      g.fill();
      g.restore();
    }
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(8, 110, 70, 160);
    g.stroke();
    g.restore();
    g.textAlign = 'center';
    g.font = '250px "IM Fell English SC", Georgia, serif';
    g.fillText('Chauve', 384, 650, 740);
  });
  const material = new THREE.MeshStandardMaterial({
    map: texture, alphaTest: 0.5, roughness: 0.35, metalness: 0.4, emissive: 0x3a2a0c,
  });
  return lathe(wall(LOGO.bottom, LOGO.top, 0.005, 32), material, -LOGO.arc / 2, LOGO.arc, 48);
}

function droplets(count: number) {
  const random = seeded(7);
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.3,
      envMapIntensity: 2.5, depthWrite: false,
    }),
    count,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; ) {
    const h = -1.62 + random() * 2.9;
    const angle = random() * Math.PI * 2;
    // Keep the house mark clear.
    if (h > LOGO.bottom && h < LOGO.top && Math.cos(angle) > Math.cos(LOGO.arc / 2)) continue;
    const radius = radiusAt(h);
    const size = 0.004 + random() ** 4 * 0.022;
    dummy.position.set(Math.sin(angle) * radius, h, Math.cos(angle) * radius);
    dummy.lookAt(0, h, 0);
    dummy.scale.set(size, size * (1 + random() * 0.4), size * 0.45);
    dummy.updateMatrix();
    mesh.setMatrixAt(i++, dummy.matrix);
  }
  return mesh;
}

/** Tan bubbles rising under the head, animated on the GPU. They sit just on the wall so the glass does not hide them. */
function surge(uniforms: Record<string, THREE.IUniform>, count = 420) {
  const random = seeded(3);
  const seed = new Float32Array(count * 3); // angle, phase, speed
  for (let i = 0; i < seed.length; i++) seed[i] = random();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const from = 0.55;
  const span = HEAD_BASE - from;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...uniforms, radii: { value: Array.from({ length: 9 }, (_, i) => radiusAt(from + (span * i) / 8) + 0.004) } },
    vertexShader: `uniform float time, scale, radii[9]; varying float a;
      void main(){
        float t = fract(position.y + time * (.08 + position.z * .16));
        float k = t * 8.;
        int i = int(min(floor(k), 7.));
        float radius = mix(radii[i], radii[i + 1], k - float(i));
        float angle = position.x * 6.2832;
        vec4 mv = modelViewMatrix * vec4(sin(angle) * radius, ${from.toFixed(2)} + t * ${span.toFixed(2)}, cos(angle) * radius, 1.);
        gl_PointSize = scale * (1.5 + position.z * 2.5) / -mv.z;
        gl_Position = projectionMatrix * mv;
        a = smoothstep(0., .7, t) * .8;
      }`,
    fragmentShader: `varying float a;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        gl_FragColor = vec4(.76, .56, .32, a * smoothstep(1., .5, d));
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/**
 * Group centred on the origin, 3.5 units tall, house mark facing +Z.
 * Drive userData.uniforms: time (seconds), scale (pixels), settle (0 just poured, 1 settled).
 */
export function createPintModel(dropletCount = 900) {
  const uniforms = { time: { value: 0 }, scale: { value: 1 }, settle: { value: 1 } };
  const model = new THREE.Group();
  model.name = 'pint';
  model.userData.uniforms = uniforms;
  model.add(stout(uniforms), head(), glass(), rims(), glints(), houseMark(), droplets(dropletCount), surge(uniforms));
  return model;
}
