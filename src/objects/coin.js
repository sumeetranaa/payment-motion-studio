// The gold coin.
// Geometry: a custom lathe (profile → surface of revolution around Z) so the
// face points at the camera when the coin lies flat on the stage surface.
// Three parts with their own UVs: front face, back face (both planar UVs for
// the relief maps) and the reeded edge (real geometry, so the silhouette of a
// spinning coin shows the ridges).
// Relief: height map drawn on a canvas → normal map, plus a packed
// AO / roughness / metalness map (red / green / blue, as three.js expects).

import * as THREE from 'three';
import { mulberry32 } from '../lib/rand.js';
import { makeCanvas, readHeight, blurField, heightToNormal, bytesToCanvas, arcText } from '../lib/relief.js';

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
// All drawing happens in "coin units": the canvas maps r = 1 to its half size.

function starHeight(x, y) {
  // Eight-point compass star with planar facets: h = H(1 - u/L - |v|/w).
  let h = 0;
  for (let k = 0; k < 8; k++) {
    const major = k % 2 === 0;
    const a = (k * Math.PI) / 4;
    const L = major ? 0.5 : 0.33;
    const w = major ? 0.085 : 0.07;
    const H = major ? 1 : 0.82;
    const u = x * Math.sin(a) + y * Math.cos(a);
    const v = x * Math.cos(a) - y * Math.sin(a);
    if (u < 0) continue;
    const f = 1 - u / L - Math.abs(v) / w;
    if (f > 0) h = Math.max(h, H * f * 0.85 + 0.15 * (f > 0 ? 1 : 0));
  }
  return h;
}

function drawFace(size, seed, fontFamily) {
  const half = size / 2;
  const S = half; // pixels per coin unit
  const rng = mulberry32(seed);

  // 1. Shapes drawn with canvas: bead ring, border lines, ring text.
  const shapes = makeCanvas(size);
  const ctx = shapes.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(half, half);
  // beads (domed by radial gradient)
  const beads = 96;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * Math.PI * 2;
    const bx = Math.sin(a) * 0.758 * S, by = -Math.cos(a) * 0.758 * S;
    const br = 0.0125 * S;
    const g = ctx.createRadialGradient(bx - br * 0.2, by - br * 0.2, 0, bx, by, br);
    g.addColorStop(0, '#d8d8d8');
    g.addColorStop(0.7, '#9a9a9a');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  // fine border rings
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 0.007 * S;
  ctx.beginPath(); ctx.arc(0, 0, 0.722 * S, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 0.006 * S;
  ctx.beginPath(); ctx.arc(0, 0, 0.565 * S, 0, Math.PI * 2); ctx.stroke();
  // ring text
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${0.092 * S}px ${fontFamily}`;
  arcText(ctx, 'STUDIO MINT', 0, 0, 0.6 * S, 0, { spacing: 0.024 * S });
  ctx.font = `600 ${0.07 * S}px ${fontFamily}`;
  arcText(ctx, 'ONE AUREL · MMXXVI', 0, 0, 0.598 * S, Math.PI, { inward: true, spacing: 0.016 * S });
  // small separators at 9 and 3 o'clock
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -0.665 * S);
    ctx.lineTo(0.014 * S, -0.643 * S);
    ctx.lineTo(0, -0.621 * S);
    ctx.lineTo(-0.014 * S, -0.643 * S);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const mask = readHeight(shapes);
  const soft = blurField(mask, size, size, size / 512);
  const n = size * size;
  const height = new Float32Array(n);
  // Pillow the drawn shapes: rounded shoulders instead of flat stamps.
  for (let i = 0; i < n; i++) {
    const m = mask[i];
    height[i] = 0.5 * m * (0.45 + 0.55 * Math.min(1, soft[i] * 1.4));
  }

  // 2. Analytic parts: star, central boss, engraved rays in the inner field.
  const rays = 72;
  for (let py = 0; py < size; py++) {
    const y = -(py - half) / S;
    for (let px = 0; px < size; px++) {
      const x = (px - half) / S;
      const r = Math.hypot(x, y);
      if (r > 0.56) continue;
      const i = py * size + px;
      let h = height[i];
      // engraved rays between star points (incised, so negative height)
      if (r > 0.1 && r < 0.54) {
        const a = Math.atan2(x, y);
        const cell = (((a / (Math.PI * 2)) * rays) % 1 + 1) % 1; // 0..1 within a ray cell
        const arcDist = Math.abs(cell - 0.5) * (Math.PI * 2 / rays) * r; // distance to ray centre, coin units
        const line = Math.max(0, 1 - arcDist / 0.0032);
        const fade = Math.min(1, (0.54 - r) / 0.06) * Math.min(1, (r - 0.1) / 0.05);
        h -= 0.07 * line * fade;
      }
      h = Math.max(h, starHeight(x, y));
      // central boss
      if (r < 0.072) h = Math.max(h, 1.05 + 0.08 * Math.sqrt(1 - (r / 0.072) ** 2));
      height[i] = h;
    }
  }

  // Tiny AA on the hard analytic edges.
  const H = blurField(height, size, size, 1);
  const normals = heightToNormal(H, size, size, size / 220);

  // 3. AO, roughness, metalness packed (R, G, B).
  const wide = blurField(H, size, size, size / 160);
  const orm = new Uint8ClampedArray(n * 4);
  const scratch = scratchField(size, rng);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const i = py * size + px;
      const x = (px - half) / S, y = (py - half) / S;
      const r = Math.hypot(x, y);
      // AO: cavities next to relief, and the foot of the rim wall
      let ao = 1 - Math.min(0.55, Math.max(0, (wide[i] - H[i]) * 2.2));
      if (r > 0.74 && r < 0.8) ao *= 1 - 0.35 * Math.exp(-(((r - 0.795) / 0.018) ** 2));
      // roughness: mirror field, frosted relief (proof finish), rim satin
      const raised = Math.min(1, Math.max(0, H[i] * 6));
      let rough = 0.09 + 0.24 * raised;
      if (r > 0.8) rough = 0.16;
      rough += scratch[i] * 0.1;
      orm[i * 4] = ao * 255;
      orm[i * 4 + 1] = Math.min(1, rough) * 255;
      orm[i * 4 + 2] = 255;
      orm[i * 4 + 3] = 255;
    }
  }
  return {
    normal: bytesToCanvas(normals, size, size),
    orm: bytesToCanvas(orm, size, size),
  };
}

// Fine polishing hairlines and a few deeper scratches (roughness offsets).
function scratchField(size, rng) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round';
  for (let i = 0; i < 220; i++) {
    const deep = rng() < 0.015;
    ctx.strokeStyle = `rgba(255,255,255,${deep ? 0.55 : 0.12 + rng() * 0.18})`;
    ctx.lineWidth = deep ? 1.4 : 0.7;
    const cx = rng() * size, cy = rng() * size;
    const R = size * (0.2 + rng() * 1.2);
    const a0 = rng() * Math.PI * 2;
    const len = (deep ? 0.06 : 0.02 + rng() * 0.05) * size / R;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, R, a0 + Math.PI, a0 + Math.PI + len);
    ctx.stroke();
  }
  return readHeight(c);
}

// ---------------------------------------------------------------- metals
// Base reflectance (F0) in linear RGB, from measured values, nudged slightly
// so they hold their colour through ACES tone mapping.
export const METALS = {
  gold: [1.0, 0.77, 0.37],
  roseGold: [0.98, 0.68, 0.56],
  silver: [0.95, 0.93, 0.88],
};

export function createCoin({ metal = 'gold', seed = 7, texSize = 2048, fontFamily = 'serif', anisotropy = 8 } = {}) {
  const maps = drawFace(texSize, seed, fontFamily);
  const normalMap = new THREE.CanvasTexture(maps.normal);
  const ormMap = new THREE.CanvasTexture(maps.orm);
  for (const t of [normalMap, ormMap]) {
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
  }
  const color = new THREE.Color().setRGB(...METALS[metal], THREE.LinearSRGBColorSpace);
  const face = new THREE.MeshStandardMaterial({
    color,
    metalness: 1,
    roughness: 1,
    normalMap,
    normalScale: new THREE.Vector2(1, 1),
    roughnessMap: ormMap,
    metalnessMap: ormMap,
    aoMap: ormMap,
    aoMapIntensity: 1,
  });
  const edge = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.2 });

  const pts = faceProfile();
  const nrm = profileNormals(pts);
  const group = new THREE.Group();
  const front = new THREE.Mesh(revolve(pts, nrm, 384, 'front'), face);
  const back = new THREE.Mesh(revolve(pts, nrm, 384, 'back'), face);
  const rim = new THREE.Mesh(edgeGeometry(), edge);
  group.add(front, back, rim);
  group.userData.materials = { face, edge };
  return group;
}
