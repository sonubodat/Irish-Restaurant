import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Same camera stops as 3d/pub-scene/scene.py, in Blender's axes (z up): look, position, lens mm, shift.
const STOPS = [
  [[0, -0.2, 0.55], [0, -8.6, 2.0], 55, -0.2],
  [[-2.1, -0.2, 0.3], [-1.7, -5.0, 2.3], 74, 0.2],
  [[2.35, 0.3, 0.85], [1.2, -5.2, 1.7], 62, -0.2],
  [[-1.1, -1.6, -1.2], [1.4, -8.0, 0.9], 55, 0.2],
] as const;
const up = ([x, y, z]: readonly [number, number, number]) => new THREE.Vector3(x, z, -y);
const stops = STOPS.map(([look, pos, lens, shift]) => ({ look: up(look), pos: up(pos), half: 18 / lens, shift }));

export async function start(view: HTMLElement, where: () => number) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync('/models/pub.glb');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0f2a1f');
  scene.add(model);
  const environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const glass = model.getObjectByName('glass') as THREE.Mesh | undefined;
  if (glass) {
    // Black plus additive blending: the shell only adds its reflections.
    glass.material = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMap: environment, envMapIntensity: 0.55 });
  }
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  model.traverse((o) => {
    const map = ((o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined)?.map;
    if (map) map.anisotropy = anisotropy;
  });

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const look = new THREE.Vector3();
  let shown = NaN;
  let sized = '';

  function frame() {
    const box = view.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight) return;
    const { clientWidth: w, clientHeight: h } = view;
    const at = where();
    const size = `${w}x${h}`;
    if (size !== sized) {
      sized = size;
      renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.5 : 2));
      renderer.setSize(w, h);
    } else if (Math.abs(at - shown) < 0.0005) return; // nothing moved: draw nothing
    shown = at;
    const i = Math.min(stops.length - 2, Math.floor(at));
    const t = THREE.MathUtils.smootherstep(at - i, 0.1, 0.9);
    const a = stops[i], b = stops[i + 1];
    const mix = (x: number, y: number) => x + (y - x) * t;
    camera.position.lerpVectors(a.pos, b.pos, t);
    look.lerpVectors(a.look, b.look, t);
    camera.lookAt(look);
    const aspect = w / h;
    const half = mix(a.half, b.half);
    // Framed for 16:10; narrower screens widen the lens so the subject still fits.
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(half / 1.6, (half * (aspect < 1 ? 0.55 : 1)) / aspect)));
    camera.aspect = aspect;
    // Wide screens put the subject beside the text; tall ones put it above the text.
    camera.setViewOffset(w, h, aspect < 1 ? 0 : mix(a.shift, b.shift) * w, aspect < 1 ? h * 0.14 : 0, w, h);
    renderer.render(scene, camera);
  }

  // Warm up the GPU a piece at a time, so the first frame does not freeze the scroll.
  const maps = new Set<THREE.Texture>();
  model.traverse((o) => {
    for (const material of [(o as THREE.Mesh).material].flat()) {
      for (const value of Object.values(material ?? {})) if (value instanceof THREE.Texture && !value.isRenderTargetTexture) maps.add(value);
    }
  });
  for (const map of maps) {
    renderer.initTexture(map);
    await new Promise((next) => setTimeout(next));
  }
  await renderer.compileAsync(scene, camera);

  renderer.domElement.setAttribute('aria-hidden', 'true');
  view.append(renderer.domElement);
  renderer.setAnimationLoop(frame);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    renderer.setAnimationLoop(null);
    renderer.domElement.remove(); // the stills are underneath
  });
}
