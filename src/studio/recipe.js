// The recipe: every setting that defines an animation. Exported as JSON and
// accepted back by Import; the same recipe always gives the same frames.

export const SCHEMA = 'payment-motion-studio/recipe';
export const SCHEMA_VERSION = 1;

export const CURRENCY_SYMBOLS = ['₹', '$', '€', '£', '¥'];

export const OPTIONS = {
  style: ['dash', 'spin', 'toss', 'bounce', 'glide', 'custom'],
  direction: ['up', 'right'],
  metal: ['gold', 'silver', 'bronze'],
  finish: ['polished', 'brushed', 'matte', 'worn'],
  design: ['classic', 'minimal', 'guilloche', 'sunburst'],
  ripple: ['none', 'soft', 'echo', 'pulse', 'halo'],
  sound: ['none', 'ding', 'sparkle', 'kalimba', 'register', 'coins', 'soft'],
};

export const SPEED = { min: 0.5, max: 2, step: 0.05 };

export const DEFAULTS = Object.freeze({
  motion: { style: 'dash', direction: 'up', speed: 1, ripple: 'soft', sound: 'none', curve: [0.08, 0.75, 0.35, 1] },
  coin: { metal: 'gold', finish: 'polished', design: 'classic', symbol: '₹' },
  seed: 2026,
});

export function clone(r) {
  return JSON.parse(JSON.stringify(r));
}

// Custom symbol: up to three visible characters (letters, digits or a
// currency sign); trimmed, initials upper-cased.
export function cleanSymbol(text) {
  const chars = [...String(text || '').trim()].filter((c) => /[\p{L}\p{N}\p{Sc}&]/u.test(c)).slice(0, 3);
  return chars.join('').toUpperCase();
}

// Validate an imported object. Returns { recipe } or { error } with a
// sentence a person can act on.
export function readRecipe(obj) {
  if (!obj || typeof obj !== 'object') return { error: 'This file is not a recipe.' };
  if (obj.schema !== SCHEMA) return { error: 'This JSON was not exported from Payment Motion Studio.' };
  if (obj.version > SCHEMA_VERSION) return { error: `This recipe was made with a newer version (v${obj.version}).` };
  const r = clone(DEFAULTS);
  const m = obj.motion || {}, c = obj.coin || {};
  const pick = (val, list, fallback) => (list.includes(val) ? val : fallback);
  r.motion.style = pick(m.style, OPTIONS.style, r.motion.style);
  r.motion.direction = pick(m.direction, OPTIONS.direction, r.motion.direction);
  const sp = Number(m.speed);
  r.motion.speed = Number.isFinite(sp) ? Math.min(SPEED.max, Math.max(SPEED.min, sp)) : 1;
  // ripple style; files from the on/off version map true → soft, false → none
  // custom curve: four numbers, x within 0..1, y within -1..2 (like CSS)
  if (Array.isArray(m.curve) && m.curve.length === 4 && m.curve.every(Number.isFinite)) {
    const [a, b2, c, d] = m.curve;
    r.motion.curve = [Math.min(1, Math.max(0, a)), Math.min(2, Math.max(-1, b2)), Math.min(1, Math.max(0, c)), Math.min(2, Math.max(-1, d))];
  }
  // older names map to the nearest current sound
  const OLD = { soft: 'ding', metallic: 'register', chime: 'ding', marimba: 'kalimba', glass: 'sparkle', coin: 'register', pop: 'soft' };
  r.motion.sound = pick(OPTIONS.sound.includes(m.sound) ? m.sound : OLD[m.sound], OPTIONS.sound, r.motion.sound);
  r.motion.ripple = m.ripple === false ? 'none' : m.ripple === true ? 'soft' : pick(m.ripple, OPTIONS.ripple, r.motion.ripple);
  r.coin.metal = pick(c.metal, OPTIONS.metal, r.coin.metal);
  r.coin.finish = pick(c.finish, OPTIONS.finish, r.coin.finish);
  r.coin.design = pick(c.design, OPTIONS.design, r.coin.design);
  r.coin.symbol = cleanSymbol(c.symbol) || r.coin.symbol;
  r.seed = Number.isInteger(obj.seed) ? obj.seed : r.seed;
  return { recipe: r };
}
