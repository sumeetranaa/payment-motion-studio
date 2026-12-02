// Ripple styles, shared by the studio preview and the Lottie export so both
// draw exactly the same thing. Every ripple is faint, in the coin's metal
// colour, starts behind the coin and plays once.
//
// p is 0 → 1 progress through the style's own duration. Each ring returns
// { scale (× coin radius), opacity, width (stroke px; 0 = filled) }.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOutSine = (x) => Math.sin((x * Math.PI) / 2);
const easeOutCubic = (x) => 1 - (1 - x) ** 3;
const easeOutQuart = (x) => 1 - (1 - x) ** 4;
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));

// Ring definition: delay (share of p), peak alpha, how far it spreads,
// stroke width at start → end (0 = a filled disc), easing.
export const RIPPLE_STYLES = {
  none: { label: 'None', duration: 0, rings: [] },
  // One wide ring, slow and smooth.
  soft: { label: 'Soft', duration: 0.9, rings: [{ delay: 0, alpha: 0.42, spread: 0.95, w0: 2, w1: 0.8, ease: easeOutSine }] },
  // Three thin rings in quick succession, like sonar.
  echo: { label: 'Echo', duration: 0.85, rings: [
    { delay: 0, alpha: 0.4, spread: 0.7, w0: 1.6, w1: 0.8, ease: easeOutCubic },
    { delay: 0.17, alpha: 0.28, spread: 0.7, w0: 1.4, w1: 0.7, ease: easeOutCubic },
    { delay: 0.34, alpha: 0.18, spread: 0.7, w0: 1.2, w1: 0.6, ease: easeOutCubic },
  ] },
  // One quick, sharp ring that snaps out.
  pulse: { label: 'Pulse', duration: 0.5, rings: [{ delay: 0, alpha: 0.55, spread: 0.6, w0: 3.2, w1: 0.6, ease: easeOutExpo }] },
  // A faint filled glow that blooms out and dissolves.
  halo: { label: 'Halo', duration: 0.8, rings: [{ delay: 0, alpha: 0.16, spread: 0.75, w0: 0, w1: 0, ease: easeOutQuart }] },
};

export const RIPPLE_START = 1.1; // base seconds: just as the tick lands

export function rippleRing(style, p, n) {
  const ring = RIPPLE_STYLES[style].rings[n];
  const q = clamp01((p - ring.delay) / (1 - ring.delay));
  if (q <= 0 || q >= 1) return { scale: 0.9, opacity: 0, width: ring.w0 };
  return {
    scale: 0.9 + ring.spread * ring.ease(q),
    opacity: ring.alpha * Math.min(1, q * 10) * (1 - q) ** 1.6,
    width: ring.w0 + (ring.w1 - ring.w0) * q,
  };
}

// Metal colours for the ripple (mid tones of each metal).
export const RIPPLE_COLOR = { gold: '#C79A3E', silver: '#9C9C98', bronze: '#A26C3B' };
