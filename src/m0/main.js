// Milestone 0: render one still per art direction.
// URL: index.html?dir=a|b|c   →   window.__pm.ready becomes true after the frame.

import * as THREE from 'three';
import { studioMarkup } from './markup.js';
import { buildEnvironment } from '../lib/environment.js';
import { SurfaceShadows } from '../lib/shadows.js';
import { createCoin } from '../objects/coin.js';
import { mulberry32 } from '../lib/rand.js';
import { makeCanvas } from '../lib/relief.js';

const dir = new URLSearchParams(location.search).get('dir') || 'a';

// Per-direction render settings: environment rig, exposure, shadow colour.
const LOOK = {
  a: { rig: 'paper', exposure: 1.0, shadow: '#3a2c18', contact: 0.55, cast: 0.32, coinFont: 'Instrument Serif' },
  b: { rig: 'vault', exposure: 1.05, shadow: '#000000', contact: 0.9, cast: 0.7, coinFont: 'Archivo' },
  c: { rig: 'counter', exposure: 1.1, shadow: '#04130c', contact: 0.8, cast: 0.5, coinFont: 'Fraunces' },
};

// Felt for the teller's counter: fibres drawn into a tile, then a lamp pool.
function feltTexture() {
  const s = 512;
  const c = makeCanvas(s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1E3B2F';
  ctx.fillRect(0, 0, s, s);
  const rng = mulberry32(11);
  for (let i = 0; i < 9000; i++) {
    const x = rng() * s, y = rng() * s, a = rng() * Math.PI * 2, l = 2 + rng() * 7;
    const light = rng() < 0.5;
    ctx.strokeStyle = light ? `rgba(120,170,140,${0.05 + rng() * 0.08})` : `rgba(5,20,12,${0.08 + rng() * 0.12})`;
    ctx.lineWidth = 0.6 + rng() * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  return c.toDataURL('image/png');
}

async function main() {
  document.body.innerHTML = studioMarkup(dir);
  const look = LOOK[dir];
  if (dir === 'c') {
    document.querySelector('.surface').style.background =
      `radial-gradient(70% 80% at 55% 30%, rgba(255,214,150,.13), rgba(0,0,0,0) 60%), radial-gradient(130% 120% at 40% 40%, rgba(0,0,0,0) 45%, rgba(0,0,0,.45) 100%), url(${feltTexture()}) 0 0 / 256px 256px`;
  }
  await document.fonts.load(`600 100px "${look.coinFont}"`);
  await document.fonts.ready;

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('gl');
  const W = stage.clientWidth, H = stage.clientHeight;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = look.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  // Camera looks straight down -Z at the surface plane z = 0, where the DOM
  // stage lies. worldPerPx converts DOM pixels to world units on that plane.
  const fov = 24;
  const worldH = 5.4;
  const dist = worldH / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 100);
  camera.position.set(0, 0, dist);
  const worldPerPx = worldH / H;
  const toWorld = (px, py) => [(px - W / 2) * worldPerPx, -(py - H / 2) * worldPerPx];

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer, look.rig);

  const coin = createCoin({ metal: 'gold', seed: 7, texSize: 2048, fontFamily: `"${look.coinFont}"`, anisotropy: renderer.capabilities.getMaxAnisotropy() });
  const [cx, cy] = toWorld(W * 0.665, H * 0.34);
  coin.position.set(cx, cy, 1.35);
  coin.scale.setScalar(1.12);
  coin.rotation.set(-0.5, 0.42, 0.2, 'YXZ');
  scene.add(coin);

  const shadows = new SurfaceShadows(renderer, { width: worldH * (W / H), height: worldH }, {
    color: look.shadow,
    contact: { shear: [0, 0], maxHeight: 2.2, falloff: 2.2, blur: 2.2, blurPasses: 3, opacity: look.contact },
    cast: { shear: [0.42, 0.55], maxHeight: 3.4, falloff: 1.4, blur: 2.6, blurPasses: 3, opacity: look.cast },
  });
  scene.add(shadows.mesh);
  shadows.update(scene);
  renderer.render(scene, camera);

  const info = renderer.info.render;
  window.__pm = { ready: true, dir, drawCalls: info.calls, triangles: info.triangles };
}

main().catch((e) => {
  console.error(e);
  window.__pm = { ready: true, error: String(e) };
});
