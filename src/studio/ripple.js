// The ripple's look, shared by the studio preview and the Lottie export so
// both draw exactly the same thing. p is 0 → 1 progress of the ripple.
// Two faint rings in the coin's metal colour start just inside the coin's
// edge (hidden behind it) and spread outwards, fading as they go.

const easeOutCubic = (x) => 1 - (1 - x) ** 3;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export const RIPPLE = {
  rings: [{ delay: 0, alpha: 0.5 }, { delay: 0.18, alpha: 0.3 }],
  // scale is relative to the coin's radius
  at(p, n) {
    const ring = this.rings[n];
    const q = clamp01((p - ring.delay) / (1 - ring.delay));
    if (q <= 0 || q >= 1) return { scale: 0.9, opacity: 0, width: 2 };
    return {
      scale: 0.9 + 0.75 * easeOutCubic(q),
      opacity: ring.alpha * Math.min(1, q * 10) * (1 - q) ** 1.6,
      width: 2.2 - 1.2 * q,
    };
  },
};

// Metal colours for the ripple (mid tones of each metal).
export const RIPPLE_COLOR = { gold: '#C79A3E', silver: '#9C9C98', bronze: '#A26C3B' };
