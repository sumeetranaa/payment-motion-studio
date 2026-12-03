# State

- **Milestone:** M1, after Sumeet's fourth correction (ripple styles).
- **Status:** pass 13 live at https://sumeetranaa.github.io/payment-motion-studio/. WAITING for Sumeet.
- **Verified on the live link (headless Chromium):** opens the studio; 3.0 s default; Animation and light/dark switch work; Export downloads a 2.08 MB Lottie (v5.7.4, 30 fps, 90 frames, 368×822, 6 markers) that plays in lottie-web with a clean console; frames are transparent.
- **Gates (pass 13):** G1–G11 all pass. G9 = exported Lottie (Halo ripple) in lottie-web matches the studio frame for frame (0/255).
- **Ripple styles:** None, Soft (default), Echo, Pulse, Halo. Live-verified: Echo export 2.10 MB, ripple layer present, plays clean in lottie-web.
- **Not yet independently reviewed:** passes 9–13.
- **Panel fit:** all controls visible at 1440×900 and 1920×1080; panel scrolls at 1366×768.

## Open
- Lottie not yet tested in LottieFiles' web preview, lottie-ios or lottie-android.
- Speed trail is not included in the Lottie (coin + ripple only, as asked: "only coin").
- Export takes ~20 s in headless software rendering; expected a few seconds on a real GPU (unmeasured).

## Glow redesign (pass g1-01, all gates pass)
- Sumeet picked theme 5 (Glow) from `_build/themes/`. Applied as one block at the end of studio.css: warm light behind frosted-glass header, cards and timeline; Manrope UI font (added to build + LICENSES); gold gradient only on the mark, speed fill and timeline fill.
- Panel: four numbered cards (1 Motion: Direction, Animation incl. Custom + curve editor, Speed; 2 Ripple; 3 Sound; 4 Coin: Metal, Finish, Symbol, Design), each with a one-line description and one info icon (#info pop-up beside the panel).
- No summary chips, no separate Replay. The Play button became a timeline bar under the phone: play / pause / replay in one button (#play, data-mode), a scrubber (#scrub) with Launch / Stop / Tick / Ripple marks, and the time. Play from the start keeps sound; resuming mid-way is silent.

## Pass g2-01 (all gates pass: G1–G9, G11, SOUND)
- Panel order is now 1 Motion, 2 Coin, 3 Sound, 4 Ripple (Sumeet's hierarchy).
- Animation: six equal tiles in a 3×2 grid, glyph above the name, no descriptions (kept for screen readers). New style Glide: eased in and out, half turn, gentle rise. Custom is the sixth tile.
- Sound rewritten: None, Ding (G5→B5 bell), Sparkle (C6–E6–G6–C7 glass run), Kalimba (G5→D6 plucks), Register (clink, click and bright bell), Coins (four-coin cascade), Soft (A5+C#6 pad). All synthesised; none copies a real product. Old saved names map to the nearest new one.
- Gate: SOUND now lists any misaligned hit; metal partials above 16 kHz are skipped (they tripped a Web Audio range warning in G1).
- Not verified: how the new sounds sound on real speakers.

## Branches (3 Dec 2026)
- Sumeet approved moving to `main`: `main` was fast-forwarded to `build` and is now the working branch. Pages should deploy from `main` (root); the Pages settings API is blocked from the session, so Sumeet switches it in Settings → Pages. `build` is kept in step until then.
- Case study PDF updated: reader-directed notes removed, Glow redesign and the six sounds added.

## g2-02: no oversized phone on load
- The phone was drawn at its full 390 x 844 size until the app script loaded, then shrank. A small inline script in index.html, right after the stage, now sets the scale before the first paint, using the same sum as layoutPhone(). Checked with the app script held back 1.5 s: the phone has its final height from the start at 1440x900, 1280x720 and 390x844.
- Coin card subtitle now describes the coin, not the names of its four rows.
- Gates: all pass (_build/passes/g2-02).

## g2-03: browser tab icon
- favicon.png (64 px) and apple-touch-icon.png (180 px) rendered from the gold header mark; copied to docs/assets by the build. Gates: all pass (_build/passes/g2-03).
