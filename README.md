# Payment Motion Studio

**Open it:** https://sumeetranaa.github.io/payment-motion-studio/

Design the two seconds after someone pays. A 3D coin launches up the screen (or in from the left), stops in the middle and turns into a tick. Adjust it, press Play, and export the result as JSON.

![Payment Motion Studio](media/studio.png)

## Controls

Direction · Animation (Dash, Spin, Toss, Bounce) · Speed · Metal (gold, silver, bronze) · Finish (polished, brushed, matte, worn) · Symbol (₹, $, €, £, ¥ or your initials) · Design (classic, minimal, guilloche, sunburst)

![The four animations, bottom to top](media/motion.png)

## The export

**Export JSON** downloads `payment-motion.json`. It contains:
- every setting;
- the timing of each beat in milliseconds (pull back, launch, stop, flip to tick, ring, done);
- the coin's position, rotation and scale at 60 frames per second, plus the progress of the success ring.

The file describes its own coordinate system, so the motion can be rebuilt in any app or engine.

## How it was built

Everything is generated in code, with no downloaded images, textures or icons:
- **Coin:** a custom lathe shape with a reeded edge. The symbol and the tick are drawn as height maps and turned into normal and roughness maps.
- **Lighting:** a studio light setup built in code.
- **Motion:** one function gives the exact frame for any moment, so the preview and the export always match.

Built with [three.js](https://threejs.org). The built site is plain static files in `docs/`.

The code was written with an AI coding assistant (Claude Code) and directed by Sumeet Rana. Each step was checked against written quality gates and independently reviewed. The decisions, corrections and failures are logged in [`_build/BUILD-LOG.md`](_build/BUILD-LOG.md).

A full case study is on Sumeet's portfolio: **TODO: add the link once it is published.**

## Licence

Code: [MIT](LICENSE). Libraries and fonts: [LICENSES.md](LICENSES.md). The coin designs are original.
