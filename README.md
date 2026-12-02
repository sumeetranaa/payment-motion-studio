# Payment Motion Studio

A small browser studio for one moment: the two to three seconds after someone taps **Pay**.

The Pay button collapses into a coin, which rises (or travels in from the left), turns, settles and hands over to "Payment sent". You tune how that feels, then export it as a JSON file to rebuild the same motion in your own app.

**Live demo:** https://sumeetranaa.github.io/payment-motion-studio/

![The studio: phone preview on the left, controls on the right](media/studio.png)

## What you can change

| Control | Options |
| --- | --- |
| Animation | Glide (one turn, soft landing), Flip (two flips and a bounce), Spin (spins fast, then brakes), Pop (squash, pop, spring back) |
| Direction | Bottom to top, Left to right |
| Speed | 0.5× to 2× (2.6 s at 1×) |
| Metal | Gold, Silver, Bronze |
| Finish | Polished, Brushed, Matte, Worn |
| Symbol | ₹ (default), $, €, £, ¥, or your own initials (up to 3 characters) |
| Design | Classic, Minimal, Guilloche, Sunburst |

The preview loops on its own. Use the play button and the timeline to stop on any frame.

![Metals and finishes](media/looks.png)

![Glide, Flip, Spin and Pop over time, bottom to top](media/motion.png)

## Using the export

**Export JSON** downloads `payment-motion.json`, and **Import** loads it back exactly as it was. The file contains:

- `motion` and `coin`: every setting, plus a `seed` and a schema `version`.
- `timeline`: the total duration and named beats in milliseconds (`tap`, `lift`, `travel`, `settle`, `shine`, `sent`). Use them to time your own interface, for example showing the success message at `sent`.
- `keyframes`: the coin's position, rotation (radians, XYZ) and scale sampled at 60 fps. The coordinate system is described in the file itself.

```json
{
  "schema": "payment-motion-studio/recipe",
  "version": 1,
  "motion": { "style": "glide", "direction": "up", "speed": 1 },
  "coin": { "metal": "gold", "finish": "polished", "design": "classic", "symbol": "₹" },
  "seed": 2026,
  "timeline": { "durationMs": 2600, "beats": [{ "id": "tap", "label": "Tap", "atMs": 0 }, "…"] },
  "keyframes": { "fps": 60, "space": "…", "frames": [{ "t": 0, "position": [0, -2.45, 0.6], "rotation": [-0.45, 0, 0], "scale": 0.32 }, "…"] }
}
```

Playing the keyframes on any 3D object, for example in three.js:

```js
const data = await (await fetch('payment-motion.json')).json();
const { fps, frames } = data.keyframes;
const start = performance.now();

function tick(now) {
  const i = Math.min(frames.length - 1, Math.floor(((now - start) / 1000) * fps));
  const f = frames[i];
  coin.position.set(...f.position);
  coin.rotation.set(...f.rotation);
  coin.scale.setScalar(f.scale);
  if (i < frames.length - 1) requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
```

## How it was built

Everything you see is generated in code. There are no image, texture, environment-map or icon downloads:

- **Coin shape:** a custom lathe profile with a raised rim and a reeded edge built as real geometry.
- **Relief:** the symbol, beads and patterns are drawn on a canvas as a height map. That height map is turned into normal, ambient-occlusion and roughness maps.
- **Lighting:** a studio environment made of a gradient dome and softboxes, prefiltered with three.js `PMREMGenerator`.
- **Motion:** one pure function, `frameAt(recipe, t)`. It makes playback, scrubbing and export agree frame for frame.

Built with [three.js](https://threejs.org) and bundled with esbuild into the static `docs/` folder, which GitHub Pages serves as-is.

The code was written with an AI coding assistant (Claude Code) and directed by Sumeet Rana. Every build was checked against written quality gates: zero console errors, no third-party requests, keyboard access and axe-core, deterministic frames, and an export-and-import round trip that reproduces the identical frame. The assistant's work was also scored by an independent reviewer. The decisions, corrections and failures are logged in [`_build/BUILD-LOG.md`](_build/BUILD-LOG.md).

A full case study is on Sumeet's portfolio: **TODO: add the case-study link once it is published.**

## Run it locally

```bash
npm install
npm run build      # writes docs/
npx serve docs     # or any static file server
```

`scripts/pass.cjs` runs the screenshot and gate checks. It needs Playwright with Chromium.

## Licence

Code: [MIT](LICENSE). Third-party libraries and fonts: [LICENSES.md](LICENSES.md). The coin designs are original. No real coin, banknote or brand mark is reproduced.
