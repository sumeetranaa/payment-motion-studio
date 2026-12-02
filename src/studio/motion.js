// The master timeline. `frameAt(recipe, t)` is a pure function: the same
// recipe and time always give the same frame, so play, export and tests agree.
//
// The story, about 2 s at speed 1:
//   0.00  the coin is already on screen (feedback within 100 ms of the tap)
//   0.00–0.14  pull-back: a small anticipation against the direction of travel
//   0.14–0.56  launch: fast, with a speed trail
//   0.56–0.80  hard stop in the middle, small overshoot, settles
//   0.80–1.20  the coin flips; its reverse is an embossed tick
//   1.15–1.55  a ring draws around it, one soft pulse
//
// Times below are base seconds (speed 1); real time t maps to t * speed.
// World units: coin radius = 1; the phone screen is WORLD_H units tall.

export const BASE_DURATION = 2.0;
export const WORLD_H = 6.6;

export const BEATS = [
  { id: 'pull', label: 'Pull back', at: 0 },
  { id: 'launch', label: 'Launch', at: 0.14 },
  { id: 'stop', label: 'Stop', at: 0.56 },
  { id: 'flip', label: 'Flip to tick', at: 0.8 },
  { id: 'ring', label: 'Ring', at: 1.15 },
  { id: 'done', label: 'Done', at: 1.55 },
];

const T = { launch: 0.14, flipA: 0.8, flipB: 1.2, ringA: 1.15, ringB: 1.5, pulseA: 1.3, pulseB: 1.9 };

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
// A decaying wobble that starts at x = 0.
const wobble = (x, amp, freq, decay) => (x <= 0 ? 0 : amp * Math.exp(-decay * x) * Math.sin(freq * x));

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
};

export function durationOf(recipe) {
  return BASE_DURATION / recipe.motion.speed;
}

export function frameAt(recipe, t, { reducedMotion = false } = {}) {
  const b = Math.max(0, t) * recipe.motion.speed;
  const dir = recipe.motion.direction;
  const st = STYLES[recipe.motion.style];
  const start = START[dir];

  // The ring and its one pulse: the "done" signal (no text on the screen).
  const ui = {
    ring: easeInOutCubic(seg(b, T.ringA, T.ringB)),
    pulse: seg(b, T.pulseA, T.pulseB),
  };
  const envRot = -0.6 + 0.9 * easeInOutSine(seg(b, T.flipA, T.pulseB));

  if (reducedMotion) {
    // Calm version: the coin is already in place; it turns to the tick gently.
    const f = easeInOutSine(seg(b, 0.3, 1.0));
    return { pos: [REST.x, REST.y, 0.6], rot: [REST.rotX, 0.3 + (REST.rotY - 0.3) * f, 0], scale: 1, trail: 0, envRot, ui };
  }

  // 1. Pull-back (anticipation): a short move against the direction of travel.
  const pull = Math.sin((Math.PI / 2) * seg(b, 0, T.launch)) * (1 - seg(b, T.launch, T.launch + 0.06));
  // 2. Launch with thrust, 3. hard stop with a damped overshoot past centre.
  const tEnd = T.launch + st.travel;
  const lp = seg(b, T.launch, tEnd);
  const p = thrust(lp);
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
  const speed = thrustSpeed(lp);
  const lean = 0.35 * speed;
  const rotX = flightX + REST.rotX * tiltIn + (dir === 'up' ? -lean : 0);
  const rotY = flightY + 0.3 * tiltIn + (REST.rotY - 0.3) * fl + (dir === 'right' ? lean : 0);
  const rotZ = wobble(b - T.flipB + 0.06, 0.05, 18, 8);

  // Squash on the pull-back, a small swell as the tick lands.
  const squash = 1 - 0.06 * pull;
  const land = 1 + wobble(b - T.flipB + 0.1, 0.05, 14, 7);
  // Starts a little smaller (further away) and grows into place: depth.
  const grow = 0.72 + 0.28 * easeOutCubic(seg(b, 0, tEnd));
  return {
    // Toss arcs towards the viewer mid-flight.
    pos: [px, py, 0.6 + st.lift * Math.sin(Math.PI * lp)],
    rot: [rotX, rotY, rotZ],
    scale: squash * land * grow,
    trail: speed,
    envRot,
    ui,
  };
}

// Keyframes for export: the coin's transform (plus ring and pulse progress)
// sampled at `fps`.
export function keyframes(recipe, fps = 60) {
  const d = durationOf(recipe);
  const n = Math.round(d * fps);
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const frames = [];
  for (let i = 0; i <= n; i++) {
    const f = frameAt(recipe, i / fps);
    frames.push({ t: r4(i / fps), position: f.pos.map(r4), rotation: f.rot.map(r4), scale: r4(f.scale), ring: r4(f.ui.ring), pulse: r4(f.ui.pulse) });
  }
  return frames;
}
