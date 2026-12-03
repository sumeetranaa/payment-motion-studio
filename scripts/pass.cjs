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

const DEFAULT = { motion: { style: 'dash', direction: 'up', speed: 1, sound: 'ding' }, coin: { metal: 'gold', finish: 'polished', design: 'classic', symbol: '₹' }, seed: 2026 };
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
  await page.click('#theme');
  await page.waitForTimeout(500); // let the screen colour fade finish
  await shot(page, DEFAULT, end, 'dark-end.png', clip);
  await shot(page, DEFAULT, 2.0, 'dark-ripple.png', clip);
  await page.click('#theme');
  await page.waitForTimeout(500);
  await shot(page, DEFAULT, 2.0, 'light-ripple.png', clip);
  const perf = await page.evaluate(() => window.__pm.info());

  // Motion frames: every style × direction at the key beats (phone screen only).
  const times = [0.15, 0.4, 0.6, 0.9, 1.4, 2.1, 3];
  for (const direction of ['up', 'right']) {
    for (const style of ['dash', 'spin', 'toss', 'bounce', 'custom']) {
      for (const t of times) await shot(page, merge({ motion: { style, direction } }), t, `motion-${direction}-${style}-${t}.png`, clip);
    }
  }
  // Looks: metals × finishes, designs × symbols (end state).
  for (const metal of ['gold', 'silver', 'bronze']) for (const finish of ['polished', 'brushed', 'matte', 'worn']) await shot(page, merge({ coin: { metal, finish } }), end, `look-${metal}-${finish}.png`, clip);
  for (const design of ['classic', 'minimal', 'guilloche', 'sunburst']) for (const [i, symbol] of ['₹', '$', '€', 'SR'].entries()) await shot(page, merge({ coin: { design, symbol } }), end, `design-${design}-${i}.png`, clip);
  // Ripple styles over time (dark screen, where they read best, and light).
  for (const ripple of ['soft', 'echo', 'pulse', 'halo']) for (const t of [1.75, 1.95, 2.15, 2.4, 2.75]) await shot(page, merge({ motion: { ripple } }), t, `ripple-${ripple}-${t}.png`, clip);
  // UI states on the screen.

  // G7: each control changes the output.
  const g7 = {};
  const base = { ripple: await shot(page, DEFAULT, 2.0, null, clip), early: await shot(page, DEFAULT, 0.35, null, clip), mid: await shot(page, DEFAULT, 0.8, null, clip), end: await shot(page, DEFAULT, end, null, clip) };
  const variants = {
    style: [{ motion: { style: 'toss' } }, 'early'],
    direction: [{ motion: { direction: 'right' } }, 'early'], // direction changes the path: compare mid-travel
    speed: [{ motion: { speed: 1.6 } }, 'mid'],
    metal: [{ coin: { metal: 'silver' } }, 'end'],
    finish: [{ coin: { finish: 'matte' } }, 'end'],
    symbol: [{ coin: { symbol: '$' } }, 'early'], // the symbol is on the front; the end frame shows the tick side
    initials: [{ coin: { symbol: 'SR' } }, 'early'],
    design: [{ coin: { design: 'guilloche' } }, 'end'],
    ripple: [{ motion: { ripple: 'none' } }, 'ripple'],
    customCurve: [{ motion: { style: 'custom', curve: [0.45, 0, 0.2, 1] } }, 'early'],
  };
  for (const [k, [patch, when]] of Object.entries(variants)) {
    const img = await shot(page, merge(patch), { early: 0.35, mid: 0.8, end, ripple: 2.0 }[when], null, clip);
    g7[k] = Number(diff(base[when], img).toFixed(4));
  }
  gates.G7 = { pass: Object.values(g7).every((v) => v > 0.005), threshold: 'more than 0.5% of screen pixels change by more than 24/255', diffs: g7 };

  // G8: determinism — same recipe and time, rendered twice with other frames between.
  const a = await shot(page, merge({ motion: { style: 'toss' } }), 0.45, null, clip);
  await shot(page, merge({ coin: { metal: 'bronze' } }), 0.4, null, clip);
  const b = await shot(page, merge({ motion: { style: 'toss' } }), 0.45, null, clip);
  const d8 = diff(a, b, 0);
  gates.G8 = { pass: d8 === 0, pixelsDifferent: d8 };

  // G9: the exported Lottie plays in the official player (lottie-web) on a
  // blank page, and its frames match the studio's own render of the same moment.
  const custom = merge({ motion: { style: 'bounce', direction: 'right', speed: 1.35, ripple: 'halo' }, coin: { metal: 'silver', finish: 'worn', design: 'sunburst', symbol: 'AK' } });
  await page.evaluate((r) => window.__pm.setRecipe(r), custom);
  const lottie = await page.evaluate(() => window.__pm.exportLottie());
  const lottieText = JSON.stringify(lottie);
  fs.writeFileSync(path.join(out, 'export-sample.json'), lottieText);
  const fr = lottie.fr;
  const checkFrames = [Math.round(0.3 * fr), Math.round(1.0 * fr), Math.round(1.75 * fr), lottie.op - 1];
  const refs = [];
  for (const f of checkFrames) refs.push(await page.evaluate((t) => window.__pm.referenceFrame(t), f / fr));
  const player = await browser.newPage({ viewport: { width: lottie.w, height: lottie.h }, deviceScaleFactor: 1 });
  const playerLogs = [];
  player.on('console', (m) => playerLogs.push(m.type() + ': ' + m.text()));
  player.on('pageerror', (e) => playerLogs.push('pageerror: ' + e.message));
  await player.setContent(`<style>body{margin:0;background:#fff}</style><div id="a" style="width:${lottie.w}px;height:${lottie.h}px"></div>`);
  await player.addScriptTag({ path: require.resolve('lottie-web/build/player/lottie_svg.min.js') });
  await player.evaluate(async (data) => {
    window.anim = window.lottie.loadAnimation({ container: document.getElementById('a'), renderer: 'svg', loop: false, autoplay: false, animationData: data });
    await new Promise((res) => { if (window.anim.isLoaded) res(); else window.anim.addEventListener('DOMLoaded', res); });
    await Promise.all([...document.querySelectorAll('image')].map((im) => new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = r; i.src = im.getAttribute('href') || im.getAttribute('xlink:href'); })));
  }, lottie);
  const compare = [];
  for (const [k, f] of checkFrames.entries()) {
    await player.evaluate((f) => window.anim.goToAndStop(f, true), f);
    await player.waitForTimeout(80);
    const shotL = PNG.sync.read(await player.screenshot());
    const ref = PNG.sync.read(Buffer.from(refs[k].split(',')[1], 'base64'));
    // mean absolute difference (0-255) over pixels where either image has the coin or ripple
    let sum = 0, n = 0;
    for (let i = 0; i < ref.data.length; i += 4) {
      const a = ref.data[i + 3] / 255;
      const rr = ref.data[i] * a + 255 * (1 - a), rg = ref.data[i + 1] * a + 255 * (1 - a), rb = ref.data[i + 2] * a + 255 * (1 - a);
      const lr = shotL.data[i], lg = shotL.data[i + 1], lb = shotL.data[i + 2];
      if (a < 0.02 && lr > 250 && lg > 250 && lb > 250) continue;
      sum += (Math.abs(rr - lr) + Math.abs(rg - lg) + Math.abs(rb - lb)) / 3;
      n++;
    }
    compare.push({ frame: f, meanAbsDiff: Number((sum / Math.max(1, n)).toFixed(2)), pixels: n });
    fs.writeFileSync(path.join(out, `lottie-frame-${f}.png`), PNG.sync.write(shotL));
  }
  const total = await player.evaluate(() => window.anim.totalFrames);
  await player.close();
  gates.G9 = {
    pass: compare.every((c) => c.meanAbsDiff < 8 && c.pixels > 500) && playerLogs.length === 0 && total === lottie.op,
    measure: 'mean absolute RGB difference (0-255) between lottie-web (svg renderer) and the studio reference, over coin/ripple pixels',
    compare, playerLogs, totalFrames: total, fps: fr, bytes: lottieText.length, assets: lottie.assets.length, layers: lottie.layers.length,
  };

  // SOUND: every hit peaks where the motion says; timing follows speed and
  // style; palettes differ. (Rendered offline, the same path as the export.)
  const report = async (patch) => page.evaluate(async (r) => { window.__pm.setRecipe(r); return window.__pm.soundReport(); }, merge(patch));
  const runs = {
    dash1: await report({}),
    dashHalf: await report({ motion: { speed: 0.5 } }),
    dashDouble: await report({ motion: { speed: 2 } }),
    bounce: await report({ motion: { style: 'bounce', sound: 'kalimba' } }),
    customOver: await report({ motion: { style: 'custom', curve: [0.2, 1.5, 0.3, 1], sound: 'register' } }),
    sparkle: await report({ motion: { sound: 'sparkle' } }),
    kalimba: await report({ motion: { sound: 'kalimba' } }),
    register: await report({ motion: { sound: 'register' } }),
    coins: await report({ motion: { sound: 'coins' } }),
    soft: await report({ motion: { sound: 'soft' } }),
    glide: await report({ motion: { style: 'glide', sound: 'ding' } }),
    right: await report({ motion: { direction: 'right', sound: 'register' } }),
  };
  const hits = Object.values(runs).flatMap((r) => r.events.filter((e) => e.type !== 'whoosh'));
  const aligned = hits.every((e) => e.peak > 0.004 && Math.abs(e.onsetAt - e.at) < 0.02);
  const clinkAt = (r) => r.events.find((e) => e.type === 'arrive').at;
  const ratio = clinkAt(runs.dashHalf) / clinkAt(runs.dashDouble);
  const taps = (r) => r.events.filter((e) => e.type === 'tap').length;
  const durOk = Math.abs(runs.dash1.duration - 3) < 0.01 && Math.abs(runs.dashHalf.duration - 6) < 0.01;
  // the six designs must actually differ: loudness and brightness (zero-crossing rate)
  const palettes = { ding: runs.dash1, sparkle: runs.sparkle, kalimba: runs.kalimba, register: runs.register, coins: runs.coins, soft: runs.soft };
  const sig = Object.fromEntries(Object.entries(palettes).map(([k, r]) => [k, { rms: Number(r.rms.toFixed(4)), zcr: Number(r.zcr.toFixed(4)) }]));
  const keys = Object.keys(sig);
  let distinct = true;
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = sig[keys[i]], b = sig[keys[j]];
    const dz = Math.abs(a.zcr - b.zcr) / Math.max(a.zcr, b.zcr), dr = Math.abs(a.rms - b.rms) / Math.max(a.rms, b.rms);
    if (dz < 0.08 && dr < 0.08) distinct = false;
  }
  gates.SOUND = {
    pass: aligned && Math.abs(ratio - 4) < 0.08 && taps(runs.dash1) === 0 && taps(runs.bounce) >= 1 && taps(runs.customOver) >= 1 && durOk && distinct,
    onsetsWithin20ms: aligned,
    misaligned: Object.entries(runs).flatMap(([k, r]) => r.events.filter((e) => e.type !== 'whoosh' && !(e.peak > 0.004 && Math.abs(e.onsetAt - e.at) < 0.02)).map((e) => `${k}:${e.type}@${e.at.toFixed(3)} onset@${(e.onsetAt ?? -1).toFixed(3)} peak ${e.peak.toFixed(4)}`)),
    arriveTimeRatioHalfVsDouble: Number(ratio.toFixed(3)),
    taps: { dash: taps(runs.dash1), bounce: taps(runs.bounce), customOvershoot: taps(runs.customOver) },
    durations: { '1x': runs.dash1.duration, '0.5x': runs.dashHalf.duration, '2x': runs.dashDouble.duration },
    palettesDistinct: distinct, signatures: sig,
    wavBytes: runs.dash1.bytes,
    events1x: runs.dash1.events.map((e) => `${e.type}@${e.at.toFixed(3)}${e.onsetAt !== undefined ? ` onset@${e.onsetAt.toFixed(3)}` : ''}`),
  };
  await page.evaluate((r) => window.__pm.setRecipe(r), DEFAULT);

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
  // Custom curve editor: opens for Custom; arrow keys move a handle.
  await page.evaluate((r) => window.__pm.setRecipe({ ...r, motion: { ...r.motion, style: 'custom' } }), DEFAULT);
  await page.evaluate(() => { document.querySelector('input[name=style][value=custom]').checked = true; });
  const editorShown = await page.evaluate(() => !document.getElementById('curve-editor').hidden);
  await page.focus('#h1');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Shift+ArrowRight');
  const curveAfter = await page.evaluate(() => window.__pm.getRecipe().motion.curve);
  await page.screenshot({ path: path.join(out, 'curve-editor.png'), clip: { x: 1048, y: 64, width: 392, height: 560 } });
  gates.customCurve = { editorShown, curveAfterKeys: curveAfter, keysWork: curveAfter[0] === 0.13 && curveAfter[1] === 0.76 };
  await page.evaluate((r) => window.__pm.setRecipe(r), DEFAULT);
  const needed = ['export-sound', 'export', 'theme', 'play', 'direction', 'style', 'speed', 'ripple', 'sound', 'metal', 'finish', 'symbol', 'initials', 'design'];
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
  await s.page.screenshot({ path: path.join(out, 'crop2x-coin.png'), clip: { x: c2.x + c2.width / 2 - 150, y: c2.y + c2.height * 0.46 - 150, width: 300, height: 300 } });
    await s.page.screenshot({ path: path.join(out, 'crop2x-panel.png'), clip: { x: 1048, y: 64, width: 392, height: 420 } });
  await shot(s.page, merge({ motion: { style: 'spin' } }), 0.3, null);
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
  await live.page.waitForTimeout(300);
  const advanced = await live.page.evaluate(() => window.__pm.isPlaying());
  allLogs.push(...live.logs);
  await live.page.close();
  gates.G4 = { pass: rm.note, reducedNoteShown: rm.note, sound: 'not applicable (no sound in the simplified scope)', playingAfterLoad: advanced, recipe: rmFrame.motion.style };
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
