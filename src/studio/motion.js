// The master timeline. `frameAt(recipe, t)` is a pure function: the same
// recipe and time always give the same pose, so the studio can seek, loop and
// export exact keyframes (and a future GIF/video recorder can step through it).
//
// Times below are in "base seconds" (speed 1). Real time t maps to base time
// t * speed.  World units: coin radius = 1; the phone screen is WORLD_H units tall.

export const BASE_DURATION = 2.6;
export const WORLD_H = 6.6; // world units visible on the phone screen, top to bottom

// Beats shown on the timeline (base seconds).
export const BEATS = [
  { id: 'tap', label: 'Tap', at: 0 },
  { id: 'lift', label: 'Lift', at: 0.18, minor: true },
  { id: 'travel', label: 'Travel', at: 0.34 },
  { id: 'settle', label: 'Settle', at: 1.3 },
  { id: 'shine', label: 'Shine', at: 1.5, minor: true },
  { id: 'sent', label: 'Sent', at: 1.8 },
];

const T = { travel: 0.34, settle: 1.3, sweepA: 1.45, sweepB: 2.1, ringA: 1.8, ringB: 2.2, tickA: 2.08, tickB: 2.36, textA: 2.16, textB: 2.38 };

export const REST = { x: 0, y: 0.62, rotX: -0.24, rotY: 0.3 };
// up: the centre of the Pay button; right: just past the left edge, peeking in.
// (-2.71 on the screen plane; the coin floats 0.6 in front of it, so its
// perspective pushes it outwards by ~3.5%: compensate so centres line up.)
const START = { up: { x: 0, y: -2.62 }, right: { x: -1.85, y: 0.62 } };

// ------------------------------------------------------------------ easing
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const easeOutQuart = (p) => 1 - (1 - p) ** 4;
const easeInOutCubic = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const easeInOutSine = (p) => -(Math.cos(Math.PI * p) - 1) / 2;
const TAU = Math.PI * 2;

// Step response of a damped spring: 0 → 1 with overshoot set by zeta.
// omega = stiffness (rad/s), zeta < 1 overshoots. Heavier moves use lower omega.
function spring(x, omega, zeta) {
  if (x <= 0) return 0;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * x) * (Math.cos(wd * x) + ((zeta * omega) / wd) * Math.sin(wd * x));
}
// A decaying wobble that starts at x = 0.
const wobble = (x, amp, freq, decay) => (x <= 0 ? 0 : amp * Math.exp(-decay * x) * Math.sin(freq * x));

// ------------------------------------------------------------------ styles
// Each style has one signature moment:
//  glide — one unhurried turn (or a full roll when travelling right), soft overshoot
//  flip  — tossed: two flips toward the camera, lands with a small bounce
//  spin  — fast spin that brakes to face-on with a settling wobble
//  pop   — squashes, pops up past size, springs back
const STYLES = {
  glide: { omega: 6.2, zeta: 0.62, rot(p, x, dir) {
    if (dir === 'right') return { x: 0, y: 0, z: -TAU * p };
    return { x: -0.45 * (1 - p), y: TAU * easeOutCubic(Math.min(1, p)), z: 0 };
  } },
  flip: { omega: 9, zeta: 0.36, rot(p, x, dir) {
    const f = 2 * TAU * easeOutQuart(seg(x, 0, 0.85));
    return dir === 'right' ? { x: 0, y: f, z: wobble(x - 0.85, 0.12, 16, 6) } : { x: -f, y: 0, z: wobble(x - 0.85, 0.12, 16, 6) };
  }, lift: 1.4 },
  spin: { omega: 7, zeta: 0.78, rot(p, x) {
    const s = 5 * TAU * easeOutQuart(seg(x, 0, 1.15));
    return { x: wobble(x - 0.95, 0.16, 13, 4.5), y: s, z: wobble(x - 0.95, -0.1, 11, 4.5) };
  } },
  pop: { omega: 11, zeta: 0.42, rot(p, x) {
    return { x: 0, y: 0, z: wobble(x - 0.1, 0.22, 18, 5) };
  }, pop: true },
};

// ------------------------------------------------------------------ frame
export function durationOf(recipe) {
  return BASE_DURATION / recipe.motion.speed;
}

export function frameAt(recipe, t, { reducedMotion = false } = {}) {
  const b = Math.max(0, t) * recipe.motion.speed; // base time
  const dir = recipe.motion.direction;
  const style = STYLES[recipe.motion.style];
  const start = START[dir];

  // Interface beats: short and quick (~0.2–0.4 s), shared by all styles.
  const ui = {
    // The tap itself: the button is pressed at t = 0 and springs back.
    press: 1 - easeOutCubic(seg(b, 0, 0.12)),
    // Bottom to top: the Pay button collapses into a circle the size of the
    // coin's starting size, and the coin grows out of it (a hand-off, not a cut).
    morph: dir === 'up' ? easeInOutCubic(seg(b, 0.04, 0.24)) : 0,
    label: 1 - easeOutCubic(seg(b, 0.02, 0.1)),
    payOut: dir === 'up' ? easeInOutCubic(seg(b, 0.24, 0.4)) : easeInOutCubic(seg(b, 0.06, 0.32)),
    sending: easeOutCubic(seg(b, 0.85, 1.05)) * (1 - easeOutCubic(seg(b, 1.62, 1.8))),
    done: easeOutCubic(seg(b, 2.2, 2.5)),
    ring: easeInOutCubic(seg(b, T.ringA, T.ringB)),
    tick: easeOutCubic(seg(b, T.tickA, T.tickB)),
    sent: easeOutCubic(seg(b, T.textA, T.textB)),
  };
  const envRot = -0.7 + 1.0 * easeInOutSine(seg(b, T.sweepA, T.sweepB));

  if (reducedMotion) {
    // Calm alternative: no travel or spin; the coin settles in place.
    const p = easeOutCubic(seg(b, 0.2, 0.8));
    return { pos: [REST.x, REST.y, 0.6], rot: [REST.rotX, REST.rotY, 0], scale: 0.94 + 0.06 * p, visible: p > 0, envRot, ui };
  }

  // Anticipation: a small dip against the direction of travel before it goes.
  const ant = Math.sin(Math.PI * seg(b, 0.24, T.travel + 0.04)) * (dir === 'up' ? 0.05 : 0.1);
  const x = b - T.travel; // seconds since travel began
  const p = spring(x, style.omega, style.zeta); // 0 → 1 with overshoot

  let px = start.x + (REST.x - start.x) * p;
  let py = start.y + (REST.y - start.y) * p;
  if (dir === 'up') py -= ant; else px -= ant;

  // Toss: lift toward the camera mid-flight.
  const lift = style.lift ? style.lift * Math.sin(Math.PI * seg(x, 0, 0.85)) : 0;
  const pz = 0.6 + lift;

  // Scale: rising from the Pay button the coin grows out of it.
  // 0.22 × the coin = the collapsed Pay circle (58 px on a 390 px phone).
  let scale = dir === 'up' ? 0.235 + 0.765 * easeInOutCubic(seg(b, 0.22, 0.9)) : 1;
  if (style.pop) {
    const squash = Math.sin(Math.PI * seg(b, 0.14, T.travel)) * 0.12;
    const over = wobble(x, 0.16, 9, 4.2);
    scale *= 1 - squash + over;
  }

  const r = style.rot(p, x, dir);
  // Follow-through: rest pose eases in as the move completes.
  const settle = easeOutCubic(seg(b, 0.6, T.settle + 0.2));
  return {
    pos: [px, py, pz],
    rot: [r.x + REST.rotX * settle, r.y + REST.rotY * settle, r.z],
    scale,
    visible: b >= 0.2 || dir === 'right',
    envRot,
    ui,
  };
}

// Keyframes for export: the coin's transform sampled at `fps`.
export function keyframes(recipe, fps = 60) {
  const d = durationOf(recipe);
  const n = Math.round(d * fps);
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const frames = [];
  for (let i = 0; i <= n; i++) {
    const f = frameAt(recipe, i / fps);
    frames.push({ t: r4(i / fps), position: f.pos.map(r4), rotation: f.rot.map(r4), scale: r4(f.scale) });
  }
  return frames;
}
