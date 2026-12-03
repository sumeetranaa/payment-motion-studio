// The master timeline. `frameAt(recipe, t)` is a pure function: the same
// recipe and time always give the same frame, so play, export and tests agree.
//
// The story (base timings below; at the default speed 1× everything is
// stretched by TIME = 1.5, so the whole animation takes 3 s):
//   0.00  the coin is already on screen (feedback within 100 ms of the tap)
//   0.00–0.14  pull-back: a small anticipation against the direction of travel
//   0.14–0.56  launch: fast, with a speed trail
//   0.56–0.80  hard stop in the middle, small overshoot, settles
//   0.80–1.20  the coin flips; only now is its reverse an embossed tick
//              (in flight, both faces show the currency)
//   1.10–2.00  ripple (style chosen in the studio: none, soft, echo, pulse,
//              halo) in the coin's metal colour, from behind the coin, once
//
// Times below are base seconds (speed 1); real time t maps to t * speed.
// World units: coin radius = 1; the phone screen is WORLD_H units tall.

import { RIPPLE_STYLES, RIPPLE_START } from './ripple.js';

export const BASE_DURATION = 2.0;
export const DEFAULT_CURVE = [0.08, 0.75, 0.35, 1];
export const TIME = 1.5; // base → real seconds at 1×: 3 s by default
export const WORLD_H = 6.6;

export const BEATS = [
  { id: 'pull', label: 'Pull back', at: 0 },
  { id: 'launch', label: 'Launch', at: 0.14 },
  { id: 'stop', label: 'Stop', at: 0.56 },
  { id: 'flip', label: 'Flip to tick', at: 0.8 },
  { id: 'ripple', label: 'Ripple', at: 1.1 },
  { id: 'done', label: 'Done', at: 1.55 },
];

export const T = { launch: 0.14, flipA: 0.8, flipB: 1.2 };

// Resting pose: centre, a slight tilt so the light reads the relief. The
// resting face is the coin's reverse (the tick), hence the extra half turn.
export const REST = { x: 0, y: 0.25, rotX: -0.22, rotY: Math.PI + 0.3 };
const START = { up: { x: 0, y: -2.55 }, right: { x: -1.75, y: 0.25 } };

// ------------------------------------------------------------------ easing
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const easeInOutCubic = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const easeInOutSine = (p) => -(Math.cos(Math.PI * p) - 1) / 2;
const easeOutBack = (p, s = 1.6) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
const TAU = Math.PI * 2;

// Thrust: an exponential launch curve. Very fast out of the blocks, most of
// the distance covered in the first third, then a hard brake.
function thrust(p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return (1 - Math.exp(-6 * p)) / (1 - Math.exp(-6));
}
// Normalised speed of the thrust curve (1 = peak, at launch).
function thrustSpeed(p) {
  if (p <= 0 || p >= 1) return 0;
  return Math.exp(-6 * p);
}
// Cubic bezier easing, defined like CSS cubic-bezier(x1, y1, x2, y2):
// returns y for a given x by solving the curve's x(t) with Newton steps and
// a bisection fallback. y may leave 0..1 (overshoot or pull-back).
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      const d = dx(t);
      if (Math.abs(e) < 1e-6) return sy(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

// A decaying wobble that starts at x = 0 and ends cleanly once it is too
// small to see (so the coin comes fully to rest and held frames are identical).
const wobble = (x, amp, freq, decay) => {
  if (x <= 0) return 0;
  const e = Math.exp(-decay * x);
  return e < 0.004 ? 0 : amp * e * Math.sin(freq * x);
};

// ------------------------------------------------------------------ styles
// Each style shapes the flight; all of them stop hard and flip to the tick.
//  dash   — straight, flat launch; the cleanest
//  spin   — spins on its axis while it flies, brakes into the flip
//  toss   — tumbles end over end, lands face-on
//  bounce — overshoots the centre and springs back
const STYLES = {
  dash: { travel: 0.42, overshoot: 0.1, spinY: 0, tumbleX: 0, lift: 0 },
  spin: { travel: 0.5, overshoot: 0.05, spinY: 4, tumbleX: 0, lift: 0, steady: true },
  toss: { travel: 0.56, overshoot: 0.05, spinY: 0, tumbleX: 2, lift: 1.6 },
  bounce: { travel: 0.36, overshoot: 0.45, spinY: 0, tumbleX: 0, lift: 0 },
  // glide — eases in and out with a half turn and a gentle rise: the calm one
  glide: { travel: 0.6, overshoot: 0, spinY: 0.5, tumbleX: 0, lift: 0.45, smooth: true },
  // custom — the travel follows the person's own bezier curve
  custom: { travel: 0.5, overshoot: 0, spinY: 0, tumbleX: 0, lift: 0, custom: true },
};

export function durationOf(recipe) {
  return (BASE_DURATION * TIME) / recipe.motion.speed;
}

export function frameAt(recipe, t, { reducedMotion = false } = {}) {
  const b = (Math.max(0, t) * recipe.motion.speed) / TIME;
  const dir = recipe.motion.direction;
  const st = STYLES[recipe.motion.style];
  const start = START[dir];

  // The ripple: 0 → 1 progress through the chosen style's own duration.
  const rs = RIPPLE_STYLES[recipe.motion.ripple] || RIPPLE_STYLES.none;
  const ui = {
    ripple: rs.duration ? seg(b, RIPPLE_START, RIPPLE_START + rs.duration) : 0,
  };
  // The light sweeps across the face during the flip and stops once the coin
  // has settled, so the held end frames are identical (smaller exports).
  const envRot = -0.6 + 0.9 * easeInOutSine(seg(b, T.flipA, T.flipB + 0.25));

  if (reducedMotion) {
    // Calm version: the coin is already in place; it turns to the tick gently.
    const f = easeInOutSine(seg(b, 0.3, 1.0));
    return { pos: [REST.x, REST.y, 0.6], rot: [REST.rotX, 0.3 + (REST.rotY - 0.3) * f, 0], scale: 1, trail: 0, travel: 1, tick: b >= 0.3, envRot, ui };
  }

  // 1. Pull-back (anticipation): a short move against the direction of travel.
  const pull = Math.sin((Math.PI / 2) * seg(b, 0, T.launch)) * (1 - seg(b, T.launch, T.launch + 0.06));
  // 2. Launch with thrust, 3. hard stop with a damped overshoot past centre.
  const tEnd = T.launch + st.travel;
  const lp = seg(b, T.launch, tEnd);
  const curve = st.custom ? cubicBezier(...(recipe.motion.curve || DEFAULT_CURVE)) : st.smooth ? easeInOutCubic : null;
  const p = curve ? curve(lp) : thrust(lp);
  const over = wobble(b - tEnd + 0.04, st.overshoot, 15, 9);
  const k = p + over;

  const vec = dir === 'up' ? [0, 1] : [1, 0];
  const px = start.x + (REST.x - start.x) * k - vec[0] * pull * 0.22;
  const py = start.y + (REST.y - start.y) * k - vec[1] * pull * 0.22;

  // Rotation in flight (style), then the flip to the tick face.
  const fl = easeOutBack(seg(b, T.flipA, T.flipB), 1.2); // overshoots slightly, settles
  // Spin turns at a steady rate right up to the stop (visible all the way);
  // the others ease their rotation out with the travel.
  const spinP = st.steady ? lp : easeOutCubic(p);
  const flightY = st.spinY * TAU * spinP;
  const flightX = st.tumbleX * TAU * easeOutCubic(lp);
  const tiltIn = easeOutCubic(seg(b, tEnd - 0.05, T.flipA));
  // Leaning into the move while it is fast.
  // Normalised speed (drives the trail and the lean): the slope of the curve.
  const speed = curve ? (lp > 0 && lp < 1 ? Math.min(1, Math.abs(curve(Math.min(1, lp + 0.02)) - curve(lp)) / 0.02 / 3) : 0) : thrustSpeed(lp);
  const lean = 0.35 * speed;
  const rotX = flightX + REST.rotX * tiltIn + (dir === 'up' ? -lean : 0);
  const rotY = flightY + 0.3 * tiltIn + (REST.rotY - 0.3) * fl + (dir === 'right' ? lean : 0);
  const rotZ = wobble(b - T.flipB + 0.06, 0.05, 18, 12);

  // Squash on the pull-back, a small swell as the tick lands.
  const squash = 1 - 0.06 * pull;
  const land = 1 + wobble(b - T.flipB + 0.1, 0.05, 14, 11);
  // Starts a little smaller (further away) and grows into place: depth.
  const grow = 0.72 + 0.28 * easeOutCubic(seg(b, 0, tEnd));
  return {
    // Toss arcs towards the viewer mid-flight.
    pos: [px, py, 0.6 + st.lift * Math.sin(Math.PI * lp)],
    rot: [rotX, rotY, rotZ],
    scale: squash * land * grow,
    trail: speed,
    // 0 → 1 along the path (can pass 1 on an overshoot); used by the sound
    travel: k,
    // The reverse shows the tick only from the final flip on; in flight both
    // faces carry the currency (the reverse is hidden until the flip starts).
    tick: b >= T.flipA,
    envRot,
    ui,
  };
}

// Keyframes: the coin's transform (plus ripple progress)
// sampled at `fps`.
export function keyframes(recipe, fps = 60) {
  const d = durationOf(recipe);
  const n = Math.round(d * fps);
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const frames = [];
  for (let i = 0; i <= n; i++) {
    const f = frameAt(recipe, i / fps);
    frames.push({ t: r4(i / fps), position: f.pos.map(r4), rotation: f.rot.map(r4), scale: r4(f.scale), ripple: r4(f.ui.ripple) });
  }
  return frames;
}
