// Sound, synthesised with the Web Audio API (no recorded samples).
//
// Every sound is placed from the motion itself, so it always matches:
//  - arrive: when the coin reaches the middle; a softer repeat on each real
//    bounce (Bounce, or an overshooting custom curve);
//  - done: as the tick face lands;
//  - (Coin only) a soft swish that follows the coin's speed frame by frame.
// Notes keep their natural length at any speed; only their timing moves.
// The same scheduling function drives live playback and the exported WAV.

import { frameAt, durationOf, T, TIME } from './motion.js';
import { mulberry32 } from '../core/rand.js';

// Five sound designs with genuinely different character. Each names which
// instrument plays on the coin's arrival, on any later bounce, and on "done"
// (the tick landing). All share a little soft room reverb.
export const SOUND_STYLES = {
  none: { label: 'None' },
  chime: { label: 'Chime', arrive: ['bell', 1568, 0.07], tap: null, done: ['chime', 0.3], whoosh: 0, reverb: 0.22 },
  marimba: { label: 'Marimba', arrive: ['marimba', 523.25, 0.18], tap: ['marimba', 523.25, 0.08], done: ['arpeggio', 0.34], whoosh: 0, reverb: 0.16 },
  glass: { label: 'Glass', arrive: ['glass', 2093, 0.05], tap: ['glass', 2093, 0.03], done: ['glassTing', 0.3], whoosh: 0, reverb: 0.3 },
  coin: { label: 'Coin', arrive: ['clink', 1400, 0.42], tap: ['clink', 1400, 0.16], done: ['ting', 0.24], whoosh: 0.2, reverb: 0.12 },
  pop: { label: 'Pop', arrive: ['pop', 700, 0.3], tap: ['pop', 900, 0.12], done: ['doublePop', 0.32], whoosh: 0, reverb: 0.1 },
};

// Coin pitch follows the metal: bronze lower, silver brighter.
const METAL_PITCH = { gold: 1, silver: 1.2, bronze: 0.8 };

// When each sound happens, derived from the motion (seconds from t = 0).
export function soundEvents(recipe, { reducedMotion = false } = {}) {
  const speed = recipe.motion.speed;
  const at = (base) => (base * TIME) / speed;
  const events = [];
  if (!reducedMotion) {
    // Find arrivals by scanning the path: each time the coin reaches (or
    // comes back to) its resting point.
    const d = durationOf(recipe);
    const step = 1 / 240;
    let prev = frameAt(recipe, 0).travel;
    let arrivals = 0;
    let swing = 0; // how far the coin went past / back since the last arrival
    const launch = at(T.launch);
    for (let t = launch; t < at(T.flipA) && arrivals < 3; t += step) {
      const k = frameAt(recipe, t).travel;
      swing = Math.max(swing, Math.abs(k - 1));
      const crossed = (prev < 1 && k >= 1) || (prev > 1 && k <= 1);
      // the first arrival always counts; later ones only if the coin really
      // travelled back out (a bounce), not a tiny settle
      if (crossed && (arrivals === 0 || swing > 0.06)) {
        events.push({ type: arrivals === 0 ? 'arrive' : 'tap', at: t, gain: arrivals === 0 ? 1 : 1 / arrivals });
        arrivals++;
        swing = 0;
      }
      prev = k;
    }
    const firstArrival = events.length ? events[0].at : at(T.flipA);
    events.unshift({ type: 'whoosh', at: launch, until: Math.min(d, firstArrival + 0.04) });
  }
  events.push({ type: 'done', at: at(T.flipB) - 0.06 });
  return events;
}

// Schedule all sounds into an AudioContext (live) or OfflineAudioContext
// (export). Returns the nodes so a live playback can be stopped.
export function scheduleSound(ctx, destination, recipe, startAt, { reducedMotion = false } = {}) {
  const style = SOUND_STYLES[recipe.motion.sound] || SOUND_STYLES.none;
  if (!style.done) return [];
  const pitch = recipe.motion.sound === 'coin' ? METAL_PITCH[recipe.coin.metal] || 1 : 1;
  const nodes = [];
  const rng = mulberry32((recipe.seed || 1) + 7);

  // dry + a little reverb → gentle compressor → out
  const master = ctx.createGain();
  master.gain.value = 0.85;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  const bus = ctx.createGain();
  const wet = ctx.createGain();
  wet.gain.value = style.reverb;
  const verb = ctx.createConvolver();
  verb.buffer = roomImpulse(ctx, rng);
  bus.connect(master);
  bus.connect(verb).connect(wet).connect(master);
  master.connect(comp).connect(destination);
  nodes.push(master, comp, bus, wet, verb);

  const play = (spec, t0, gainScale = 1) => {
    if (!spec) return;
    const [kind, a, b] = spec;
    if (kind === 'bell' || kind === 'glass' || kind === 'marimba') tone(ctx, bus, t0, kind, a * pitch, b * gainScale, nodes);
    if (kind === 'clink') metalHit(ctx, bus, t0, a * pitch, b * gainScale, nodes);
    if (kind === 'pop') pop(ctx, bus, t0, a, b * gainScale, nodes);
    if (kind === 'chime') { tone(ctx, bus, t0, 'bell', 1318.5, a, nodes); tone(ctx, bus, t0 + 0.12, 'bell', 1975.5, a * 0.9, nodes); }
    if (kind === 'arpeggio') [[523.25, 0], [659.25, 0.085], [783.99, 0.17]].forEach(([f, dt], i) => tone(ctx, bus, t0 + dt, 'marimba', f, a * (i === 2 ? 1 : 0.8), nodes));
    if (kind === 'glassTing') { tone(ctx, bus, t0, 'glass', 1567.98, a, nodes); tone(ctx, bus, t0 + 0.02, 'glass', 3135.96, a * 0.25, nodes); }
    if (kind === 'ting') metalHit(ctx, bus, t0, 2900 * pitch, a, nodes, true);
    if (kind === 'doublePop') { pop(ctx, bus, t0, 650, a, nodes); pop(ctx, bus, t0 + 0.09, 980, a * 0.85, nodes); }
  };

  for (const ev of soundEvents(recipe, { reducedMotion })) {
    const t0 = startAt + ev.at;
    if (ev.type === 'whoosh' && style.whoosh) whoosh(ctx, bus, recipe, ev, startAt, style.whoosh, rng, nodes);
    if (ev.type === 'arrive') play(style.arrive, t0);
    if (ev.type === 'tap') play(style.tap, t0, ev.gain);
    if (ev.type === 'done') play(style.done, t0);
  }
  return nodes;
}

// A small, soft room: exponentially decaying stereo noise (seeded).
function roomImpulse(ctx, rng) {
  const len = Math.floor(ctx.sampleRate * 1.1);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      d[i] = (rng() * 2 - 1) * Math.exp(-t * 4.2) * (t < 0.008 ? t / 0.008 : 1);
    }
  }
  return buf;
}

// Pitched instruments built from a few sine partials:
//  bell    — pure tone with a soft octave, medium decay (the classic ding)
//  glass   — very pure, two slightly detuned sines that shimmer, long tail
//  marimba — warm fundamental, quick 4th partial (the wooden "tok"), short
function tone(ctx, out, t0, kind, f, level, nodes) {
  const voices = {
    bell: [[1, 1, 0.9], [2, 0.18, 0.4], [3.01, 0.05, 0.2]],
    glass: [[1, 0.6, 1.6], [1.0035, 0.6, 1.6], [2.0, 0.08, 0.6]],
    marimba: [[1, 1, 0.45], [3.93, 0.28, 0.06], [9.8, 0.06, 0.02]],
  }[kind];
  const attack = kind === 'marimba' ? 0.003 : kind === 'glass' ? 0.006 : 0.008;
  for (const [ratio, amp, decay] of voices) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f * ratio;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(level * amp, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 3);
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + decay * 3 + 0.03);
    nodes.push(o, g);
  }
}

// A soft, rounded pop: a sine that drops quickly in pitch.
function pop(ctx, out, t0, f, level, nodes) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(f, t0);
  o.frequency.exponentialRampToValueAtTime(f * 0.32, t0 + 0.07);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(level, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + 0.18);
  nodes.push(o, g);
}

// Band-passed noise whose level and brightness follow the coin's speed.
function whoosh(ctx, out, recipe, ev, startAt, level, rng, nodes) {
  const dur = Math.max(0.05, ev.until - ev.at);
  const len = Math.ceil(dur * ctx.sampleRate);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = rng() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.9;
  const g = ctx.createGain();
  // sample the coin's speed along the flight
  const n = Math.max(8, Math.ceil(dur * 120));
  const gains = new Float32Array(n), freqs = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = ev.at + (i / (n - 1)) * dur;
    const s = Math.min(1, frameAt(recipe, t).trail * 1.4);
    const fade = Math.min(1, i / 3) * Math.min(1, (n - 1 - i) / 3);
    gains[i] = level * s ** 1.3 * fade;
    freqs[i] = 350 + 2600 * s;
  }
  const t0 = startAt + ev.at;
  g.gain.setValueAtTime(0, t0);
  g.gain.setValueCurveAtTime(gains, t0, dur);
  bp.frequency.setValueCurveAtTime(freqs, t0, dur);
  let tail = g;
  // left to right: the sound travels across the stereo field too
  if (recipe.motion.direction === 'right' && ctx.createStereoPanner) {
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.6, t0);
    pan.pan.linearRampToValueAtTime(0, t0 + dur);
    g.connect(pan);
    tail = pan;
    nodes.push(pan);
  }
  src.connect(bp).connect(g);
  tail.connect(out);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
  nodes.push(src, bp, g);
}

// Inharmonic partials with fast, staggered decays: reads as struck metal.
function metalHit(ctx, out, t0, f0, level, nodes, light = false) {
  const partials = light
    ? [[1, 1, 0.28], [2.41, 0.35, 0.12]]
    : [[1, 1, 0.38], [2.76, 0.55, 0.2], [5.4, 0.3, 0.1], [8.93, 0.14, 0.05]];
  for (const [ratio, amp, decay] of partials) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f0 * ratio;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(level * amp, t0 + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 3);
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + decay * 3 + 0.02);
    nodes.push(o, g);
  }
}

// Render the whole sound offline and encode a 16-bit stereo WAV.
export async function renderWav(recipe) {
  const rate = 44100;
  const d = durationOf(recipe);
  const ctx = new OfflineAudioContext(2, Math.ceil(d * rate), rate);
  scheduleSound(ctx, ctx.destination, recipe, 0);
  const buf = await ctx.startRendering();
  return { wav: encodeWav(buf), buffer: buf };
}

function encodeWav(buf) {
  const ch = buf.numberOfChannels, len = buf.length, rate = buf.sampleRate;
  const bytes = 44 + len * ch * 2;
  const view = new DataView(new ArrayBuffer(bytes));
  const str = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, bytes - 8, true); str(8, 'WAVE');
  str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, ch, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * ch * 2, true); view.setUint16(32, ch * 2, true); view.setUint16(34, 16, true);
  str(36, 'data'); view.setUint32(40, len * ch * 2, true);
  const chans = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, chans[c][i]));
    view.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    o += 2;
  }
  return new Blob([view], { type: 'audio/wav' });
}
