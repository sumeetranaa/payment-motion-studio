// The coin.
// Geometry: a custom lathe (profile → surface of revolution around Z) so the
// face points at the camera when the coin lies flat on the stage surface.
// Three parts with their own UVs: front face, back face (both planar UVs for
// the relief maps) and the reeded edge (real geometry, so the silhouette of a
// spinning coin shows the ridges).
// Relief: height map drawn on a canvas → normal map, plus a packed
// AO / roughness / metalness map (red / green / blue, as three.js expects).

import * as THREE from 'three';
import { mulberry32 } from './rand.js';
import { makeCanvas, readHeight, blurField, heightToNormal, bytesToCanvas } from './relief.js';

const T = 0.048; // half thickness of the edge band (coin radius is 1)

// ---------------------------------------------------------------- profile
// Points from the centre of the front face out to the edge, as [r, h].
function faceProfile() {
  const pts = [];
  // Field: very slightly dished, rising towards the rim like a struck coin.
  for (let i = 0; i <= 14; i++) {
    const r = (i / 14) * 0.795;
    pts.push([r, 0.046 + 0.004 * (r / 0.795) ** 2]);
  }
  // Inner rim wall, S-curve with filleted foot and lip.
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    pts.push([0.795 + 0.04 * t, 0.05 + 0.028 * (0.5 - 0.5 * Math.cos(Math.PI * t))]);
  }
  // Rim top, very gently crowned.
  for (let i = 1; i <= 5; i++) {
    const t = i / 5;
    pts.push([0.835 + 0.095 * t, 0.078 + 0.0015 * Math.sin(Math.PI * t)]);
  }
  // Outer bevel rounding into the vertical edge (quarter ellipse).
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    pts.push([0.93 + 0.07 * Math.sin(a), T + (0.078 - T) * Math.cos(a)]);
  }
  return pts;
}

// Outward normals from the polyline tangent, as [nr, nh].
function profileNormals(pts) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dr = b[0] - a[0], dh = b[1] - a[1];
    const len = Math.hypot(dr, dh) || 1;
    return [-dh / len, dr / len];
  });
}

function revolve(pts, normals, segments, side) {
  const rows = pts.length;
  const pos = new Float32Array((segments + 1) * rows * 3);
  const nor = new Float32Array((segments + 1) * rows * 3);
  const uv = new Float32Array((segments + 1) * rows * 2);
  const sign = side === 'front' ? 1 : -1;
  let k = 0;
  for (let s = 0; s <= segments; s++) {
    const th = (s / segments) * Math.PI * 2;
    const c = Math.cos(th), sn = Math.sin(th);
    for (let j = 0; j < rows; j++) {
      const [r, h] = pts[j];
      const [nr, nh] = normals[j];
      const x = r * c, y = r * sn;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = h * sign;
      nor[k * 3] = nr * c; nor[k * 3 + 1] = nr * sn; nor[k * 3 + 2] = nh * sign;
      // Planar UVs; the back is mirrored so its relief reads correctly.
      uv[k * 2] = 0.5 + (sign * x) / 2;
      uv[k * 2 + 1] = 0.5 + y / 2;
      k++;
    }
  }
  const idx = [];
  for (let s = 0; s < segments; s++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = s * rows + j, b = (s + 1) * rows + j;
      // counter-clockwise when seen from outside
      if (sign > 0) idx.push(a, a + 1, b, b, a + 1, b + 1);
      else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// Reeded edge: r(θ) dips in N grooves; the grooves fade out at the top and
// bottom so the band meets the rounded bevels without a gap.
function edgeGeometry(ridges = 150) {
  const segments = ridges * 6;
  const rowsH = [];
  for (let i = 0; i <= 12; i++) rowsH.push(T - (2 * T * i) / 12);
  const depth = 0.0065;
  const env = (h) => {
    const d = (T - Math.abs(h)) / 0.012;
    return Math.min(1, Math.max(0, d)) ** 0.7;
  };
  const rows = rowsH.length;
  const pos = new Float32Array((segments + 1) * rows * 3);
  const nor = new Float32Array((segments + 1) * rows * 3);
  const uv = new Float32Array((segments + 1) * rows * 2);
  let k = 0;
  for (let s = 0; s <= segments; s++) {
    const th = (s / segments) * Math.PI * 2;
    const c = Math.cos(th), sn = Math.sin(th);
    for (let j = 0; j < rows; j++) {
      const h = rowsH[j];
      const a = depth * env(h);
      // groove shape: flat-topped ridge, rounded valley
      const phase = ridges * th;
      const g = Math.pow(0.5 - 0.5 * Math.cos(phase), 1.5);
      const r = 1 - a * g;
      const dg = 1.5 * Math.pow(0.5 - 0.5 * Math.cos(phase), 0.5) * 0.5 * Math.sin(phase) * ridges;
      const dr = -a * dg;
      let nx = dr * sn + r * c, ny = -dr * c + r * sn;
      const l = Math.hypot(nx, ny);
      pos[k * 3] = r * c; pos[k * 3 + 1] = r * sn; pos[k * 3 + 2] = h;
      nor[k * 3] = nx / l; nor[k * 3 + 1] = ny / l; nor[k * 3 + 2] = 0;
      uv[k * 2] = s / segments; uv[k * 2 + 1] = j / (rows - 1);
      k++;
    }
  }
  const idx = [];
  for (let s = 0; s < segments; s++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = s * rows + j, b = (s + 1) * rows + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

// ---------------------------------------------------------------- relief
// Every face is drawn in "coin units": r = 1 is the coin's edge; the canvas
// maps r = 1 to half its width. White = raised, black = field.

const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });

// Pillow a drawn mask: rounded shoulders instead of flat stamped tops,
// which is what makes struck metal catch light along its edges.
function pillow(mask, size, radiusPx, height, round = 0.55) {
  const soft = blurField(mask, size, size, radiusPx);
  const out = new Float32Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    out[i] = height * mask[i] * (1 - round + round * Math.min(1, soft[i] * 1.6));
  }
  return out;
}

function drawLayer(size, draw) {
  const c = makeCanvas(size);
  const ctx = ctx2d(c);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  draw(ctx, size / 2);
  return readHeight(c);
}

// The symbol (₹, $, …) or the user's initials, fitted to a box of `box`
// coin units, optically centred.
export const TICK = '\u2713';

// A bold tick drawn as a stroke: the "done" face on the coin's reverse.
function drawTick(ctx, S, box) {
  const u = box * S;
  ctx.save();
  ctx.lineWidth = 0.17 * u;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.36 * u, 0.02 * u);
  ctx.lineTo(-0.1 * u, 0.27 * u);
  ctx.lineTo(0.4 * u, -0.27 * u);
  ctx.stroke();
  ctx.restore();
}

function drawSymbol(ctx, S, text, box, font) {
  if (text === TICK) return drawTick(ctx, S, box);
  const probe = 100;
  ctx.font = `${font.weight} ${probe}px ${font.family}`;
  const m = ctx.measureText(text);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const k = Math.min((box * S) / w, (box * S * 1.05) / h);
  const px = probe * k;
  ctx.font = `${font.weight} ${px}px ${font.family}`;
  const m2 = ctx.measureText(text);
  const x = (m2.actualBoundingBoxLeft - m2.actualBoundingBoxRight) / 2;
  const y = (m2.actualBoundingBoxAscent - m2.actualBoundingBoxDescent) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function beads(ctx, S, r, count, size) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bx = Math.sin(a) * r * S, by = -Math.cos(a) * r * S;
    const br = size * S;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.65, '#aaa');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
}

function ring(ctx, S, r, width) {
  ctx.lineWidth = width * S;
  ctx.beginPath();
  ctx.arc(0, 0, r * S, 0, Math.PI * 2);
  ctx.stroke();
}

// Designs: each returns the height field for the face.
const DESIGNS = {
  // Bead ring, double border, large symbol. The traditional coin.
  classic(size, symbol, font) {
    const S = size / 2;
    const frame = drawLayer(size, (ctx) => {
      ring(ctx, S, 0.722, 0.008);
      ring(ctx, S, 0.69, 0.004);
    });
    const bead = drawLayer(size, (ctx) => beads(ctx, S, 0.758, 90, 0.013));
    const sym = drawLayer(size, (ctx) => drawSymbol(ctx, S, symbol, 0.78, font.serif));
    return combine(size, [pillow(frame, size, size / 400, 0.4), [bead, 0.5], pillow(sym, size, size / 170, 1.0, 0.75)]);
  },
  // Wide quiet field, one fine ring, the symbol set large in a sans. Modern.
  minimal(size, symbol, font) {
    const S = size / 2;
    const frame = drawLayer(size, (ctx) => ring(ctx, S, 0.7, 0.006));
    const sym = drawLayer(size, (ctx) => drawSymbol(ctx, S, symbol, 0.8, font.sans));
    return combine(size, [pillow(frame, size, size / 500, 0.3), pillow(sym, size, size / 150, 1.0, 0.8)]);
  },
  // Engine-turned rosette (guilloche) behind a raised plateau with the symbol.
  guilloche(size, symbol, font) {
    const S = size / 2;
    const lines = drawLayer(size, (ctx) => {
      ctx.lineWidth = 0.0035 * S;
      for (let k = 0; k < 28; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 720; i++) {
          const a = (i / 720) * Math.PI * 2;
          const r = 0.5 + 0.13 * Math.sin(12 * a + k * 0.224) * Math.cos(3 * a - k * 0.11);
          const x = Math.sin(a) * r * S, y = -Math.cos(a) * r * S;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // clear the plateau and keep lines inside the border
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(0, 0, 0.4 * S, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 2 * S, 0, Math.PI * 2); ctx.arc(0, 0, 0.7 * S, 0, Math.PI * 2, true); ctx.fill();
    });
    const plateau = drawLayer(size, (ctx) => { ctx.beginPath(); ctx.arc(0, 0, 0.385 * S, 0, Math.PI * 2); ctx.fill(); });
    const frame = drawLayer(size, (ctx) => { ring(ctx, S, 0.73, 0.008); ring(ctx, S, 0.4, 0.008); });
    const sym = drawLayer(size, (ctx) => drawSymbol(ctx, S, symbol, 0.5, font.serif));
    return combine(size, [pillow(lines, size, size / 700, 0.22, 0.3), pillow(plateau, size, size / 120, 0.35, 0.9), pillow(frame, size, size / 450, 0.5), add(pillow(sym, size, size / 220, 0.8, 0.75), 0.33)]);
  },
  // Fine incised rays radiating from the symbol, bead ring at the border.
  sunburst(size, symbol, font) {
    const S = size / 2;
    const rays = drawLayer(size, (ctx) => {
      const n = 96;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const w = 0.006;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a - w / 0.45) * 0.45 * S, -Math.cos(a - w / 0.45) * 0.45 * S);
        ctx.lineTo(Math.sin(a) * 0.71 * S, -Math.cos(a) * 0.71 * S);
        ctx.lineTo(Math.sin(a + w / 0.45) * 0.45 * S, -Math.cos(a + w / 0.45) * 0.45 * S);
        ctx.fill();
      }
    });
    const bead = drawLayer(size, (ctx) => beads(ctx, S, 0.755, 72, 0.016));
    const sym = drawLayer(size, (ctx) => drawSymbol(ctx, S, symbol, 0.62, font.serif));
    const incised = pillow(rays, size, size / 900, -0.18, 0.2);
    return combine(size, [[bead, 0.5], pillow(sym, size, size / 170, 1.0, 0.75)], incised);
  },
};

function add(field, k) {
  for (let i = 0; i < field.length; i++) if (field[i] > 0) field[i] += k;
  return field;
}

// Max of raised layers, plus incised (negative) detail where nothing is raised.
function combine(size, layers, incised) {
  const n = size * size;
  const h = new Float32Array(n);
  for (const L of layers) {
    const [f, k] = Array.isArray(L) ? L : [L, 1];
    for (let i = 0; i < n; i++) h[i] = Math.max(h[i], f[i] * k);
  }
  if (incised) for (let i = 0; i < n; i++) if (h[i] < 0.01) h[i] += incised[i];
  return h;
}

// Finishes: base roughness of field / relief / rim, scratch amount, brushing,
// grime in the recesses.
const FINISHES = {
  polished: { field: 0.07, relief: 0.28, rim: 0.12, scratch: 0.06, brush: 0, grime: 0, edge: 0.14 },
  brushed: { field: 0.26, relief: 0.3, rim: 0.26, scratch: 0.04, brush: 0.3, grime: 0, edge: 0.3 },
  matte: { field: 0.64, relief: 0.6, rim: 0.6, scratch: 0.02, brush: 0, grime: 0.12, edge: 0.6 },
  worn: { field: 0.38, relief: 0.16, rim: 0.2, scratch: 0.22, brush: 0.04, grime: 0.45, edge: 0.3 },
};

// Hairline scratches (seeded) and directional brushing.
function surfaceDetail(size, rng, f) {
  const c = makeCanvas(size);
  const ctx = ctx2d(c);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round';
  if (f.brush) {
    for (let i = 0; i < size * 1.2; i++) {
      const y = rng() * size;
      ctx.strokeStyle = `rgba(255,255,255,${0.15 + rng() * 0.35})`;
      ctx.lineWidth = 0.5 + rng();
      const x0 = rng() * size;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + size * (0.2 + rng() * 0.6), y + (rng() - 0.5) * 2); ctx.stroke();
    }
  }
  const count = Math.round(f.scratch * 3000);
  for (let i = 0; i < count; i++) {
    const deep = rng() < 0.04;
    ctx.strokeStyle = `rgba(255,255,255,${deep ? 0.8 : 0.3 + rng() * 0.4})`;
    ctx.lineWidth = deep ? 1.3 : 0.6;
    const cx = rng() * size, cy = rng() * size;
    const R = size * (0.2 + rng() * 1.2);
    const a0 = rng() * Math.PI * 2;
    const len = ((deep ? 0.08 : 0.02 + rng() * 0.05) * size) / R;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, R, a0 + Math.PI, a0 + Math.PI + len);
    ctx.stroke();
  }
  return readHeight(c);
}

export function drawFace({ size = 1024, design = 'classic', symbol = '₹', finish = 'polished', seed = 7, font }) {
  const rng = mulberry32(seed);
  const f = FINISHES[finish];
  const raw = DESIGNS[design](size, symbol, font); // font = { serif, sans }
  const H = blurField(raw, size, size, 0.6);
  const detail = surfaceDetail(size, rng, f);
  // Scratches and brushing also dent the surface slightly.
  // A gentle dish across the field, in the normal map only: a flat mirror
  // reflects one direction and reads as one flat tone; a slightly dished field
  // spreads the reflection into a gradient, like a real struck coin.
  const Hn = new Float32Array(H.length);
  const hs = size / 2;
  const dent = f.brush ? 0.05 : 0.012; // brushing cuts real grooves
  for (let i = 0; i < H.length; i++) {
    const r = Math.hypot((i % size) - hs, Math.floor(i / size) - hs) / hs;
    const dish = 2.2 * Math.min(r, 0.79) ** 2;
    Hn[i] = H[i] - detail[i] * dent + dish;
  }
  const normals = heightToNormal(Hn, size, size, size / 230);

  const wide = blurField(H, size, size, size / 90);
  const half = size / 2;
  const orm = new Uint8ClampedArray(size * size * 4);
  const color = f.grime ? new Uint8ClampedArray(size * size * 4) : null;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const i = py * size + px;
      const r = Math.hypot(px - half, py - half) / half;
      const cavity = Math.max(0, wide[i] - H[i]);
      let ao = 1 - Math.min(0.6, cavity * 2.4);
      if (r > 0.72 && r < 0.81) ao *= 1 - 0.4 * Math.exp(-(((r - 0.795) / 0.02) ** 2)); // foot of the rim wall
      const raised = Math.min(1, Math.max(0, H[i] * 5));
      let rough = r > 0.8 ? f.rim : f.field + (f.relief - f.field) * raised;
      rough += detail[i] * (f.scratch > 0.1 ? 0.25 : 0.12);
      orm[i * 4] = ao * 255;
      orm[i * 4 + 1] = Math.min(1, Math.max(0.04, rough)) * 255;
      orm[i * 4 + 2] = 255;
      orm[i * 4 + 3] = 255;
      if (color) {
        // worn coins: grime collects in recesses, high points stay bright
        const g = 1 - f.grime * Math.min(1, cavity * 5 + (1 - raised) * 0.25);
        color[i * 4] = color[i * 4 + 1] = color[i * 4 + 2] = g * 255;
        color[i * 4 + 3] = 255;
      }
    }
  }
  return {
    normal: bytesToCanvas(normals, size, size),
    orm: bytesToCanvas(orm, size, size),
    color: color ? bytesToCanvas(color, size, size) : null,
  };
}

// ---------------------------------------------------------------- metals
// Base reflectance (F0) in linear RGB, close to measured values.
export const METALS = {
  gold: [1.0, 0.71, 0.29],
  silver: [0.92, 0.91, 0.89],
  bronze: [0.74, 0.53, 0.33],
};

function tex(canvas, anisotropy, srgb = false) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  return t;
}

// A coin whose look can be changed in place: setLook() rebuilds only what
// changed, and keeps generated maps in a small cache so going back to an
// earlier setting is instant.
export class Coin {
  constructor({ anisotropy = 8, texSize = 768, font }) {
    this.anisotropy = anisotropy;
    this.texSize = texSize;
    this.font = font;
    this.cache = new Map();
    this.front = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 1 });
    this.back = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 1 });
    this.edge = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2 });
    const pts = faceProfile();
    const nrm = profileNormals(pts);
    this.group = new THREE.Group();
    this.group.add(
      new THREE.Mesh(revolve(pts, nrm, 192, 'front'), this.front),
      new THREE.Mesh(revolve(pts, nrm, 192, 'back'), this.back),
      new THREE.Mesh(edgeGeometry(), this.edge),
    );
  }

  maps(finish, design, symbol, seed) {
    const key = [finish, design, symbol, seed].join('|');
    let m = this.cache.get(key);
    if (!m) {
      const raw = drawFace({ size: this.texSize, design, symbol, finish, seed, font: this.font });
      const orm = tex(raw.orm, this.anisotropy);
      m = { normal: tex(raw.normal, this.anisotropy), orm, color: raw.color ? tex(raw.color, this.anisotropy, true) : null };
      this.cache.set(key, m);
      if (this.cache.size > 28) {
        const [oldKey, old] = this.cache.entries().next().value;
        for (const t of [old.normal, old.orm, old.color]) if (t) t.dispose();
        this.cache.delete(oldKey);
      }
    }
    return m;
  }

  apply(mat, m) {
    if (mat.normalMap === m.normal) return;
    mat.normalMap = m.normal;
    mat.roughnessMap = m.orm;
    mat.metalnessMap = m.orm;
    mat.aoMap = m.orm;
    mat.map = m.color;
    mat.needsUpdate = true;
  }

  // Build maps ahead of time (one face per call) so later clicks are instant.
  // Returns false when there was nothing left to build.
  warmOne(list) {
    for (const [finish, design, symbol, seed] of list) {
      const key = [finish, design, symbol, seed].join('|');
      if (!this.cache.has(key)) { this.maps(finish, design, symbol, seed); return true; }
    }
    return false;
  }

  setLook({ metal, finish, design, symbol }, seed) {
    const color = new THREE.Color().setRGB(...METALS[metal], THREE.LinearSRGBColorSpace);
    for (const mat of [this.front, this.back, this.edge]) mat.color.copy(color);
    this.edge.roughness = FINISHES[finish].edge;
    this.faces = { symbol: this.maps(finish, design, symbol, seed), tick: this.maps(finish, design, TICK, seed + 1) };
    this.apply(this.front, this.faces.symbol);
    this.showTick(this.tick || false);
  }

  // The reverse shows the currency while the coin is in flight and switches
  // to the tick only for the final flip.
  showTick(on) {
    this.tick = on;
    if (this.faces) this.apply(this.back, on ? this.faces.tick : this.faces.symbol);
  }
}
