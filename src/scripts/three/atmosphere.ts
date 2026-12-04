import * as THREE from 'three';

// Canvas-painted textures and shaders for the room behind the pint.

/** Gold-leaf signboard lettering, like a painted pub shopfront. */
export function signboard() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 700;
  const g = canvas.getContext('2d')!;
  const gold = g.createLinearGradient(0, 80, 0, 480);
  gold.addColorStop(0, '#fbe3a1');
  gold.addColorStop(0.5, '#d4a443');
  gold.addColorStop(1, '#8a6420');
  g.textAlign = 'center';
  g.font = '520px "IM Fell English SC", Georgia, serif';
  g.fillStyle = '#05100b';
  g.fillText('Chauve', 1036, 452, 1940);
  g.fillStyle = gold;
  g.fillText('Chauve', 1024, 438, 1940);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 700 / 2048),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.05, toneMapped: false }),
  );
}

/** Warm lamp glow. Also gives the clear glass something to refract. */
export function lamp() {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(6, 8),
    new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: { base: { value: new THREE.Color(0x0f2a1f) }, glow: { value: new THREE.Color(0x6b4a1c) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 base, glow; varying vec2 v;
        void main(){
          float d = length((v - .5) * vec2(2.2, 2.));
          gl_FragColor = vec4(mix(base, glow, smoothstep(.85, 0., d) * .8), 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
}

/** Slow rising bubbles of light, animated entirely on the GPU. */
export function bubbles(count = 260) {
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position.set([(Math.random() - 0.5) * 9, Math.random() * 7, (Math.random() - 0.5) * 3 - 0.5], i * 3);
    seed[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 1 } },
    vertexShader: `attribute float seed; uniform float time, scale; varying float a;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + time * (.08 + seed * .22), 7.) - 3.5;
        p.x += sin(time * .6 + seed * 20.) * .08;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = scale * (4. + seed * seed * 26.) / -mv.z;
        gl_Position = projectionMatrix * mv;
        a = .12 + seed * .25;
      }`,
    fragmentShader: `varying float a;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        float ring = smoothstep(1., .8, d) * (.3 + .7 * smoothstep(.3, .85, d));
        gl_FragColor = vec4(1., .82, .45, ring * a);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/** Dark pub counter with a brass edge and the soft shadow of the glass. Its top edge is y = 0. */
export function counter() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#1c100a';
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    // wood grain
    g.globalAlpha = 0.05 + ((i * 37) % 10) / 90;
    g.fillStyle = i % 3 ? '#6b3f1e' : '#000000';
    g.fillRect((i * 331) % 1024, (i * 97) % 512, 120 + ((i * 53) % 420), 1 + (i % 3));
  }
  g.globalAlpha = 1;
  g.fillStyle = '#d4a443';
  g.fillRect(0, 0, 1024, 7);
  const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#000d');
  shade.addColorStop(1, '#0000');
  g.translate(512, 12);
  g.scale(110, 34);
  g.fillStyle = shade;
  g.fillRect(-1, -1, 2, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
}
