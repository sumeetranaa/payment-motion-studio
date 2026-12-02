// Export the animation as a Lottie file (the JSON animation format used by
// LottieFiles, lottie-web, and the Lottie libraries for iOS and Android).
//
// What is inside:
//  - the 3D coin, rendered frame by frame on a transparent background and
//    cropped to the coin (image layers; identical frames are stored once);
//  - the ripple, as a vector shape layer underneath the coin;
//  - the beats (launch, stop, flip to tick, ripple) as standard markers.

import { RIPPLE_STYLES, rippleRing } from './ripple.js';

const linear = (dims) => ({ i: { x: Array(dims).fill(0.5), y: Array(dims).fill(0.5) }, o: { x: Array(dims).fill(0.5), y: Array(dims).fill(0.5) } });
const r2 = (v) => Math.round(v * 100) / 100;

// An animated property sampled once per frame (linear between samples).
function sampled(values, dims) {
  const k = values.map((v, t) => ({ t, s: Array.isArray(v) ? v.map(r2) : [r2(v)], ...linear(dims) }));
  return { a: 1, k };
}

function hexToRgb01(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
}

/**
 * frames: [{ url, x, y, w, h, scale }] — one per frame: the cropped coin image
 *   (data URL), its centre on the composition (x, y) and its pixel size.
 * ripple: { cx, cy, r0, color, values: [p per frame] } or null.
 */
export function buildLottie({ width, height, fps, frames, ripple, markers, name }) {
  const assets = [];
  const layers = [];
  const ids = new Map();

  // Merge runs of identical frames into one layer.
  let i = 0;
  while (i < frames.length) {
    let j = i + 1;
    while (j < frames.length && frames[j].url === frames[i].url && frames[j].x === frames[i].x && frames[j].y === frames[i].y) j++;
    const f = frames[i];
    let id = ids.get(f.url);
    if (!id) {
      id = `coin_${assets.length}`;
      ids.set(f.url, id);
      assets.push({ id, w: f.w, h: f.h, u: '', p: f.url, e: 1 });
    }
    if (f.w > 0) {
      layers.push({
        ddd: 0, ind: layers.length + 1, ty: 2, nm: `coin ${i}`, refId: id, sr: 1,
        ks: {
          o: { a: 0, k: 100 }, r: { a: 0, k: 0 },
          p: { a: 0, k: [r2(f.x), r2(f.y), 0] },
          a: { a: 0, k: [f.w / 2, f.h / 2, 0] },
          s: { a: 0, k: [r2(100 / f.scale), r2(100 / f.scale), 100] },
        },
        ao: 0, ip: i, op: j, st: 0, bm: 0,
      });
    }
    i = j;
  }

  // Ripple underneath the coin (later layers draw below earlier ones).
  if (ripple && RIPPLE_STYLES[ripple.style].rings.length) {
    const rings = RIPPLE_STYLES[ripple.style].rings.map((ring, n) => {
      const look = ripple.values.map((p) => rippleRing(ripple.style, p, n));
      const color = { a: 0, k: hexToRgb01(ripple.color) };
      const paint = ring.w0 > 0
        ? { ty: 'st', nm: 'stroke', c: color, o: sampled(look.map((l) => l.opacity * 100), 1), w: sampled(look.map((l) => l.width), 1), lc: 2, lj: 2, ml: 4 }
        : { ty: 'fl', nm: 'fill', c: color, o: sampled(look.map((l) => l.opacity * 100), 1), r: 1 };
      return {
        ty: 'gr', nm: `ring ${n + 1}`,
        it: [
          { ty: 'el', d: 1, nm: 'ellipse', p: { a: 0, k: [0, 0] }, s: sampled(look.map((l) => { const d = 2 * ripple.r0 * l.scale; return [d, d]; }), 2) },
          paint,
          { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 }, sk: { a: 0, k: 0 }, sa: { a: 0, k: 0 } },
        ],
      };
    });
    layers.push({
      ddd: 0, ind: layers.length + 1, ty: 4, nm: 'ripple', sr: 1,
      ks: { o: { a: 0, k: 100 }, r: { a: 0, k: 0 }, p: { a: 0, k: [r2(ripple.cx), r2(ripple.cy), 0] }, a: { a: 0, k: [0, 0, 0] }, s: { a: 0, k: [100, 100, 100] } },
      ao: 0, shapes: rings, ip: 0, op: frames.length, st: 0, bm: 0,
    });
  }

  return {
    v: '5.7.4', fr: fps, ip: 0, op: frames.length, w: width, h: height, nm: name, ddd: 0,
    assets, layers,
    markers: markers.map((m) => ({ tm: m.frame, cm: m.label, dr: 0 })),
    meta: { g: 'Payment Motion Studio' },
  };
}
