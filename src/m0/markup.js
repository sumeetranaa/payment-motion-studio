// Studio markup for the Milestone 0 direction stills. Same structure for all
// three directions; the look comes from the theme stylesheet.

import { icons, checkMark, aurelMark } from '../ui/icons.js';

const DIRS = {
  a: { name: 'Paper Studio', note: 'Direction A' },
  b: { name: 'Night Vault', note: 'Direction B' },
  c: { name: "Teller's Counter", note: 'Direction C' },
};

const seg = (name, items, active) =>
  `<div class="seg" role="radiogroup" aria-label="${name}">${items
    .map((it) => `<button role="radio" aria-checked="${it === active}" class="${it === active ? 'on' : ''}">${it}</button>`)
    .join('')}</div>`;

export function studioMarkup(dir) {
  const d = DIRS[dir];
  return `
<div class="studio" data-dir="${dir}">
  <header class="bar">
    <div class="brand"><span class="wordmark">Payment Motion Studio</span><span class="dirtag">${d.note} · ${d.name}</span></div>
    <div class="bar-actions">
      <button class="btn-quiet" aria-label="Mute sound">${icons.speaker()}<span>Mute</span></button>
      <button class="btn-primary">${icons.export()}<span>Export</span></button>
    </div>
  </header>

  <main class="stage" id="stage">
    <div class="surface" aria-hidden="true"></div>
    <div class="phone" id="phone">
      <div class="screen">
        <div class="status"><span class="clock">14:32</span><span class="sys">${icons.signal()}${icons.battery()}</span></div>
        <div class="nav"><span></span><span>Payment</span><span></span></div>
        <div class="merchant">
          <div class="mlogo" aria-hidden="true">K</div>
          <div class="mtext"><b>Kiln Coffee Roasters</b><span>Order 0418 · 2 items</span></div>
        </div>
        <div class="result">
          ${checkMark(60)}
          <p class="result-label">Payment complete</p>
        </div>
        <p class="amount"><span class="cur">$</span>24<span class="dec">.80</span></p>
        <dl class="details">
          <div><dt>Paid with</dt><dd><span class="aurel">${aurelMark(16)}</span>Aurel Metal •••• 4821</dd></div>
          <div><dt>Time</dt><dd>2 Dec 2026, 14:32</dd></div>
          <div><dt>Reference</dt><dd class="mono">PMS-7Q4K-2R9D</dd></div>
        </dl>
        <div class="actions">
          <button class="p-primary">Done</button>
          <button class="p-ghost">${icons.receipt()}Share receipt</button>
        </div>
      </div>
    </div>
    <canvas id="gl" aria-label="Gold coin landing next to the payment screen" role="img"></canvas>
  </main>

  <aside class="panel" aria-label="Controls">
    <section><h2><i>01</i>Object</h2>${seg('Object', ['Coin', 'Note', 'Card', 'Stack'], 'Coin')}</section>
    <section><h2><i>02</i>Motion</h2>
      <ul class="presets">
        <li class="on"><b>Edge spin</b><span>Spins on its rim, drops flat, light sweeps the relief</span></li>
        <li><b>Toss</b><span>Flips high, catches, lands face up</span></li>
        <li><b>Roll in</b><span>Rolls across the counter and topples</span></li>
      </ul>
    </section>
    <section><h2><i>03</i>Palette</h2>
      <div class="swatches">
        <button class="sw on" style="--a:#f3d27a;--b:#a86f1c" aria-label="Classic gold"></button>
        <button class="sw" style="--a:#f4c3a6;--b:#9a5a44" aria-label="Rose gold"></button>
        <button class="sw" style="--a:#f2f1ec;--b:#8d8c86" aria-label="Silver"></button>
        <button class="sw" style="--a:#d9c48a;--b:#5d4a22" aria-label="Old brass"></button>
        <button class="sw" style="--a:#b9c6d6;--b:#3e4b5c" aria-label="Blued steel"></button>
        <span class="swname">Classic gold</span>
      </div>
    </section>
    <section><h2><i>04</i>Finish</h2>${seg('Finish', ['Polished', 'Brushed', 'Matte', 'Worn'], 'Polished')}</section>
    <section><h2><i>05</i>Graphic</h2>
      <div class="graphics">
        <button class="gr on" aria-label="Compass star"><svg viewBox="0 0 24 24"><path d="M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" fill="currentColor"/></svg></button>
        <button class="gr" aria-label="Heron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 4c2 0 3 1.5 2 3.5-1 2 0 4 3 5l5 1.5M10 12l-1 8M13 13l1 7"/></svg></button>
        <button class="gr" aria-label="Laurel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 21C6 17 5 10 8 4M12 21c6-4 7-11 4-17M7 9l-2.5-1M6.6 13.5 4 13M16.9 9l2.5-1M17.4 13.5 20 13"/></svg></button>
        <label class="initial"><span>Initial</span><input value="S" maxlength="3" aria-label="Your initial"></label>
      </div>
    </section>
    <section><h2><i>06</i>Speed</h2><div class="slider"><input type="range" min="0.5" max="2" step="0.05" value="1" aria-label="Speed"><output>1.00×</output></div></section>
    <section><h2><i>07</i>Direction</h2>${seg('Direction', ['From left', 'From right', 'From above'], 'From left')}</section>
    <section><h2><i>08</i>Sound</h2>
      <div class="soundrow">${seg('Sound palette', ['Chime', 'Bell', 'Soft', 'Off'], 'Chime')}
        <div class="slider vol"><input type="range" min="0" max="1" step="0.01" value="0.7" aria-label="Volume"></div>
      </div>
    </section>
  </aside>

  <footer class="timeline" aria-label="Timeline">
    <button class="transport" aria-label="Play">${icons.play()}</button>
    <span class="tc"><b>00:01.48</b> / 00:03.20</span>
    <div class="track">
      <div class="beats">
        <span style="left:0%">Arrive</span>
        <span style="left:9%">Anticipate</span>
        <span style="left:22%">Spin</span>
        <span style="left:46%" class="now">Drop</span>
        <span style="left:56%">Bounce</span>
        <span style="left:66%">Sweep</span>
        <span style="left:78%">Success</span>
      </div>
      <div class="rail"><div class="fill" style="width:46%"></div><div class="head" style="left:46%"></div></div>
    </div>
    ${seg('Result', ['Success', 'Failure'], 'Success')}
  </footer>
</div>`;
}
