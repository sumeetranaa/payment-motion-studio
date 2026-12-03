# Payment Motion Studio

**Open it:** https://sumeetranaa.github.io/payment-motion-studio/

Design the moment after someone pays. A 3D coin launches up the screen (or in from the left), stops in the middle and flips to show a tick, with a choice of ripple in the coin's metal colour. Adjust it, play or scrub it on the timeline under the phone, and export it as a Lottie JSON animation.

![Payment Motion Studio](media/studio.png)

## Controls

Direction · Animation (Dash, Spin, Toss, Bounce, Glide, or Custom with your own bezier curve) · Speed (3 s by default) · Metal (gold, silver, bronze) · Finish (polished, brushed, matte, worn) · Symbol (₹, $, €, £, ¥ or your initials) · Design (classic, minimal, guilloche, sunburst) · Sound (None, Ding, Sparkle, Kalimba, Register, Coins, Soft) · Ripple (None, Soft, Echo, Pulse, Halo)

![The four animations, bottom to top](media/motion.png)

## The export

**Export JSON** downloads `payment-motion.json`, a standard **Lottie** animation. It is tested in lottie-web, the official web player; the iOS and Android Lottie libraries have not been tested yet.
- **Coin:** shown on a transparent background, rendered frame by frame at 2× and 30 fps.
- **Ripple:** vector shapes underneath the coin.
- **Beats:** launch, stop, flip to tick and ripple, stored as Lottie markers.
- **Size:** about 2 MB with the default settings; busier finishes such as worn silver produce larger files.

```js
import lottie from 'lottie-web';
lottie.loadAnimation({ container: el, path: '/payment-motion.json', renderer: 'svg', loop: false, autoplay: true });
```

## Sound

**Export sound** downloads `payment-motion.wav`, the same length as the animation and in sync with its markers. Start both at the same moment in your app. The sounds are generated from the motion: one plays as the coin arrives (and on any bounce) and another as the tick lands. With Coin, a soft swish also follows the coin's speed. They follow your speed, animation style and custom curve.

## How it was built

Everything is generated in code, with no downloaded images, textures or icons:
- **Coin:** a custom lathe shape with a reeded edge. The symbol and the tick are drawn as height maps and turned into normal and roughness maps.
- **Lighting:** a studio light setup built in code.
- **Motion:** one function gives the exact frame for any moment, so the preview and the export always match.

Built with [three.js](https://threejs.org). The built site is plain static files in `docs/`.

The code was written with an AI coding assistant (Claude Code) and directed by Sumeet Rana. Each step was checked against written quality gates and independently reviewed. The decisions, corrections and failures are logged in [`_build/BUILD-LOG.md`](_build/BUILD-LOG.md).

A full case study, with real screenshots from every stage, is in [_build/Payment-Motion-Studio-Case-Study.pdf](_build/Payment-Motion-Studio-Case-Study.pdf).

## Licence

Code: [MIT](LICENSE). Libraries and fonts: [LICENSES.md](LICENSES.md). The coin designs are original.
