// Relief tools: draw a height map on a 2D canvas, then derive the maps a
// physically based material needs (normal, ambient occlusion, roughness).
// Everything runs on the CPU once, when the object is built.

export function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Read the red channel of a canvas as a Float32Array in 0..1.
export function readHeight(canvas) {
  const { width: w, height: h } = canvas;
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = d[i * 4] / 255;
  return out;
}

// Separable box blur, run three times ≈ gaussian. Used for AO and for
// "pillowing" flat shapes so relief has rounded shoulders, like struck metal.
export function blurField(src, w, h, radius) {
  if (radius < 1) return src.slice();
  let a = src.slice();
  let b = new Float32Array(w * h);
  const r = Math.round(radius);
  const norm = 1 / (2 * r + 1);
  for (let pass = 0; pass < 3; pass++) {
    // horizontal
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc * norm;
        const xa = Math.min(w - 1, x + r + 1);
        const xs = Math.max(0, x - r);
        acc += a[row + xa] - a[row + xs];
      }
    }
    // vertical
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc * norm;
        const ya = Math.min(h - 1, y + r + 1);
        const ys = Math.max(0, y - r);
        acc += b[ya * w + x] - b[ys * w + x];
      }
    }
  }
  return a;
}

// Height field → tangent-space normal map (RGBA bytes).
export function heightToNormal(height, w, h, strength) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1), y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1), x1 = Math.min(w - 1, x + 1);
      // Sobel
      const tl = height[y0 * w + x0], t = height[y0 * w + x], tr = height[y0 * w + x1];
      const l = height[y * w + x0], r = height[y * w + x1];
      const bl = height[y1 * w + x0], b = height[y1 * w + x], br = height[y1 * w + x1];
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      // Canvas y runs down, texture v runs up: flip dy.
      let nx = -dx * strength, ny = dy * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      out[i] = (nx * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * 0.5 + 0.5) * 255;
      out[i + 2] = (nz * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
  return out;
}

export function bytesToCanvas(bytes, w, h) {
  const c = makeCanvas(w, h);
  c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(bytes, w, h), 0, 0);
  return c;
}

// Draw text along a circular arc, centred on `angle` (radians, 0 = up).
export function arcText(ctx, text, cx, cy, radius, angle, { inward = false, spacing = 0 } = {}) {
  ctx.save();
  const widths = [...text].map((ch) => ctx.measureText(ch).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0) - spacing;
  const dir = inward ? -1 : 1;
  let a = angle - (dir * total) / 2 / radius;
  ctx.textAlign = 'center';
  ctx.textBaseline = inward ? 'top' : 'alphabetic';
  [...text].forEach((ch, i) => {
    const half = (widths[i] - spacing) / 2;
    a += (dir * half) / radius;
    ctx.save();
    ctx.translate(cx + Math.sin(a) * radius, cy - Math.cos(a) * radius);
    ctx.rotate(inward ? a + Math.PI : a);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    a += (dir * (half + spacing)) / radius;
  });
  ctx.restore();
}
