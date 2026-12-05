// Payment Motion Studio — the app.
// One recipe drives everything: frameAt(recipe, t) gives the exact frame for
// any time, so playback, the exported keyframes and the tests all agree.

import * as THREE from 'three';
import { Coin } from '../core/coin.js';
import { buildEnvironment } from '../core/environment.js';
import { SurfaceShadows } from '../core/shadows.js';
import { DEFAULTS, OPTIONS, CURRENCY_SYMBOLS, SCHEMA, SCHEMA_VERSION, clone, readRecipe, cleanSymbol } from './recipe.js';
import { frameAt, durationOf, BEATS, keyframes, WORLD_H, REST, TIME, DEFAULT_CURVE } from './motion.js';
import { RIPPLE_STYLES, RIPPLE_COLOR, rippleRing } from './ripple.js';
import { buildLottie } from './lottie.js';
import { SOUND_STYLES, scheduleSound, soundEvents, renderWav } from './sound.js';
import { showIntroduction } from './intro.js';

const $ = (id) => document.getElementById(id);

let recipe = clone(DEFAULTS);
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const motionPref = { reduced: reducedQuery.matches, forceFull: false };
const calm = () => motionPref.reduced && !motionPref.forceFull;
const state = { t: 0, playing: false, last: 0, raf: 0 };

// ------------------------------------------------------------------ controls
const COPY = {
  direction: {
    up: ['Bottom to top', '<path d="M10 16V4.5M5.5 9 10 4.5 14.5 9"/>'],
    right: ['Left to right', '<path d="M4 10h11.5M11 5.5l4.5 4.5-4.5 4.5"/>'],
  },
  style: {
    dash: ['Dash', 'Straight and fast'],
    spin: ['Spin', 'Spins as it flies'],
    toss: ['Toss', 'Tumbles end over end'],
    bounce: ['Bounce', 'Overshoots, springs back'],
    glide: ['Glide', 'Smooth and calm'],
    custom: ['Custom', 'Your own curve'],
  },
  metal: {
    gold: ['Gold', '#FCEBB0', '#D6A646', '#8C5F16'],
    silver: ['Silver', '#FFFFFF', '#C9C9C6', '#7C7C78'],
    bronze: ['Bronze', '#EFD2A8', '#A9743F', '#5E3A1C'],
  },
  finish: { polished: 'Polished', brushed: 'Brushed', matte: 'Matte', worn: 'Worn' },
  symbol: { '₹': 'Indian rupee', $: 'Dollar', '€': 'Euro', '£': 'Pound', '¥': 'Yen' },
  design: {
    classic: ['Classic', '<circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="14.5" stroke-dasharray="0 2.35" stroke-width="2.2"/><circle cx="20" cy="20" r="12"/>'],
    minimal: ['Minimal', '<circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="13.5" stroke-width="1"/>'],
    guilloche: ['Guilloche', '<circle cx="20" cy="20" r="18"/><path d="' + rosette() + '" stroke-width="1"/><circle cx="20" cy="20" r="7"/>'],
    sunburst: ['Sunburst', '<circle cx="20" cy="20" r="18"/>' + rays()],
  },
};

// Small drawn glyphs: the path each animation takes.
const GLYPHS = {
  dash: '<path d="M3 10h17"/><path d="M3 6.5h8M3 13.5h8" stroke-opacity=".45"/><circle cx="25.5" cy="10" r="3.2"/>',
  spin: '<ellipse cx="7" cy="10" rx="1.4" ry="4.5"/><ellipse cx="15" cy="10" rx="3" ry="4.5"/><circle cx="25.5" cy="10" r="4.5"/>',
  toss: '<path d="M3 16C7 4 15 2 20 9"/><ellipse cx="25.5" cy="11" rx="4.2" ry="2.2"/>',
  bounce: '<path d="M3 10h20c3 0 3-3.5 0-3.5"/><circle cx="17.5" cy="10" r="3.2"/>',
  glide: '<path d="M3 15C9 15 12 5 20 5"/><circle cx="25" cy="5" r="3.2"/>',
  custom: '<path d="M3 17C10 17 9 3 29 3"/><circle cx="9.5" cy="12" r="1.8"/><circle cx="20" cy="3" r="1.8"/>',
};

// Small drawn glyphs for the ripple styles.
// Sound glyphs: a speaker with what it adds (neutral, like the other icons).
const SPEAKER = '<path d="M5 11v6h4l5 4V7l-5 4H5Z" class="s"/>';
const SOUND_GLYPHS = {
  none: SPEAKER + '<path d="m18 11 5 6m0-6-5 6"/>',
  ding: '<path d="M14 5.5a1.2 1.2 0 0 1 1.2 1.2v.6a5.2 5.2 0 0 1 4 5.1v4.1l1.6 2.2H7.2l1.6-2.2v-4.1a5.2 5.2 0 0 1 4-5.1v-.6A1.2 1.2 0 0 1 14 5.5Z" class="s"/><path d="M12.2 21.5a1.9 1.9 0 0 0 3.6 0"/>',
  sparkle: '<path d="M12 5.5c.6 4 2 5.4 6 6-4 .6-5.4 2-6 6-.6-4-2-5.4-6-6 4-.6 5.4-2 6-6Z" class="s"/><path d="M20.5 16.5c.3 1.8.9 2.4 2.7 2.7-1.8.3-2.4.9-2.7 2.7-.3-1.8-.9-2.4-2.7-2.7 1.8-.3 2.4-.9 2.7-2.7Z"/>',
  kalimba: '<path d="M6 21.5h16l-1.5-14h-13Z" class="s"/><path d="M10.5 7.5v7M14 7.5v9M17.5 7.5v7"/>',
  register: '<rect x="5" y="13" width="18" height="8" rx="1.5" class="s"/><path d="M8 13V7h12v6M11 10h6"/>',
  coins: '<ellipse cx="14" cy="19" rx="7" ry="2.6" class="s"/><ellipse cx="14" cy="14.5" rx="7" ry="2.6" class="s"/><ellipse cx="14" cy="10" rx="7" ry="2.6" class="s"/>',
  soft: '<path d="M4 15c2.5 0 2.5-5 5-5s2.5 8 5 8 2.5-8 5-8 2.5 5 5 5"/>',
};

const RIPPLE_GLYPHS = {
  none: '<circle cx="14" cy="14" r="5.5" class="c"/><path d="M5 23 23 5" class="x"/>',
  soft: '<circle cx="14" cy="14" r="5.5" class="c"/><circle cx="14" cy="14" r="11" opacity=".55"/>',
  echo: '<circle cx="14" cy="14" r="5.5" class="c"/><circle cx="14" cy="14" r="8.2" opacity=".7"/><circle cx="14" cy="14" r="10.6" opacity=".45"/><circle cx="14" cy="14" r="12.8" opacity=".25"/>',
  pulse: '<circle cx="14" cy="14" r="5.5" class="c"/><circle cx="14" cy="14" r="9.5" stroke-width="2.4"/>',
  halo: '<circle cx="14" cy="14" r="12" class="h"/><circle cx="14" cy="14" r="5.5" class="c"/>',
};

// ------------------------------------------------------------------ curve editor
// Figma-style custom easing: a cubic bezier with two draggable handles.
// Graph space: x 0..1 → 20..200, y → 190 - 120y (room above and below for
// overshoot and pull-back).
const CURVE_PRESETS = {
  Thrust: [0.08, 0.75, 0.35, 1],
  Smooth: [0.45, 0, 0.2, 1],
  Snappy: [0.2, 1.35, 0.3, 1],
  Gentle: [0.4, 0, 0.6, 1],
};
const gx = (x) => 20 + x * 180, gy = (y) => 190 - y * 120;
const r2 = (v) => Math.round(v * 100) / 100;

function setCurve(c, { replay = false } = {}) {
  recipe.motion.curve = [Math.min(1, Math.max(0, c[0])), Math.min(1.5, Math.max(-0.5, c[1])), Math.min(1, Math.max(0, c[2])), Math.min(1.5, Math.max(-0.5, c[3]))].map(r2);
  syncCurve();
  if (replay) play();
}

function syncCurve() {
  const ed = $('curve-editor');
  if (!ed) return;
  ed.hidden = recipe.motion.style !== 'custom';
  const [x1, y1, x2, y2] = recipe.motion.curve || DEFAULT_CURVE;
  $('curve-path').setAttribute('d', `M20 190 C${gx(x1)} ${gy(y1)} ${gx(x2)} ${gy(y2)} 200 70`);
  for (const [id, x, y, ax, ay] of [['h1', x1, y1, 20, 190], ['h2', x2, y2, 200, 70]]) {
    const h = $(id);
    h.setAttribute('cx', gx(x)); h.setAttribute('cy', gy(y));
    h.setAttribute('aria-valuetext', `x ${x.toFixed(2)}, y ${y.toFixed(2)}`);
    const arm = $(id === 'h1' ? 'arm1' : 'arm2');
    arm.setAttribute('x1', ax); arm.setAttribute('y1', ay); arm.setAttribute('x2', gx(x)); arm.setAttribute('y2', gy(y));
  }
  document.querySelectorAll('#curve-nums input').forEach((inp, i) => { if (document.activeElement !== inp) inp.value = [x1, y1, x2, y2][i].toFixed(2); });
  const key = JSON.stringify([x1, y1, x2, y2]);
  document.querySelectorAll('#curve-presets button').forEach((b) => b.setAttribute('aria-pressed', String(JSON.stringify(CURVE_PRESETS[b.dataset.p]) === key)));
}

function buildCurveEditor() {
  $('curve-presets').innerHTML = Object.keys(CURVE_PRESETS).map((k) => `<button type="button" data-p="${k}" aria-pressed="false">${k}</button>`).join('');
  $('curve-presets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setCurve(CURVE_PRESETS[b.dataset.p], { replay: true }); });
  $('curve-nums').innerHTML = ['x1', 'y1', 'x2', 'y2'].map((n) => `<label>${n}<input type="number" step="0.01" inputmode="decimal" aria-label="Curve ${n}"></label>`).join('');
  document.querySelectorAll('#curve-nums input').forEach((inp, i) => inp.addEventListener('change', () => {
    const c = [...(recipe.motion.curve || DEFAULT_CURVE)];
    const v = parseFloat(inp.value);
    if (Number.isFinite(v)) c[i] = v;
    setCurve(c, { replay: true });
  }));
  const svg = $('curve-svg');
  const toGraph = (e) => {
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    return [(q.x - 20) / 180, (190 - q.y) / 120];
  };
  for (const [id, ix] of [['h1', 0], ['h2', 2]]) {
    const h = $(id);
    h.addEventListener('pointerdown', (e) => {
      h.setPointerCapture(e.pointerId);
      h.classList.add('drag');
      const move = (ev) => {
        const [x, y] = toGraph(ev);
        const c = [...recipe.motion.curve];
        c[ix] = x; c[ix + 1] = y;
        setCurve(c);
        render();
      };
      const up = () => {
        h.classList.remove('drag');
        h.removeEventListener('pointermove', move);
        h.removeEventListener('pointerup', up);
        play();
      };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
    });
    h.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0.05 : 0.01;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
      if (!d) return;
      e.preventDefault();
      const c = [...recipe.motion.curve];
      c[ix] += d[0]; c[ix + 1] += d[1];
      setCurve(c);
      clearTimeout(h.replay);
      h.replay = setTimeout(play, 350);
    });
  }
}

function rosette() {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const r = 11 + 2.6 * Math.sin(8 * a);
    d += (i ? 'L' : 'M') + (20 + Math.sin(a) * r).toFixed(2) + ' ' + (20 - Math.cos(a) * r).toFixed(2);
  }
  return d + 'Z';
}
function rays() {
  let s = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    s += `<path d="M${(20 + Math.sin(a) * 8).toFixed(2)} ${(20 - Math.cos(a) * 8).toFixed(2)}L${(20 + Math.sin(a) * 14.5).toFixed(2)} ${(20 - Math.cos(a) * 14.5).toFixed(2)}" stroke-width="1"/>`;
  }
  return s;
}

function radio(name, value, faceHTML, label) {
  const id = `${name}-${[...value].map((c) => c.codePointAt(0).toString(16)).join('')}`;
  const aria = label ? ` aria-label="${label}"` : '';
  return `<span class="opt"><input type="radio" name="${name}" id="${id}" value="${value}"${aria}><label class="face" for="${id}">${faceHTML}</label></span>`;
}

function buildControls() {
  $('direction').innerHTML = OPTIONS.direction.map((v) => radio('direction', v, `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true">${COPY.direction[v][1]}</svg>${COPY.direction[v][0]}`)).join('');
  $('style').innerHTML = OPTIONS.style.map((v) => radio('style', v, `<svg class="glyph" viewBox="0 0 32 20" aria-hidden="true">${GLYPHS[v]}</svg><b>${COPY.style[v][0]}</b><span class="sr">${COPY.style[v][1]}</span>`)).join('');
  $('sound').innerHTML = OPTIONS.sound.map((v) => radio('sound', v, `<svg class="rglyph sglyph" viewBox="0 0 28 28" aria-hidden="true">${SOUND_GLYPHS[v]}</svg>${SOUND_STYLES[v].label}`)).join('');
  $('ripple').innerHTML = OPTIONS.ripple.map((v) => radio('ripple', v, `<svg class="rglyph" viewBox="0 0 28 28" aria-hidden="true">${RIPPLE_GLYPHS[v]}</svg>${RIPPLE_STYLES[v].label}`)).join('');
  $('metal').innerHTML = OPTIONS.metal.map((v) => {
    const [n, a, b, c] = COPY.metal[v];
    return radio('metal', v, `<span class="chip" style="--a:${a};--b:${b};--c:${c}" aria-hidden="true"></span>${n}`);
  }).join('');
  $('finish').innerHTML = OPTIONS.finish.map((v) => radio('finish', v, COPY.finish[v])).join('');
  $('symbol').insertAdjacentHTML('afterbegin', CURRENCY_SYMBOLS.map((v) => radio('symbol', v, `<span aria-hidden="true">${v}</span>`, COPY.symbol[v])).join(''));
  $('design').innerHTML = OPTIONS.design.map((v) => radio('design', v, `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">${COPY.design[v][1]}</svg>${COPY.design[v][0]}`)).join('');

  const on = (name, fn) => document.querySelectorAll(`input[name="${name}"]`).forEach((el) => el.addEventListener('change', () => fn(el.value)));
  on('direction', (v) => update((r) => (r.motion.direction = v)));
  on('style', (v) => update((r) => (r.motion.style = v)));
  buildCurveEditor();
  on('ripple', (v) => update((r) => (r.motion.ripple = v)));
  on('sound', (v) => update((r) => (r.motion.sound = v)));
  on('metal', (v) => update((r) => (r.coin.metal = v)));
  on('finish', (v) => update((r) => (r.coin.finish = v)));
  on('design', (v) => update((r) => (r.coin.design = v)));
  on('symbol', (v) => update((r) => (r.coin.symbol = v)));
  // Speed: update the number live, replay when the thumb is released.
  $('speed').addEventListener('input', (e) => { recipe.motion.speed = Number(e.target.value); syncControls(); });
  $('speed').addEventListener('change', () => play());
  $('speed').addEventListener('input', () => $('speed').style.setProperty('--p', `${(((+$('speed').value - 0.5) / 1.5) * 100).toFixed(1)}%`));
  let typing;
  $('initials').addEventListener('input', (e) => {
    const s = cleanSymbol(e.target.value);
    e.target.value = s;
    clearTimeout(typing);
    typing = setTimeout(() => update((r) => (r.coin.symbol = s || CURRENCY_SYMBOLS[0])), 300);
  });
}

function syncControls() {
  const check = (name, v) => document.querySelectorAll(`input[name="${name}"]`).forEach((el) => (el.checked = el.value === v));
  check('direction', recipe.motion.direction);
  check('style', recipe.motion.style);
  syncCurve();
  check('ripple', recipe.motion.ripple);
  check('sound', recipe.motion.sound);
  $('export-sound').hidden = recipe.motion.sound === 'none';
  check('metal', recipe.coin.metal);
  check('finish', recipe.coin.finish);
  check('design', recipe.coin.design);
  check('symbol', recipe.coin.symbol);
  const custom = !CURRENCY_SYMBOLS.includes(recipe.coin.symbol);
  $('initials').classList.toggle('on', custom);
  if (custom) $('initials').value = recipe.coin.symbol;
  else if (document.activeElement !== $('initials')) $('initials').value = '';
  $('speed').value = recipe.motion.speed;
  $('speed-out').textContent = `${recipe.motion.speed.toFixed(2)}× · ${durationOf(recipe).toFixed(1)} s`;
  $('speed').style.setProperty('--p', `${(((+$('speed').value - 0.5) / 1.5) * 100).toFixed(1)}%`);
}

// Every change replays the animation so you see it straight away.
function update(mutate) {
  mutate(recipe);
  syncControls();
  // Let the click paint first, then rebuild textures (if needed) and play.
  requestAnimationFrame(() => {
    stage?.setLook(recipe);
    play();
    scheduleWarm();
  });
}

// ------------------------------------------------------------------ 3D stage
let stage = null;

function createStage() {
  const canvas = $('gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer, 'studio');
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const coin = new Coin({
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    texSize: 640, // the coin is drawn ~460 device px wide; 640 keeps it sharp
    font: { serif: { family: 'Fraunces', weight: 600 }, sans: { family: '"Inter Tight"', weight: 700 } },
  });
  scene.add(coin.group);
  let shadows = null;
  const size = { w: 1, h: 1 };
  const v = new THREE.Vector3();

  function resize(cssW, cssH, scale) {
    size.w = cssW;
    size.h = cssH;
    renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * scale));
    renderer.setSize(cssW, cssH, false);
    camera.aspect = cssW / cssH;
    camera.position.set(0, 0, WORLD_H / 2 / Math.tan(THREE.MathUtils.degToRad(12)));
    camera.updateProjectionMatrix();
    if (shadows) scene.remove(shadows.mesh);
    shadows = new SurfaceShadows(renderer, { width: WORLD_H * camera.aspect, height: WORLD_H }, {
      color: '#2b2416',
      contact: { shear: [0, 0], maxHeight: 1.3, falloff: 2.0, blur: 2.5, blurPasses: 2, opacity: 0.18 },
      cast: { shear: [0.28, 0.42], maxHeight: 2.0, falloff: 1.6, blur: 3, blurPasses: 2, opacity: 0.14 },
    });
    scene.add(shadows.mesh);
  }

  // World point → CSS pixels on the (unscaled) phone screen.
  function project(x, y, z) {
    v.set(x, y, z).project(camera);
    return [(v.x + 1) / 2 * size.w, (1 - v.y) / 2 * size.h];
  }

  function pose(f) {
    const g = coin.group;
    g.position.set(...f.pos);
    g.rotation.set(f.rot[0], f.rot[1], f.rot[2], 'XYZ');
    g.scale.setScalar(f.scale);
    coin.showTick(f.tick);
    scene.environmentRotation.set(0, f.envRot, 0);
  }

  // Render frames for export: the coin only (no shadow), transparent
  // background, at a fixed size independent of the on-screen preview.
  // Each frame is cropped to the coin and encoded as an image.
  async function exportFrames(list, { w, h, pr }, onProgress) {
    const prev = { pr: renderer.getPixelRatio(), w: size.w, h: size.h, aspect: camera.aspect };
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    size.w = w; size.h = h;
    if (shadows) shadows.mesh.visible = false;
    const crop = document.createElement('canvas');
    const cctx = crop.getContext('2d');
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      pose(f);
      renderer.render(scene, camera);
      const [cx, cy] = project(...f.pos);
      const [ex] = project(f.pos[0] + f.scale * 1.12, f.pos[1], f.pos[2]);
      const r = Math.abs(ex - cx);
      // crop square around the coin, clamped to the composition
      const x0 = Math.max(0, Math.floor((cx - r) * pr)), y0 = Math.max(0, Math.floor((cy - r) * pr));
      const x1 = Math.min(w * pr, Math.ceil((cx + r) * pr)), y1 = Math.min(h * pr, Math.ceil((cy + r) * pr));
      const cw = Math.max(0, x1 - x0), ch = Math.max(0, y1 - y0);
      if (cw < 2 || ch < 2) { out.push({ url: '', x: 0, y: 0, w: 0, h: 0, scale: pr }); continue; }
      crop.width = cw; crop.height = ch;
      cctx.clearRect(0, 0, cw, ch);
      cctx.drawImage(renderer.domElement, x0, y0, cw, ch, 0, 0, cw, ch);
      let url = crop.toDataURL('image/webp', 0.76);
      if (!url.startsWith('data:image/webp')) url = crop.toDataURL('image/png'); // browsers without WebP encoding
      out.push({ url, x: (x0 + cw / 2) / pr, y: (y0 + ch / 2) / pr, w: cw, h: ch, scale: pr });
      if (onProgress && i % 6 === 0) { onProgress(i / list.length); await new Promise((res) => setTimeout(res, 0)); }
    }
    if (shadows) shadows.mesh.visible = true;
    renderer.setPixelRatio(prev.pr);
    renderer.setSize(prev.w, prev.h, false);
    camera.aspect = prev.aspect;
    camera.updateProjectionMatrix();
    size.w = prev.w; size.h = prev.h;
    return out;
  }

  function draw(f) {
    pose(f);
    shadows.update(scene);
    renderer.render(scene, camera);
  }

  return {
    resize,
    draw,
    project,
    exportFrames,
    setLook: (r) => coin.setLook(r.coin, r.seed),
    warmOne: (list) => coin.warmOne(list),
    info: () => ({ drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, cachedFaces: coin.cache.size }),
  };
}

// The phone is designed at 390×844 and scaled to fit.
let screenPx = { w: 368, h: 822, s: 1 };
function layoutPhone() {
  const stageEl = document.querySelector('.stage');
  const narrow = matchMedia('(max-width: 900px)').matches;
  const cs = getComputedStyle(stageEl);
  const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  const header = document.querySelector('.top').offsetHeight;
  const extra = 56 + 18 + 6 + ($('rm-note').hidden ? 0 : 36); // timeline bar + gap + breathing room
  const availH = narrow ? window.innerHeight * 0.48 : window.innerHeight - header - padY - extra;
  const availW = stageEl.clientWidth - padX;
  const s = Math.max(0.3, Math.min(1.1, availH / 844, availW / 390));
  $('phone-slot').style.setProperty('--s', s.toFixed(4));
  const screen = $('screen');
  screenPx = { w: screen.clientWidth, h: screen.clientHeight, s };
  const trail = $('trail');
  const pr = Math.min(2, (window.devicePixelRatio || 1) * s);
  trail.width = Math.round(screenPx.w * pr);
  trail.height = Math.round(screenPx.h * pr);
  trailCtx = trail.getContext('2d');
  trailCtx.setTransform(pr, 0, 0, pr, 0, 0);
  if (stage) stage.resize(screenPx.w, screenPx.h, s);
  render();
}

// ------------------------------------------------------------------ frame
let trailCtx = null;
const TRAIL_COLOR = { gold: '214,166,70', silver: '170,170,166', bronze: '169,116,63' };

// Speed trail: soft echoes of the coin along its recent path, drawn under it.
function drawTrail(t, f) {
  const ctx = trailCtx;
  if (!ctx) return;
  ctx.clearRect(0, 0, screenPx.w, screenPx.h);
  if (!stage || f.trail < 0.04 || calm()) return;
  const [cx, cy] = stage.project(...f.pos);
  const [ex] = stage.project(f.pos[0] + f.scale, f.pos[1], f.pos[2]);
  const r = Math.abs(ex - cx);
  const rgb = TRAIL_COLOR[recipe.coin.metal];
  ctx.save();
  ctx.filter = `blur(${Math.round(r * 0.12)}px)`;
  for (let k = 10; k >= 1; k--) {
    const g = frameAt(recipe, t - (k * 0.016) / recipe.motion.speed);
    const [x, y] = stage.project(...g.pos);
    const a = Math.min(1, f.trail * 1.6) * 0.28 * (1 - k / 11);
    ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r * (1 - k * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The ripple: drawn on the canvas *under* the coin, so it spreads out from
// behind it. Same look as the exported Lottie (see ripple.js).
function rippleGeometry() {
  const [cx, cy] = stage.project(REST.x, REST.y, 0.6);
  const [ex] = stage.project(REST.x + 1, REST.y, 0.6);
  return { cx, cy, r0: Math.abs(ex - cx) };
}
function drawRipple(ctx, p, metal) {
  const style = recipe.motion.ripple;
  if (!stage || p <= 0 || p >= 1 || !RIPPLE_STYLES[style]) return;
  const { cx, cy, r0 } = rippleGeometry();
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = RIPPLE_COLOR[metal];
  RIPPLE_STYLES[style].rings.forEach((ring, n) => {
    const l = rippleRing(style, p, n);
    if (l.opacity <= 0) return;
    ctx.globalAlpha = l.opacity;
    ctx.beginPath();
    ctx.arc(cx, cy, r0 * l.scale, 0, Math.PI * 2);
    if (ring.w0 > 0) { ctx.lineWidth = l.width; ctx.stroke(); } else ctx.fill();
  });
  ctx.restore();
}

function render() {
  const d = durationOf(recipe);
  const t = Math.min(state.t, d);
  const f = frameAt(recipe, t, { reducedMotion: calm() });
  if (stage) stage.draw(f);
  drawTrail(t, f);
  drawRipple(trailCtx, f.ui.ripple, recipe.coin.metal);
  syncTimeline(t, d);
}

// ------------------------------------------------------------------ timeline
// The bar under the phone: play, pause, replay and scrub. Any time gives the
// same frame (frameAt), so scrubbing simply renders that moment.
const TL_MARKS = [['launch', 'Launch'], ['stop', 'Stop'], ['flip', 'Tick'], ['ripple', 'Ripple']];
function buildTimeline() {
  const total = durationOf({ motion: { speed: 1 } }) / TIME; // base units of the whole animation
  $('tl-marks').innerHTML = TL_MARKS.map(([id, label]) => {
    const b = BEATS.find((x) => x.id === id);
    return `<span style="left:${((b.at / total) * 100).toFixed(2)}%"><i></i>${label}</span>`;
  }).join('');
}
function syncTimeline(t, d) {
  const p = d > 0 ? Math.max(0, Math.min(1, t / d)) : 0;
  if (document.activeElement !== $('scrub') || state.playing) $('scrub').value = Math.round(p * 1000);
  $('scrub').style.setProperty('--p', `${(p * 100).toFixed(2)}%`);
  $('tl-time').textContent = `${Math.max(0, t).toFixed(1)} / ${d.toFixed(1)} s`;
  const mode = state.playing ? 'pause' : p >= 0.999 ? 'replay' : 'play';
  $('play').dataset.mode = mode;
  $('play-label').textContent = { pause: 'Pause', replay: 'Replay', play: 'Play' }[mode];
}
function pause() {
  cancelAnimationFrame(state.raf);
  stopSound();
  stop();
  render();
}
function resume() {
  cancelAnimationFrame(state.raf);
  state.last = 0;
  state.playing = true;
  $('play').setAttribute('aria-pressed', 'true');
  state.raf = requestAnimationFrame(tick);
}

// Render only while playing: nothing runs (and no battery is used) at rest.
function tick(now) {
  // Real elapsed time (capped only for long gaps such as a hidden tab), so the
  // animation always takes the duration you set, even if a frame is late.
  const dt = state.last ? Math.min(0.25, (now - state.last) / 1000) : 0;
  state.last = now;
  const d = durationOf(recipe);
  state.t = Math.min(d, state.t + dt);
  render();
  if (state.t < d) state.raf = requestAnimationFrame(tick);
  else stop();
}

// ------------------------------------------------------------------ section notes
const INFO = {
  motion: ['Motion', `<p>How the coin travels onto the screen before it turns to show the tick.</p>
    <h4>Direction</h4><p>Where the coin comes from: up from the bottom of the screen, or in from the left.</p>
    <h4>Animation</h4><p><b>Dash</b> flies straight and fast. <b>Spin</b> turns as it flies. <b>Toss</b> tumbles end over end. <b>Bounce</b> overshoots and springs back. <b>Glide</b> eases in and out with a half turn, smooth and calm. <b>Custom</b> follows your own speed curve: drag the two handles, pick a preset or type the numbers.</p>
    <h4>Speed</h4><p>Faster or slower overall. The length of the whole animation is shown beside it, and it is the length that is exported.</p>`],
  ripple: ['Ripple', '<p>What spreads out from the coin once it lands. <b>None</b> turns it off; <b>Soft</b>, <b>Echo</b>, <b>Pulse</b> and <b>Halo</b> are different styles. Each change replays, so you can compare them straight away.</p>'],
  sound: ['Sound', '<p>A short sound timed to the motion. Sound is off by default. <b>Ding</b> is a warm two-note bell. <b>Sparkle</b> is a quick rising run of glassy notes. <b>Kalimba</b> is two soft plucked notes. <b>Register</b> is a coin clink and a bright bell, like a till. <b>Coins</b> is a little cascade of coins. <b>Soft</b> is a gentle chord with almost no attack.</p><p>Export sound downloads it as a WAV file that matches the JSON.</p>'],
  coin: ['Coin', `<h4>Metal</h4><p>Gold, silver or bronze.</p><h4>Finish</h4><p>How the surface catches light: polished, brushed, matte or worn.</p>
    <h4>Symbol</h4><p>The currency symbol on the face, or your own initials (up to three characters).</p><h4>Design</h4><p>The pattern around the symbol: classic, minimal, guilloche or sunburst.</p>`],
};
let openInfo = null, infoReturn = null;
function showInfo(btn) {
  const key = btn.dataset.info;
  if (openInfo === key) return closeInfo();
  closeInfo(false);
  openInfo = key; infoReturn = btn; btn.setAttribute('aria-expanded', 'true');
  const [title, body] = INFO[key];
  $('info').innerHTML = `<div class="info-head"><h3>${title}</h3><button type="button" id="info-close" aria-label="Close"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m2.5 2.5 5 5m0-5-5 5"/></svg></button></div>${body}`;
  $('info').hidden = false;
  placeInfo();
  $('info').focus({ preventScroll: true });
}
function placeInfo() {
  const pop = $('info'), btn = infoReturn;
  if (!btn) return;
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  const narrow = innerWidth <= 900;
  const panelLeft = document.querySelector('.panel').getBoundingClientRect().left;
  const left = narrow ? Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) : Math.max(12, panelLeft - w - 8);
  let top = narrow ? (r.bottom + 8 + h > innerHeight - 12 ? r.top - h - 8 : r.bottom + 8) : r.top - 8;
  top = Math.max(12, Math.min(top, innerHeight - h - 12));
  pop.style.left = `${left}px`; pop.style.top = `${top}px`;
}
function closeInfo(restore = true) {
  if (!openInfo) return;
  $('info').hidden = true;
  infoReturn?.setAttribute('aria-expanded', 'false');
  if (restore) infoReturn?.focus();
  openInfo = null; infoReturn = null;
}

// ------------------------------------------------------------------ audio
// Browsers only allow sound after a click or key press, so the audio context
// is created on the first gesture. Each playback stops the previous sounds
// and schedules new ones on the audio clock, with the animation starting at
// the same instant.
let audio = null;
let liveNodes = [];
function ensureAudio() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio = new AC();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}
function stopSound() {
  for (const n of liveNodes) {
    try { if (n.stop) n.stop(); } catch { /* already stopped */ }
    try { n.disconnect(); } catch { /* already disconnected */ }
  }
  liveNodes = [];
}
let playId = 0;

async function play() {
  const id = ++playId;
  stopSound();
  if (audio && audio.state !== 'running') { try { await audio.resume(); } catch { /* stays silent */ } }
  if (id !== playId) return; // a newer play() started meanwhile
  cancelAnimationFrame(state.raf);
  const lead = 0.05; // tiny head start so the first sound is not clipped
  state.t = 0;
  if (audio && audio.state === 'running' && recipe.motion.sound !== 'none') {
    liveNodes = scheduleSound(audio, audio.destination, recipe, audio.currentTime + lead, { reducedMotion: calm() });
    state.t = -lead;
  }
  state.last = 0;
  state.playing = true;
  $('play').setAttribute('aria-pressed', 'true');
  state.raf = requestAnimationFrame(tick);
}

function stop() {
  state.playing = false;
  $('play').setAttribute('aria-pressed', 'false');
  syncTimeline(Math.min(state.t, durationOf(recipe)), durationOf(recipe));
}

// While idle (never during playback), pre-build the coin faces the person is
// most likely to pick next: every design and every finish for the current
// coin. One face per slot, so the page never stalls for long.
let warmTimer = 0;
function scheduleWarm() {
  clearTimeout(warmTimer);
  warmTimer = setTimeout(function step() {
    if (!stage) return;
    if (state.playing) { warmTimer = setTimeout(step, 400); return; }
    const c = recipe.coin, seed = recipe.seed;
    const list = [];
    for (const design of OPTIONS.design) list.push([c.finish, design, c.symbol, seed], [c.finish, design, '\u2713', seed + 1]);
    for (const finish of OPTIONS.finish) list.push([finish, c.design, c.symbol, seed], [finish, c.design, '\u2713', seed + 1]);
    if (stage.warmOne(list)) warmTimer = setTimeout(step, 120);
  }, 600);
}

// ------------------------------------------------------------------ export
export function exportObject(r = recipe) {
  const speed = r.motion.speed;
  return {
    schema: SCHEMA,
    version: SCHEMA_VERSION,
    motion: { ...r.motion },
    coin: { ...r.coin },
    seed: r.seed,
    timeline: {
      durationMs: Math.round(durationOf(r) * 1000),
      beats: BEATS.map((b) => ({ id: b.id, label: b.label, atMs: Math.round((b.at / speed) * 1000) })),
    },
    keyframes: {
      fps: 60,
      space: `Coin radius = 1 unit. Origin at the centre of the phone screen; +x right, +y up, +z towards the viewer. The screen is ${WORLD_H} units tall. Rotation in radians, Euler order XYZ; the coin's back face carries the tick (visible when rotation y is near π; the resting pose adds a small tilt). ring and pulse are 0–1 progress of the success ring around the coin.`,
      frames: keyframes(r, 60),
    },
  };
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
}

// Build the Lottie animation for the current recipe.
const EXPORT = { fps: 30, w: 368, h: 822, pr: 2 };
async function exportLottie(onProgress) {
  const d = durationOf(recipe);
  const n = Math.round(d * EXPORT.fps);
  const list = [];
  for (let i = 0; i < n; i++) list.push(frameAt(recipe, i / EXPORT.fps));
  const frames = await stage.exportFrames(list, EXPORT, onProgress);
  render(); // restore the on-screen frame
  // ripple geometry in composition coordinates (the composition is the phone screen)
  const sx = EXPORT.w / screenPx.w;
  const g = rippleGeometry();
  const ripple = recipe.motion.ripple === 'none' ? null : {
    style: recipe.motion.ripple,
    cx: g.cx * sx, cy: g.cy * sx, r0: g.r0 * sx, color: RIPPLE_COLOR[recipe.coin.metal],
    values: list.map((f) => f.ui.ripple),
  };
  const markers = BEATS.map((b) => ({ frame: Math.round(((b.at * TIME) / recipe.motion.speed) * EXPORT.fps), label: b.label }));
  return buildLottie({ width: EXPORT.w, height: EXPORT.h, fps: EXPORT.fps, frames, ripple, markers, name: `Payment motion — ${recipe.motion.style}, ${recipe.motion.direction === 'up' ? 'bottom to top' : 'left to right'}` });
}

// Reference image for the export test: one frame of the composition drawn the
// same way (coin crop + ripple) but straight from the renderer, at 1×.
async function referenceFrame(t) {
  const f = frameAt(recipe, t);
  // same 2× render as the export, scaled down the way a player draws it
  const [c] = await stage.exportFrames([f], EXPORT);
  render();
  const cv = document.createElement('canvas');
  cv.width = EXPORT.w; cv.height = EXPORT.h;
  const ctx = cv.getContext('2d');
  const sx = EXPORT.w / screenPx.w;
  if (recipe.motion.ripple !== 'none' && f.ui.ripple > 0) {
    ctx.save(); ctx.scale(sx, sx); drawRipple(ctx, f.ui.ripple, recipe.coin.metal); ctx.restore();
  }
  if (c.w) {
    const img = new Image();
    img.src = c.url;
    await img.decode();
    const w = c.w / c.scale, h = c.h / c.scale;
    ctx.drawImage(img, c.x - w / 2, c.y - h / 2, w, h);
  }
  return cv.toDataURL('image/png');
}

let exporting = false;
async function downloadSound() {
  if (recipe.motion.sound === 'none') return;
  const btn = $('export-sound');
  btn.setAttribute('aria-busy', 'true');
  try {
    const { wav } = await renderWav(recipe);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(wav);
    a.download = 'payment-motion.wav';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`payment-motion.wav downloaded · ${Math.round(wav.size / 1024)} KB · ${durationOf(recipe).toFixed(1)} s, matches the JSON`);
  } finally {
    btn.removeAttribute('aria-busy');
  }
}

async function download() {
  if (exporting || !stage) return;
  exporting = true;
  const btn = $('export');
  const label = btn.lastChild;
  const original = label.textContent;
  btn.setAttribute('aria-busy', 'true');
  try {
    const lottie = await exportLottie((p) => { label.textContent = `Preparing ${Math.round(p * 100)}%`; });
    const text = JSON.stringify(lottie);
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'payment-motion.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`payment-motion.json downloaded · ${(blob.size / 1048576).toFixed(1)} MB`);
  } finally {
    label.textContent = original;
    btn.removeAttribute('aria-busy');
    exporting = false;
  }
}

function applyRecipe(obj) {
  const { recipe: r, error } = readRecipe(obj);
  if (error) return { error };
  recipe = r;
  syncControls();
  stage?.setLook(recipe);
  return { ok: true };
}

// ------------------------------------------------------------------ boot
async function main() {
  buildControls();
  syncControls();
  try {
    await Promise.all([
      document.fonts.load('600 64px Fraunces', '₹$€£¥ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'),
      document.fonts.load('700 64px "Inter Tight"', '₹$€£¥ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'),
    ]);
  } catch { /* the coin falls back to a system serif */ }

  stage = createStage();
  if (!stage) {
    $('fallback').hidden = false;
    $('gl').hidden = true;
    $('play').hidden = true;
  } else {
    stage.setLook(recipe);
  }
  $('rm-note').hidden = !motionPref.reduced;
  layoutPhone();
  // The header mark is a still of this very coin, lit by the same scene.
  if (stage) {
    const f = frameAt(recipe, 1.05);
    stage.draw(f);
    const canvas = $('brand-coin'), ctx = canvas.getContext('2d');
    if (ctx) {
      const [cx, cy] = stage.project(...f.pos);
      const [edge] = stage.project(f.pos[0] + f.scale * 1.3, f.pos[1], f.pos[2]);
      const radius = Math.abs(edge - cx), ratio = $('gl').width / screenPx.w;
      ctx.drawImage($('gl'), (cx - radius) * ratio, (cy - radius) * ratio, radius * 2 * ratio, radius * 2 * ratio, 0, 0, canvas.width, canvas.height);
      canvas.hidden = false;
      canvas.previousElementSibling.hidden = true;
      // The tab and saved-to-home-screen mark use this exact rendered coin.
      const icon = canvas.toDataURL('image/png');
      document.querySelector('link[rel="icon"]').href = icon;
      document.querySelector('link[rel="apple-touch-icon"]').href = icon;
    }
    render();
  }
  window.addEventListener('resize', layoutPhone);

  buildTimeline();
  $('play').addEventListener('click', () => {
    const d = durationOf(recipe);
    if (state.playing) pause();
    else if (state.t >= d - 0.001 || state.t <= 0) play(); // from the start, with sound
    else resume(); // carry on from where it was paused or scrubbed (no sound mid-way)
  });
  $('scrub').addEventListener('input', () => {
    if (state.playing) { cancelAnimationFrame(state.raf); stopSound(); stop(); }
    state.t = (+$('scrub').value / 1000) * durationOf(recipe);
    render();
  });
  // section notes
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.info');
    if (b) { showInfo(b); return; }
    if (e.target.closest('#info-close')) { closeInfo(); return; }
    if (!e.target.closest('#info')) closeInfo(false);
  });
  $('info').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInfo(); });
  document.querySelector('.panel').addEventListener('scroll', () => { if (openInfo) placeInfo(); }, { passive: true });
  $('theme').addEventListener('click', () => {
    const dark = !$('screen').classList.contains('dark');
    $('screen').classList.toggle('dark', dark);
    $('theme').setAttribute('aria-pressed', String(dark));
    $('theme').setAttribute('aria-label', dark ? 'Switch the phone to light' : 'Switch the phone to dark');
  });
  $('export').addEventListener('click', download);
  $('export-sound').addEventListener('click', downloadSound);
  // create the audio context on the first gesture anywhere on the page
  const unlock = () => { ensureAudio(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  $('rm-toggle').addEventListener('click', () => {
    motionPref.forceFull = !motionPref.forceFull;
    $('rm-toggle').textContent = motionPref.forceFull ? 'Show calm version' : 'Show full motion';
    play();
  });
  reducedQuery.addEventListener('change', (e) => {
    motionPref.reduced = e.matches;
    $('rm-note').hidden = !e.matches;
    layoutPhone();
  });

  await showIntroduction({
    stage, sourceCanvas: $('gl'), trailCanvas: $('trail'), duration: durationOf(recipe),
    renderFrame: (t) => { state.t = t; render(); },
    restore: () => { state.t = 0; layoutPhone(); }, reduced: motionPref.reduced,
  });
  const still = new URLSearchParams(location.search).has('still'); // capture mode
  if (still) { state.t = durationOf(recipe); render(); }
  else { play(); scheduleWarm(); }

  // Hooks for the capture and gate scripts.
  window.__pm = {
    ready: true,
    webgl: !!stage,
    seek(t) { cancelAnimationFrame(state.raf); stop(); state.t = t; render(); },
    play,
    isPlaying: () => state.playing,
    duration: () => durationOf(recipe),
    getRecipe: () => clone(recipe),
    setRecipe: (r) => applyRecipe({ schema: SCHEMA, version: SCHEMA_VERSION, ...r }),
    exportObject: () => exportObject(),
    exportLottie: () => exportLottie(),
    wav: async () => (await renderWav(recipe)).wav,
    soundEvents: () => soundEvents(recipe),
    // Render the sound offline and report, for each event, where the audio
    // actually peaks (used by the sound gate).
    async soundReport() {
      const { wav, buffer } = await renderWav(recipe);
      const data = buffer.getChannelData(0), rate = buffer.sampleRate;
      const peakNear = (at, win = 0.08) => {
        let best = 0, bestI = 0;
        for (let i = Math.max(0, Math.floor((at - 0.01) * rate)); i < Math.min(data.length, (at + win) * rate); i++) {
          const v = Math.abs(data[i]);
          if (v > best) { best = v; bestI = i; }
        }
        // onset: the first moment the sound reaches half its peak (what the
        // ear syncs to); the peak itself can come later for shimmering tones
        let onset = bestI;
        for (let i = Math.max(0, Math.floor((at - 0.01) * rate)); i <= bestI; i++) if (Math.abs(data[i]) >= best * 0.5) { onset = i; break; }
        return { peak: best, peakAt: bestI / rate, onsetAt: onset / rate };
      };
      let sum = 0, zc = 0, loud = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i] * data[i];
        // brightness: zero crossings, counted only where there is sound
        if (Math.abs(data[i]) > 0.002) { loud++; if (i && (data[i] >= 0) !== (data[i - 1] >= 0)) zc++; }
      }
      const evs = soundEvents(recipe);
      return { duration: buffer.duration, bytes: wav.size, rms: Math.sqrt(sum / data.length), zcr: zc / Math.max(1, loud), events: evs.map((e) => ({ ...e, ...(e.type === 'whoosh' ? {} : peakNear(e.at)) })) };
    },
    referenceFrame: (t) => referenceFrame(t),
    importObject: (o) => applyRecipe(o),
    info: () => (stage ? stage.info() : null),
  };
}

main().catch((e) => {
  document.documentElement.classList.remove('intro-active');
  console.error(e);
  window.__pm = { ready: true, error: String(e) };
});
