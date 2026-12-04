import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createBottleModel } from './bottle';
import { signboard, lamp, bubbles } from './atmosphere';

gsap.registerPlugin(ScrollTrigger);

export async function initHero(canvas: HTMLCanvasElement) {
  await document.fonts.load('100px "IM Fell English SC"').catch(() => {});

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const small = matchMedia('(max-width: 700px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f2a1f);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  pmrem.dispose();

  const sun = new THREE.DirectionalLight(0xfff2dd, 1.5);
  sun.position.set(-3, 3, 4);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 100);
  const render = () => renderer.render(scene, camera);
  const bottle = createBottleModel(small ? 400 : 900);
  const stage = new THREE.Group(); // moved by scroll; the bottle inside is turned by the cursor
  stage.add(bottle);
  const sign = signboard();
  sign.position.z = -1.5;
  const glow = lamp();
  glow.position.z = -2;
  const air = bubbles(small ? 120 : 260);
  scene.add(glow, sign, air, stage);

  const view = { w: 0, h: 0 }; // visible size, in world units, at the bottle's depth
  let timeline: gsap.core.Timeline | undefined;

  // Bottle position per scroll panel. Narrow screens keep it centred above the text.
  function choreograph() {
    timeline?.scrollTrigger?.kill();
    timeline?.kill();
    const narrow = view.w < view.h;
    const side = narrow ? 0 : view.w * 0.22;
    const lift = narrow ? 0.75 : 0;
    const size = narrow ? 0.78 : 1;
    const home = narrow ? { y: 0.35, s: 0.75 } : { y: 0.25, s: 0.86 };
    gsap.set(stage.position, { x: 0, y: home.y });
    gsap.set(stage.rotation, { z: 0 });
    gsap.set(stage.scale, { x: home.s, y: home.s, z: home.s });
    if (still) return;
    timeline = gsap
      .timeline({
        defaults: { duration: 1, ease: 'power1.inOut' },
        scrollTrigger: { trigger: '.story', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
      })
      .to(stage.position, { x: side, y: lift }, 0)
      .to(stage.rotation, { z: narrow ? 0 : 0.2, y: Math.PI * 2 }, 0)
      .to(stage.scale, { x: size, y: size, z: size }, 0)
      .to(sign.material, { opacity: 0, duration: 0.6 }, 0)
      .to(stage.position, { x: -side }, 1)
      .to(stage.rotation, { z: narrow ? 0 : -0.2, y: Math.PI * 4 }, 1);
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = Math.max(4.4 / (2 * half), 2 / (2 * half * camera.aspect));
    camera.updateProjectionMatrix();
    view.h = 2 * half * camera.position.z;
    view.w = view.h * camera.aspect;
    // Fit the sign and backdrop to what the camera sees at their depth.
    const far = (camera.position.z + 1.5) / camera.position.z;
    sign.scale.setScalar(Math.min(view.w * far * 0.92, 7.5));
    sign.position.y = (view.w < view.h ? 1.35 : 1.05) * far; // level with the thin neck, so the name stays readable
    glow.scale.setScalar(Math.max(1, (view.w * 1.8) / 6));
    air.material.uniforms.scale.value = renderer.getPixelRatio() * (h / 120);
    choreograph();
    render();
  }
  new ResizeObserver(resize).observe(canvas);

  // Hover leans the bottle toward the cursor. Dragging turns it all the way round.
  const spin = { x: 0, y: 0 };
  const hover = { x: 0, y: 0 };
  let last: { x: number; y: number } | null = null;
  const story = document.querySelector<HTMLElement>('.story')!;
  const inStory = () => story.getBoundingClientRect().bottom > innerHeight * 0.5;

  const update = (time = 0) => {
    // The solid sections cover the canvas completely, so skip drawing there.
    if (story.getBoundingClientRect().bottom <= 0) return;
    const ease = still ? 1 : 0.12;
    bottle.rotation.y += (spin.y + hover.y - bottle.rotation.y) * ease;
    bottle.rotation.x += (spin.x + hover.x - bottle.rotation.x) * ease;
    air.material.uniforms.time.value = time / 1000;
    render();
  };

  addEventListener('pointermove', (e) => {
    if (last) {
      spin.y += (e.clientX - last.x) * 0.01;
      spin.x = THREE.MathUtils.clamp(spin.x + (e.clientY - last.y) * 0.005, -0.5, 0.5);
      last = { x: e.clientX, y: e.clientY };
    } else if (e.pointerType === 'mouse' && !still) {
      hover.y = (e.clientX / innerWidth - 0.5) * 0.8;
      hover.x = (e.clientY / innerHeight - 0.5) * 0.25;
    }
    if (still) update();
  });
  addEventListener('pointerdown', (e) => {
    if (!inStory() || (e.target as Element).closest('a, button, header, nav')) return;
    if (e.pointerType === 'mouse') e.preventDefault(); // no text selection while dragging
    last = { x: e.clientX, y: e.clientY };
  });
  const release = () => (last = null);
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // Vertical swipes still scroll the page on touch screens.
  story.style.touchAction = 'pan-y';
  story.style.cursor = 'grab';

  render();
  // Free GPU memory when the page is discarded (not when kept for back/forward).
  addEventListener('pagehide', (e) => {
    if (e.persisted) return;
    renderer.setAnimationLoop(null);
    scene.traverse((object) => {
      const { geometry, material } = object as THREE.Mesh;
      geometry?.dispose();
      for (const m of [material].flat()) {
        if (!m) continue;
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      }
    });
    scene.environment?.dispose();
    renderer.dispose();
  });

  if (still) {
    addEventListener('scroll', () => update(), { passive: true });
    return;
  }
  gsap.from(bottle.position, { y: -3.5, duration: 1.4, ease: 'power3.out' }); // one entrance
  // Stop the loop once the story has scrolled away, and restart it on the way back.
  new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? update : null)).observe(story);
}
