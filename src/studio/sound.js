// Sound, synthesised with the Web Audio API (no recorded samples).
//
// Every sound is placed from the motion itself, so it always matches:
//  - whoosh: its loudness and brightness follow the coin's speed frame by
//    frame (stretches when slowed down, follows a custom curve exactly);
//  - clink: when the coin arrives; a softer tap on each later arrival
//    (bounce, or an overshooting custom curve). Impacts keep their natural
//    length at any speed; only their timing moves, like a real coin;
//  - ting: as the tick face lands; chime: a two-note rising "done".
// The same scheduling function drives live playback and the exported WAV.

import { frameAt, durationOf, T, TIME } from './motion.js';
import { mulberry32 } from '../core/rand.js';

export const SOUND_STYLES = {
  none: { label: 'None' },
  soft: { label: 'Soft', whoosh: 0.22, clink: 0.2, ting: 0.12, chime: 0.17 },
  metallic: { label: 'Metallic', whoosh: 0.26, clink: 0.45, ting: 0.3, chime: 0.09 },
  chime: { label: 'Chime', whoosh: 0.12, clink: 0.12, ting: 0.14, chime: 0.32 },
};

// Bronze rings lower, silver brighter.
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
        events.push({ type: arrivals === 0 ? 'clink' : 'tap', at: t, gain: arrivals === 0 ? 1 : 0.45 / arrivals });
        arrivals++;
        swing = 0;
      }
      prev = k;
    }
    const firstArrival = events.length ? events[0].at : at(T.flipA);
    events.unshift({ type: 'whoosh', at: launch, until: Math.min(d, firstArrival + 0.04) });
  }
  const land = at(T.flipB) - 0.06;
  events.push({ type: 'ting', at: land });
  events.push({ type: 'chime', at: land + 0.08 });
  return events;
}

// Schedule all sounds into an AudioContext (live) or OfflineAudioContext
// (export). Returns the nodes so a live playback can be stopped.
export function scheduleSound(ctx, destination, recipe, startAt, { reducedMotion = false } = {}) {
  const style = SOUND_STYLES[recipe.motion.sound] || SOUND_STYLES.none;
  if (!style.chime) return [];
  const pitch = METAL_PITCH[recipe.coin.metal] || 1;
  const nodes = [];
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 4;
  master.connect(comp).connect(destination);
  nodes.push(master, comp);
  const rng = mulberry32(recipe.seed || 1);

  for (const ev of soundEvents(recipe, { reducedMotion })) {
    const t0 = startAt + ev.at;
    if (ev.type === 'whoosh') whoosh(ctx, master, recipe, ev, startAt, style.whoosh, rng, nodes);
    if (ev.type === 'clink' || ev.type === 'tap') metalHit(ctx, master, t0, 1400 * pitch, style.clink * ev.gain, nodes);
    if (ev.type === 'ting') metalHit(ctx, master, t0, 2900 * pitch, style.ting, nodes, true);
    if (ev.type === 'chime') chime(ctx, master, t0, style.chime, nodes);
  }
  return nodes;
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

// A clean rising interval (a fifth) for "done".
function chime(ctx, out, t0, level, nodes) {
  for (const [f, dt] of [[1318.5, 0], [1975.5, 0.11]]) {
    for (const [type, amp] of [['sine', 1], ['triangle', 0.18]]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0 + dt);
      g.gain.linearRampToValueAtTime(level * amp, t0 + dt + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.75);
      o.connect(g).connect(out);
      o.start(t0 + dt);
      o.stop(t0 + dt + 0.8);
      nodes.push(o, g);
    }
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
