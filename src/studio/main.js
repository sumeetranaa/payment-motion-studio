// Payment Motion Studio — the app.
// One recipe drives everything. frameAt(recipe, t) gives the pose for any
// time, so play, pause, scrub and export all read the same source.

import * as THREE from 'three';
import { Coin } from '../core/coin.js';
import { buildEnvironment } from '../core/environment.js';
import { SurfaceShadows } from '../core/shadows.js';
import { DEFAULTS, OPTIONS, CURRENCY_SYMBOLS, SCHEMA, SCHEMA_VERSION, clone, readRecipe, cleanSymbol } from './recipe.js';
import { frameAt, durationOf, BEATS, keyframes, WORLD_H } from './motion.js';

const $ = (id) => document.getElementById(id);
const AMOUNT = '1,250';

let recipe = clone(DEFAULTS);
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const motionPref = { reduced: reducedQuery.matches, forceFull: false };
const calm = () => motionPref.reduced && !motionPref.forceFull;
const state = { t: 0, playing: false, holdUntil: 0, last: 0, dirty: true };

// ------------------------------------------------------------------ controls
const COPY = {
  style: {
    glide: ['Glide', 'One turn, soft landing'],
    flip: ['Flip', 'Two flips and a bounce'],
    spin: ['Spin', 'Spins fast, then brakes'],
    pop: ['Pop', 'Squash, pop, spring back'],
  },
  direction: {
    up: ['Bottom to top', '<path d="M10 16V4.5M5.5 9 10 4.5 14.5 9"/>'],
    right: ['Left to right', '<path d="M4 10h11.5M11 5.5l4.5 4.5-4.5 4.5"/>'],
  },
  metal: {
    gold: ['Gold', '#FCEBB0', '#D6A646', '#8C5F16'],
    silver: ['Silver', '#FFFFFF', '#C9C9C6', '#7C7C78'],
    bronze: ['Bronze', '#F3C9A4', '#B87447', '#6B3A1E'],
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

// Small drawn motion glyphs for the four styles: the path each one takes.
const GLYPHS = {
  glide: '<path d="M3 16C9 16 11 4 18 4c4 0 6 3 4 5s-5 0-4-3" /><circle cx="27" cy="10" r="2.2"/>',
  flip: '<path d="M3 16c3-9 7-9 8 0M11 16c2-9 7-9 8 0"/><path d="M19 16h4"/><circle cx="27" cy="16" r="2.2"/>',
  spin: '<path d="M4 10h5M5.5 6.5v7M13 4c-3 3-3 9 0 12M17 5c-2 2.5-2 7.5 0 10M20.5 6.5c-1 2-1 5 0 7"/><circle cx="27" cy="10" r="2.2"/>',
  pop: '<circle cx="16" cy="10" r="3.4"/><path d="M16 2.5v2M16 15.5v2M8.5 10h2M21.5 10h2M10.7 4.7l1.4 1.4M21.3 15.3l-1.4-1.4M10.7 15.3l1.4-1.4M21.3 4.7l-1.4 1.4"/>',
};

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
  $('style').innerHTML = OPTIONS.style.map((v) => radio('style', v, `<svg class="glyph" viewBox="0 0 32 20" aria-hidden="true">${GLYPHS[v]}</svg><b>${COPY.style[v][0]}</b><span>${COPY.style[v][1]}</span>`)).join('');
  $('direction').innerHTML = OPTIONS.direction.map((v) => radio('direction', v, `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true">${COPY.direction[v][1]}</svg>${COPY.direction[v][0]}`)).join('');
  $('metal').innerHTML = OPTIONS.metal.map((v) => {
    const [n, a, b, c] = COPY.metal[v];
    return radio('metal', v, `<span class="chip" style="--a:${a};--b:${b};--c:${c}" aria-hidden="true"></span>${n}`);
  }).join('');
  $('finish').innerHTML = OPTIONS.finish.map((v) => radio('finish', v, COPY.finish[v])).join('');
  $('symbol').insertAdjacentHTML('afterbegin', CURRENCY_SYMBOLS.map((v) => radio('symbol', v, `<span aria-hidden="true">${v}</span>`, COPY.symbol[v])).join(''));
  $('design').innerHTML = OPTIONS.design.map((v) => radio('design', v, `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">${COPY.design[v][1]}</svg>${COPY.design[v][0]}`)).join('');
  $('beats').innerHTML = BEATS.map((b, i) => `<span data-at="${b.at}" class="row${i % 2}">${b.label}</span>`).join('');

  const on = (name, fn) => document.querySelectorAll(`input[name="${name}"]`).forEach((el) => el.addEventListener('change', () => fn(el.value)));
  on('style', (v) => update((r) => (r.motion.style = v)));
  on('direction', (v) => update((r) => (r.motion.direction = v)));
  on('metal', (v) => update((r) => (r.coin.metal = v)));
  on('finish', (v) => update((r) => (r.coin.finish = v)));
  on('design', (v) => update((r) => (r.coin.design = v)));
  on('symbol', (v) => update((r) => (r.coin.symbol = v)));
  $('speed').addEventListener('input', (e) => update((r) => (r.motion.speed = Number(e.target.value)), { restart: false }));
  $('speed').addEventListener('change', () => restart());
  let typing;
  $('initials').addEventListener('input', (e) => {
    const s = cleanSymbol(e.target.value);
    e.target.value = s;
    clearTimeout(typing);
    typing = setTimeout(() => update((r) => (r.coin.symbol = s || CURRENCY_SYMBOLS[0])), 250);
  });
}

function syncControls() {
  const check = (name, v) => document.querySelectorAll(`input[name="${name}"]`).forEach((el) => (el.checked = el.value === v));
  check('style', recipe.motion.style);
  check('direction', recipe.motion.direction);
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
  const cur = CURRENCY_SYMBOLS.includes(recipe.coin.symbol) ? recipe.coin.symbol : '₹';
  $('pay-amount').textContent = $('sent-amount').textContent = cur + AMOUNT;
  $('flat-coin').textContent = recipe.coin.symbol;
  const d = durationOf(recipe);
  for (const el of $('beats').children) el.style.left = `${((Number(el.dataset.at) / recipe.motion.speed) / d) * 100}%`;
}

function update(mutate, { restart: doRestart = true } = {}) {
  mutate(recipe);
  syncControls();
  stage?.setLook(recipe);
  if (doRestart) restart();
  else { state.t = Math.min(state.t, durationOf(recipe)); state.dirty = true; }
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
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer, 'studio');
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const coin = new Coin({ anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), texSize: 1024, font: { serif: { family: 'Fraunces', weight: 600 }, sans: { family: '"Inter Tight"', weight: 700 } } });
  scene.add(coin.group);
  let shadows = null;

  function resize(cssW, cssH, scale) {
    renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * scale));
    renderer.setSize(cssW, cssH, false);
    camera.aspect = cssW / cssH;
    camera.position.set(0, 0, WORLD_H / 2 / Math.tan(THREE.MathUtils.degToRad(12)));
    camera.updateProjectionMatrix();
    if (shadows) scene.remove(shadows.mesh);
    shadows = new SurfaceShadows(renderer, { width: WORLD_H * camera.aspect, height: WORLD_H }, {
      color: '#2b2416',
      contact: { shear: [0, 0], maxHeight: 1.3, falloff: 2.0, blur: 2.5, blurPasses: 3, opacity: 0.2 },
      // fades out with height: a tossed coin does not throw a dark blob onto a lit screen
      cast: { shear: [0.28, 0.42], maxHeight: 2.0, falloff: 1.6, blur: 3, blurPasses: 3, opacity: 0.16 },
    });
    scene.add(shadows.mesh);
  }

  function draw(f) {
    const g = coin.group;
    g.visible = f.visible;
    g.position.set(...f.pos);
    g.rotation.set(f.rot[0], f.rot[1], f.rot[2], 'XYZ');
    g.scale.setScalar(f.scale);
    scene.environmentRotation.set(0, f.envRot, 0);
    shadows.update(scene);
    renderer.render(scene, camera);
  }

  return {
    renderer,
    resize,
    draw,
    setLook: (r) => coin.setLook(r.coin, r.seed),
    info: () => ({ drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures }),
  };
}

// The phone is designed at 390×844 and scaled to fit the stage.
function layoutPhone() {
  const stageEl = document.querySelector('.stage');
  const narrow = matchMedia('(max-width: 900px)').matches;
  const cs = getComputedStyle(stageEl);
  const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  const extra = 40 + 22 + ($('rm-note').hidden ? 0 : 40);
  const header = document.querySelector('.top').offsetHeight;
  // On narrow screens the preview stays pinned above the controls, so it is
  // kept to about half the height: you can see the coin while you change it.
  const availH = narrow ? window.innerHeight * 0.46 : window.innerHeight - header - padY - extra;
  const availW = stageEl.clientWidth - padX;
  const s = Math.max(0.3, Math.min(1.15, availH / 844, availW / 390));
  $('phone-slot').style.setProperty('--s', s.toFixed(4));
  if (stage) {
    const screen = $('screen');
    stage.resize(screen.clientWidth, screen.clientHeight, s);
  }
  state.dirty = true;
}

// ------------------------------------------------------------------ frame
function render() {
  const d = durationOf(recipe);
  const t = Math.min(state.t, d);
  const f = frameAt(recipe, t, { reducedMotion: calm() });
  const u = f.ui;
  // Pay button: pressed at the tap, then (bottom to top) collapses into the
  // circle the coin grows out of; (left to right) slides away.
  const pay = $('pay');
  const inset = 24 + u.morph * ((390 - 22 - 48 - 58) / 2);
  pay.style.left = pay.style.right = `${inset.toFixed(2)}px`;
  pay.style.borderRadius = `${(18 + u.morph * 11).toFixed(2)}px`;
  const up = recipe.motion.direction === 'up';
  // up: the circle shrinks away under the growing coin; right: the button
  // slides down off the screen. Neither fades in place (a half-transparent
  // black button reads as a dead grey slab).
  const shrink = up ? 1 - u.payOut : 1;
  pay.style.transform = `translateY(${(up ? 0 : u.payOut * 110).toFixed(2)}px) scale(${((1 - u.press * 0.04) * shrink).toFixed(4)})`;
  pay.style.background = u.press > 0.01 ? `rgb(${Math.round(17 + u.press * 40)},${Math.round(17 + u.press * 40)},${Math.round(16 + u.press * 38)})` : '';
  pay.style.opacity = u.payOut >= 1 ? '0' : '1';
  pay.firstElementChild.style.opacity = u.label.toFixed(3);
  $('done').style.opacity = u.done.toFixed(3);
  $('done').style.transform = `translateY(${((1 - u.done) * 10).toFixed(2)}px)`;
  $('sending').style.opacity = u.sending.toFixed(3);
  $('sent').style.opacity = u.sent > 0 || u.ring > 0 ? Math.max(Math.min(1, u.ring * 3), 0).toFixed(3) : '0';
  $('sent').querySelector('div').style.opacity = u.sent.toFixed(3);
  $('sent').querySelector('div').style.transform = `translateY(${((1 - u.sent) * 6).toFixed(2)}px)`;
  $('mark-ring').style.strokeDashoffset = (1 - u.ring).toFixed(4);
  $('mark-tick').style.strokeDashoffset = (1 - u.tick).toFixed(4);
  const p = d ? t / d : 0;
  $('scrub').value = Math.round(p * 1000);
  $('scrub').style.setProperty('--p', `${(p * 100).toFixed(2)}%`);
  $('time').textContent = `${t.toFixed(2)} s`;
  if (stage) stage.draw(f);
  state.dirty = false;
}

function setPlaying(on) {
  state.playing = on;
  state.holdUntil = 0;
  $('play').dataset.playing = String(on);
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
}

function restart() {
  state.t = 0;
  setPlaying(true);
  state.dirty = true;
}

function tick(now) {
  const dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 0;
  state.last = now;
  if (state.playing) {
    const d = durationOf(recipe);
    if (state.t < d) {
      state.t = Math.min(d, state.t + dt);
      state.dirty = true;
    } else if (calm()) {
      setPlaying(false); // play once, no loop, when reduced motion is on
    } else if (!state.holdUntil) {
      state.holdUntil = now + 1400; // hold the finished state, then loop
    } else if (now >= state.holdUntil) {
      state.t = 0;
      state.holdUntil = 0;
      state.dirty = true;
    }
  }
  if (state.dirty) render();
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ export / import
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
      space: `Coin radius = 1 unit. Origin at the centre of the phone screen; +x right, +y up, +z towards the viewer. The screen is ${WORLD_H} units tall. Rotation in radians, Euler order XYZ.`,
      frames: keyframes(r, 60),
    },
  };
}

function toast(msg, error = false) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.toggle('error', error);
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function download() {
  const blob = new Blob([JSON.stringify(exportObject(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'payment-motion.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('payment-motion.json downloaded');
}

function applyRecipe(obj) {
  const { recipe: r, error } = readRecipe(obj);
  if (error) return { error };
  recipe = r;
  syncControls();
  stage?.setLook(recipe);
  restart();
  return { ok: true };
}

async function importFile(file) {
  try {
    const res = applyRecipe(JSON.parse(await file.text()));
    toast(res.error || 'Recipe imported', !!res.error);
  } catch {
    toast('That file is not valid JSON.', true);
  }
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
  } catch { /* fonts are optional for the UI; the coin falls back to serif */ }

  stage = createStage();
  if (!stage) {
    $('fallback').hidden = false;
    $('gl').hidden = true;
    document.querySelector('.transport').hidden = true;
  } else {
    stage.setLook(recipe);
  }
  $('rm-note').hidden = !motionPref.reduced;
  layoutPhone();
  window.addEventListener('resize', layoutPhone);

  $('play').addEventListener('click', () => {
    if (!state.playing && state.t >= durationOf(recipe)) state.t = 0;
    setPlaying(!state.playing);
    state.dirty = true;
  });
  $('scrub').addEventListener('input', (e) => {
    setPlaying(false);
    state.t = (Number(e.target.value) / 1000) * durationOf(recipe);
    state.dirty = true;
  });
  $('export').addEventListener('click', download);
  $('import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', (e) => {
    if (e.target.files[0]) importFile(e.target.files[0]);
    e.target.value = '';
  });
  $('rm-toggle').addEventListener('click', () => {
    motionPref.forceFull = !motionPref.forceFull;
    $('rm-toggle').textContent = motionPref.forceFull ? 'Show calm version' : 'Preview full motion';
    restart();
  });
  reducedQuery.addEventListener('change', (e) => {
    motionPref.reduced = e.matches;
    $('rm-note').hidden = !e.matches;
    layoutPhone();
    restart();
  });

  const params = new URLSearchParams(location.search);
  const still = params.has('still'); // capture mode: no autoplay
  setPlaying(!calm() && !still);
  if (calm() || still) state.t = durationOf(recipe); // show the finished state
  render();
  requestAnimationFrame(tick);

  // Test and automation hooks (used by the capture and gate scripts).
  window.__pm = {
    ready: true,
    webgl: !!stage,
    seek(t) { setPlaying(false); state.t = t; render(); },
    duration: () => durationOf(recipe),
    getRecipe: () => clone(recipe),
    setRecipe: (r) => applyRecipe({ schema: SCHEMA, version: SCHEMA_VERSION, ...r }),
    exportObject: () => exportObject(),
    importObject: (o) => applyRecipe(o),
    info: () => (stage ? stage.info() : null),
  };
}

main().catch((e) => {
  console.error(e);
  window.__pm = { ready: true, error: String(e) };
});
