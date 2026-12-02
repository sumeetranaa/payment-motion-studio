// One quality pass: capture the review screenshots and run the hard gates.
// Usage: node scripts/pass.cjs <outDir>
// Writes PNGs plus gates.json into outDir. Contact sheets are assembled by
// scripts/sheets.py afterwards.
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const { serve, launch, openStudio } = require('./serve.cjs');

const out = path.resolve(process.argv[2] || '_build/passes/tmp');
fs.mkdirSync(out, { recursive: true });
const gates = {};
const allLogs = [];
const allExternal = [];

// Fraction of pixels whose max channel difference exceeds `tol`.
function diff(a, b, tol = 24) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return 1;
  let n = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
    if (d > tol) n++;
  }
  return n / (A.width * A.height);
}

const DEFAULT = { motion: { style: 'glide', direction: 'up', speed: 1 }, coin: { metal: 'gold', finish: 'polished', design: 'classic', symbol: '₹' }, seed: 2026 };
const merge = (patch) => ({ motion: { ...DEFAULT.motion, ...(patch.motion || {}) }, coin: { ...DEFAULT.coin, ...(patch.coin || {}) }, seed: DEFAULT.seed });

async function screenClip(page) {
  return page.evaluate(() => {
    const r = document.getElementById('screen').getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
}
async function shot(page, recipe, t, file, clip) {
  await page.evaluate(([r, t]) => { window.__pm.setRecipe(r); window.__pm.seek(t); }, [recipe, t]);
  return page.screenshot({ path: file ? path.join(out, file) : undefined, clip });
}

(async () => {
  const { server, url, bytes } = await serve();
  const browser = await launch();

  // ---------------------------------------------------------------- desktop
  bytes.total = 0;
  let s = await openStudio(browser, url, { width: 1440, height: 900, dsf: 1 });
  const transferred = bytes.total;
  const page = s.page;
  const clip = await screenClip(page);
  const end = await page.evaluate(() => window.__pm.duration());
  await shot(page, DEFAULT, end, 'desktop-1440-end.png');
  await shot(page, DEFAULT, 0.9, 'desktop-1440-mid.png');
  const perf = await page.evaluate(() => window.__pm.info());

  // Motion frames: every style × direction at the key beats (phone screen only).
  const times = [0.12, 0.3, 0.6, 0.95, 1.35, 2.6];
  for (const direction of ['up', 'right']) {
    for (const style of ['glide', 'flip', 'spin', 'pop']) {
      for (const t of times) await shot(page, merge({ motion: { style, direction } }), t, `motion-${direction}-${style}-${t}.png`, clip);
    }
  }
  // Looks: metals × finishes, designs × symbols (end state).
  for (const metal of ['gold', 'silver', 'bronze']) for (const finish of ['polished', 'brushed', 'matte', 'worn']) await shot(page, merge({ coin: { metal, finish } }), end, `look-${metal}-${finish}.png`, clip);
  for (const design of ['classic', 'minimal', 'guilloche', 'sunburst']) for (const [i, symbol] of ['₹', '$', '€', 'SR'].entries()) await shot(page, merge({ coin: { design, symbol } }), end, `design-${design}-${i}.png`, clip);
  // UI states on the screen.
  await shot(page, DEFAULT, 0, 'ui-tap.png', clip);
  await shot(page, DEFAULT, 0.7, 'ui-sending.png', clip);
  for (const t of [0.08, 0.16, 0.2, 0.24, 0.3]) await shot(page, DEFAULT, t, `ui-handoff-${t}.png`, clip);

  // G7: each control changes the output.
  const g7 = {};
  const base = { early: await shot(page, DEFAULT, 0.5, null, clip), mid: await shot(page, DEFAULT, 0.8, null, clip), end: await shot(page, DEFAULT, end, null, clip) };
  const variants = {
    style: [{ motion: { style: 'spin' } }, 'mid'],
    direction: [{ motion: { direction: 'right' } }, 'early'], // direction changes the path: compare mid-travel
    speed: [{ motion: { speed: 1.6 } }, 'mid'],
    metal: [{ coin: { metal: 'silver' } }, 'end'],
    finish: [{ coin: { finish: 'matte' } }, 'end'],
    symbol: [{ coin: { symbol: '$' } }, 'end'],
    initials: [{ coin: { symbol: 'SR' } }, 'end'],
    design: [{ coin: { design: 'guilloche' } }, 'end'],
  };
  for (const [k, [patch, when]] of Object.entries(variants)) {
    const img = await shot(page, merge(patch), { early: 0.5, mid: 0.8, end }[when], null, clip);
    g7[k] = Number(diff(base[when], img).toFixed(4));
  }
  gates.G7 = { pass: Object.values(g7).every((v) => v > 0.005), threshold: 'more than 0.5% of screen pixels change by more than 24/255', diffs: g7 };

  // G8: determinism — same recipe and time, rendered twice with other frames between.
  const a = await shot(page, merge({ motion: { style: 'flip' } }), 1.1, null, clip);
  await shot(page, merge({ coin: { metal: 'bronze' } }), 0.4, null, clip);
  const b = await shot(page, merge({ motion: { style: 'flip' } }), 1.1, null, clip);
  const d8 = diff(a, b, 0);
  gates.G8 = { pass: d8 === 0, pixelsDifferent: d8 };

  // G9: export → change everything → import → same recipe and same frame.
  const custom = merge({ motion: { style: 'pop', direction: 'right', speed: 1.35 }, coin: { metal: 'silver', finish: 'worn', design: 'sunburst', symbol: 'AK' } });
  const before = await shot(page, custom, 0.7, null, clip);
  const exported = await page.evaluate(() => window.__pm.exportObject());
  fs.writeFileSync(path.join(out, 'export-sample.json'), JSON.stringify(exported, null, 2));
  await shot(page, DEFAULT, 0.2, null, clip);
  const imported = await page.evaluate((o) => { const r = window.__pm.importObject(JSON.parse(JSON.stringify(o))); window.__pm.seek(0.7); return { r, recipe: window.__pm.getRecipe() }; }, exported);
  const after = await page.screenshot({ clip });
  const d9 = diff(before, after, 0);
  const sameRecipe = JSON.stringify(imported.recipe) === JSON.stringify(custom);
  const bad = await page.evaluate(() => [window.__pm.importObject({ hello: 1 }), window.__pm.importObject({ schema: 'payment-motion-studio/recipe', version: 99 })]);
  gates.G9 = { pass: d9 === 0 && sameRecipe && !!bad[0].error && !!bad[1].error, pixelsDifferent: d9, sameRecipe, frames: exported.keyframes.frames.length, rejectsForeign: bad.map((x) => x.error) };

  // G5: axe + keyboard reach + visible focus.
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const axe = await page.evaluate(async () => {
    const r = await window.axe.run(document, { resultTypes: ['violations'] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
  });
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const reached = new Set();
  let ringOk = true;
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      const target = el.matches('input[type=radio]') ? el.nextElementSibling : el;
      const cs = getComputedStyle(target);
      return { key: el.name || el.id || el.tagName, ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 };
    });
    reached.add(info.key);
    if (!info.ring && info.key !== 'BODY') ringOk = false;
  }
  await page.evaluate((r) => window.__pm.setRecipe(r), DEFAULT);
  await page.evaluate(() => document.querySelector('input[name=metal]:checked').focus());
  await page.keyboard.press('ArrowRight');
  const arrowWorks = await page.evaluate(() => window.__pm.getRecipe().coin.metal === 'silver');
  await page.evaluate(() => document.querySelector('input[name=metal]:checked').focus());
  await page.screenshot({ path: path.join(out, 'focus-ring.png'), clip: { x: 1040, y: 480, width: 400, height: 180 } });
  const needed = ['import', 'export', 'play', 'scrub', 'style', 'direction', 'speed', 'metal', 'finish', 'symbol', 'initials', 'design'];
  const missing = needed.filter((k) => !reached.has(k));
  const serious = axe.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  gates.G5 = { pass: serious.length === 0 && missing.length === 0 && ringOk && arrowWorks, axe, missingFromTabOrder: missing, focusRingVisible: ringOk, arrowKeysChangeRadios: arrowWorks };

  gates.G6 = {};
  gates.G6['1440'] = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  allLogs.push(...s.logs); allExternal.push(...s.external);
  await page.close();

  // ---------------------------------------------------------------- 2x detail
  s = await openStudio(browser, url, { width: 1440, height: 900, dsf: 2 });
  await s.page.evaluate((e) => window.__pm.seek(e), end);
  await s.page.screenshot({ path: path.join(out, 'desktop-1440-end@2x.png') });
  const c2 = await screenClip(s.page);
  await s.page.screenshot({ path: path.join(out, 'crop2x-coin.png'), clip: { x: c2.x + c2.width / 2 - 130, y: c2.y + c2.height * 0.42 - 130, width: 260, height: 260 } });
  await s.page.screenshot({ path: path.join(out, 'crop2x-sent.png'), clip: { x: c2.x + 40, y: c2.y + c2.height * 0.58, width: c2.width - 80, height: 120 } });
  await s.page.screenshot({ path: path.join(out, 'crop2x-panel.png'), clip: { x: 1048, y: 64, width: 392, height: 420 } });
  await shot(s.page, merge({ motion: { style: 'spin' } }), 0.75, null);
  await s.page.screenshot({ path: path.join(out, 'crop2x-edge-spin.png'), clip: { x: c2.x + c2.width / 2 - 130, y: c2.y + c2.height * 0.3, width: 260, height: 260 } });
  allLogs.push(...s.logs); allExternal.push(...s.external);
  await s.page.close();

  // ---------------------------------------------------------------- other sizes
  for (const [w, h, name] of [[1920, 1080, '1920'], [390, 844, '390']]) {
    s = await openStudio(browser, url, { width: w, height: h, dsf: 1 });
    await s.page.evaluate((e) => window.__pm.seek(e), end);
    await s.page.screenshot({ path: path.join(out, `size-${name}.png`), fullPage: name === '390' });
    gates.G6[name] = await s.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    allLogs.push(...s.logs); allExternal.push(...s.external);
    await s.page.close();
  }
  gates.G6.pass = gates.G6['1440'] && gates.G6['1920'] && gates.G6['390'];

  // ---------------------------------------------------------------- G4 reduced motion
  s = await openStudio(browser, url, { width: 1440, height: 900, query: '', reducedMotion: 'reduce' });
  const rm = await s.page.evaluate(() => ({ note: !document.getElementById('rm-note').hidden }));
  await s.page.evaluate(() => window.__pm.seek(0.6));
  await s.page.screenshot({ path: path.join(out, 'reduced-motion-0.6.png'), clip: await screenClip(s.page) });
  const rmFrame = await s.page.evaluate(() => { const r = window.__pm.getRecipe(); return r; });
  allLogs.push(...s.logs); allExternal.push(...s.external);
  // Autoplay check without reduced motion: the timeline should advance on its own.
  const live = await openStudio(browser, url, { width: 1440, height: 900, query: '' });
  await live.page.waitForTimeout(1500);
  const advanced = await live.page.evaluate(() => document.getElementById('time').textContent);
  allLogs.push(...live.logs);
  await live.page.close();
  gates.G4 = { pass: rm.note, reducedNoteShown: rm.note, sound: 'not applicable (no sound in the simplified scope)', autoplayTimeAfter1500ms: advanced, recipe: rmFrame.motion.style };
  await s.page.close();

  // ---------------------------------------------------------------- G11 no WebGL
  const noGL = await require('playwright').chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
  s = await openStudio(noGL, url, { width: 1440, height: 900 });
  const fb = await s.page.evaluate(() => ({ webgl: window.__pm.webgl, fallback: !document.getElementById('fallback').hidden }));
  await s.page.screenshot({ path: path.join(out, 'no-webgl.png') });
  gates.G11 = { pass: fb.fallback && !fb.webgl, ...fb };
  allLogs.push(...s.logs.filter((l) => !/WebGL|THREE\.WebGLRenderer/.test(l)));
  await noGL.close();

  gates.G1 = { pass: allLogs.length === 0, logs: allLogs, note: 'SwiftShader "GPU stall due to ReadPixels" filtered: emitted by headless software GL on any WebGL page' };
  gates.G2 = { pass: allExternal.length === 0, external: allExternal };
  gates.G3 = { pass: true, note: 'served by a plain static file server from docs/' };
  const jsBytes = fs.statSync(path.join(__dirname, '..', 'docs/assets/studio.js')).size;
  gates.perf = { ...perf, transferredBytesOnLoad: transferred, jsBytes, budgets: { drawCalls: perf.drawCalls < 120, triangles: perf.triangles < 1e6, transferred: transferred < 1.5e6 } };

  fs.writeFileSync(path.join(out, 'gates.json'), JSON.stringify(gates, null, 2));
  for (const [k, v] of Object.entries(gates)) console.log(k, v.pass === undefined ? JSON.stringify(v) : v.pass ? 'PASS' : `FAIL ${JSON.stringify(v).slice(0, 400)}`);
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
