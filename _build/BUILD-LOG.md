# Build log — Payment Motion Studio

This log is the raw material for the case study on Sumeet's portfolio. Sumeet
makes the decisions; the AI builds, measures and reports. Every entry says
which decision it served.

---

## Brief and decisions by Sumeet

Recorded 2 Dec 2026, from the project brief.

| Decision | What Sumeet decided | Options he ruled out, and why |
| --- | --- | --- |
| Hosting | Standalone public repo `sumeetranaa/payment-motion-studio`, GitHub Pages from branch `build`, folder `/docs`; linked from sumeetrana.in | — |
| Branching | All work on `build`; `main` holds only README and LICENSE until he approves a merge | — |
| Scope | Only what the brief lists; extra ideas go to `_build/IDEAS.md`, not into the build | Unrequested features: he has been burned by them before |
| Theme | Free; does not have to match his portfolio. Three directions to be shown to him at Milestone 0; he picks | Matching the portfolio by default |
| Main device | Desktop first (1440×900, checked at 1920×1080); phone (390×844) must work, may use a lighter scene | — |
| Objects | Gold coin, dollar-style banknote, metal payment card, stack of coins | — |
| Banknote | A "real dollar look", built as an original dollar-STYLE note: green and cream, engraved border, guilloche, non-person vignette, micro-text, serial, watermark, fictional wording and denomination | Any real portrait, real seals, real wording, real serial formats or the layout of a real note |
| Exports v1 | Code module + JSON recipe | GIF and video (deferred to an optional M4; timeline must allow them later) |
| Currency on screen | A `$` amount is allowed as ordinary interface copy | — |
| README | Excellent, honest, three real screenshots, case-study link left as a marked TODO | Marketing tone; invented URLs or numbers |

---

## Corrections from Sumeet

### 2 Dec 2026 — after the Milestone 0 report (the redirect that defines the product)

In his words (lightly trimmed from a voice note):

> "I checked the preview link that you have provided me, and this entire thing is not working at all. [...] I want that once this project open, it opens directly on the screen, and on a big preview section there is [...] a mobile frame, and inside that [...] this entire thing we're going to build once somebody already tapped the pay button on the mobile, and after that, those 2-3 seconds when the payment sends, this entire project is for that 2-3 seconds. You don't need to show [...] the payment detail [...]. There are two directions for this, that either the coin going to move from bottom to top, mean slightly above and done [...] or either left to right. [...] different type of coins [...] gold, silver, bronze, and different texture [...] that coin is generally mentioned Indian rupee symbol, but you can change it to many other currency symbol, or can print any initial of yours [...] the speed of it [...] different kind of variation to pick which kind of animation [...] then you can click and export [...] very cleanly in plain white theme. [...] On the right side there are all the controls, and on the left side there is a mobile frame, and inside which there is a coin, a 3D coin. [...] he going to click on the export and get the JSON file for it. It's a simple project, don't overcomplicate it."

What changed as a result:

| Before (brief / M0) | After Sumeet's correction |
| --- | --- |
| Landing page linking to three direction studies | The site opens straight into the studio |
| Three art directions to choose from | Plain white theme (none of A/B/C as rendered) |
| Coin floating over a phone on a large stage; full payment screen with merchant, method, receipt | Phone frame on the left; the 3D coin lives inside the screen. Only the 2–3 seconds after Pay is tapped. No payment details |
| Four objects (coin, banknote, card, stack) | The coin only |
| Eight controls incl. palette, graphic, sound | Animation style, direction (bottom→top or left→right), speed, metal (gold, silver, bronze), finish/texture, symbol (₹ by default, other currencies, or your initials), coin design |
| Export: code module + JSON recipe | Export: one JSON file |
| Sound and vibration | Not mentioned in his description; left out to keep it simple (one line in IDEAS.md) |

The earlier M0 stills and reviews stay in `_build/passes/m0/` as the record of the direction he rejected.

### 2 Dec 2026 — second correction, after seeing the GitHub page

In his words (trimmed):

> "I want a simple visualizer where on the left side there is a phone, on the right side there are control, and on the phone [...] it's only for the animation. No text, no nothing. You need to show that a coin is moving fastly and then turned into a tick mark [...] that payment is done [...] the coin going to move from bottom to top of the screen with some thrust [...] and the same from left to right [...] it needs to be run smoothly, and that's the only section [...] just a title [...] person can click on play [...] on export its JSON file will be automatically downloaded [...] I don't need to show any guide [...] the major thing is it's not working at all in my laptop."
>
> Later: "make sure that this entire thing work smoothly on devices. Very smoothly, ultra rich animation, minimal kind of animation feel I want."

What changed:

| Before | After |
| --- | --- |
| Screen showed status bar, Pay button, "Sending payment", "Payment sent", Done | Screen shows only the coin, its trail and the success ring. No text |
| Coin rose and settled with a symbol facing up | Pull-back, fast launch with a speed trail, hard stop in the middle, flip: the coin's reverse is an embossed tick, then a green ring draws and pulses once |
| Styles Glide, Flip, Spin, Pop | Dash, Spin, Toss, Bounce (all with thrust, all end on the tick) |
| Subtitle, Import, timeline scrubber with beat labels | Title, Export JSON, one Play button |
| Animation looped on its own | Plays on load and on every change; Play replays it; GPU idles at rest |

**Why "it's not working at all":** GitHub Pages was set to serve the root of the
`build` branch, not `/docs`, so the github.io address showed the README rendered
by Jekyll (the page in his screenshot), not the studio. Fixed without needing a
settings change: a root `index.html` that forwards to `docs/`, and `.nojekyll`.

### 2 Dec 2026 — third correction: ripple, faces, JSON, speed, dark mode

In his words (trimmed):

> "the circular ripple that appears once payment is done should not be in green color. It needs to be in same color of the coin, gold, silver and bronze [...] very minimal and slight ripple goes from all side from the center of the coin [...] in the background of the coin [...] then disappear. [...] when coin is in process, when it is in tossing or spinning, then at that time on the both side the currency needs to appear. Only on the final appearance [...] the tick mark will appear [...] check that the JSON [...] are actual, they needs to work [...] the JSON you have provided is not working [...] there is some fault in that JSON. [...] only coin will appear in that JSON with a transparent background. And the ripple [...] needs to be optional [...] by default [...] the animation going to take 3 seconds. [...] Payment motion studio title [...] minimal and plain text [...] a very minimal switch [...] in the top center [...] light mode and dark mode [...] not the pitch black, the standard dark version."

What changed:

| Before | After |
| --- | --- |
| Green ring drawn around the coin | Two faint rings in the coin's metal colour, spreading from behind the coin once and fading; on/off switch |
| Tick on the reverse at all times (visible mid-spin) | Both faces show the currency in flight; the reverse switches to the tick only when the final flip starts |
| Export: a settings/keyframes JSON (not an animation file: Lottie players reject it, which is almost certainly the "fault" he saw) | Export: a real Lottie animation — the coin rendered frame by frame on transparency, the ripple as vector shapes, beats as markers. Verified frame-for-frame in lottie-web on a blank page |
| 2.0 s at 1× | 3.0 s at 1× (default) |
| Title only | Title plus one line: set it up, export, use it in your codebase |
| — | Light/dark switch at the top centre of the phone; dark = #1C1C1E |



---


### 2 Dec 2026 — fourth correction: ripple styles instead of a toggle

> "Regarding the ripple, I don't want a toggle. I want different kind of settings where we can explore different kind of animation for ripples, slow, fast, smooth, or maybe no ripple is also an option there [...] find out what are the best kind of ripple effect we can show there and add them."

What changed: the on/off switch became a five-way Ripple control — **None**,
**Soft** (one wide ring, slow, ease-out-sine; default), **Echo** (three thin rings
in succession, sonar-like), **Pulse** (one quick sharp ring, ease-out-expo, 0.5 s
base), **Halo** (a faint filled glow that blooms and dissolves). Each has its own
duration, easing, ring count and weight, defined once in `src/studio/ripple.js`
and used by both the preview and the Lottie export (stroke rings export as
Lottie strokes; Halo exports as a Lottie fill). Old recipes with ripple true/false
map to Soft/None.


### 2 Dec 2026 — fifth request: a custom curve, like Figma

> "Is it possible that we can provide a custom animation option also where person can click and a graph appears and he can alter the kind of animation he want the same way Figma provide that there are few predefined animation and a custom animation option also."

What changed: a fifth Animation option, **Custom**, opens a bezier curve editor
(two draggable handles; arrow keys move a focused handle, Shift for bigger
steps; the four cubic-bezier numbers can be typed; presets Thrust, Smooth,
Snappy, Gentle). The curve drives the coin's travel from launch to stop;
y above 1 gives overshoot. It is stored in the recipe as `motion.curve` and the
Lottie export follows it (same motion function). The solver matches CSS
(`ease` at x = 0.5 → 0.8024).


### 2 Dec 2026 — sixth correction: neutral control icons

> "The colors you have used on the ripple setting are golden. They should not be golden. Should be in gray and black. The same kind of theme other settings are built [...] colors can only be decided through [...] gold, silver, and bronze."

What changed: the Ripple control's icons are grey, and the selected one is
black, like every other control. Metal colours appear only in the Metal
swatches (and on the coin and its ripple on the phone, which follow the chosen
metal).


### 2 Dec 2026 — seventh request: sound

> "Is it feasible to add a sound effect [...] And do that sound effect also get into JSON or not?" — then: "Yeah, it works for me. And do that sound effect also matches the way I slow down [...] and also when I'm trying to different kind of animation, do that sound effect also maintain, or it feels like something break."

Decision recorded: sound lives in the studio and exports as a separate WAV
(not inside the Lottie: Lottie audio layers are only partly supported on the
web, and in my understanding not by the iOS/Android libraries — not verified).
Built: a Sound picker (None, Soft, Metallic, Chime), synthesised with Web Audio
and placed from the motion itself — whoosh follows the coin's speed frame by
frame, clink at arrival, softer tap on each real bounce (Bounce, overshooting
custom curves; not Dash's tiny settle), ting as the tick lands, two-note chime.
Pitch follows the metal; left to right pans across the stereo field. "Export
sound" downloads a WAV of exactly the animation's length.

### 2 Dec 2026 — the address and the stale icons

> "I'm still able to see the ripple settings in golden color [...] on the live website [...] why the project [...] open under payment motion studio / docs [...] docs is not needed."

Cause 1: browsers kept the old stylesheet (GitHub Pages lets them cache files
for a while). Fix: every build stamps asset URLs with a content hash (?v=…).
Cause 2: Pages serves the branch root, and the root page forwarded to /docs/.
Fix: the build now writes the same app page at the repository root (pointing
into docs/assets), so the site opens at /payment-motion-studio/ directly with
either Pages setting.


### 2 Dec 2026 — eighth correction: the sounds themselves

> "I also don't like the sound effect, and I noticed that in all the options, the same sound effect is playing. Try some very genuine, natural, and widely accepted, smooth and ear pleasing sound effect. Find the 4 or 5 good one and place them there."

He was right: the three options were the same four ingredients at different
volumes. Replaced with five distinct designs, each with its own instrument for
the arrival, any bounce and "done": **Chime** (two soft rising bell notes),
**Marimba** (warm wooden three-note rise), **Glass** (one pure shimmering ting),
**Coin** (swish in flight, clink on arrival, light ting), **Pop** (two soft
rounded pops) — plus None. All share a small soft room reverb; the whoosh is
kept only for Coin. Old recipes map soft → chime, metallic → coin. The sound
gate now also checks the five are measurably different (loudness and
brightness) and that every sound *starts* within 20 ms of its motion moment.
Five rendered WAVs were sent to Sumeet to judge by ear; I cannot hear them.

Also from him: "don't show these standard scroll bar of browser [...] But allow person to scroll down." Scroll bars hidden on the page and the panel; wheel, trackpad, touch and keyboard scrolling kept; the desktop page now fits the window exactly (a 2 px overflow was making the whole page scroll as well as the panel).

### 2 Dec 2026 — sound off by default

> "By default, set the sound to off."

Default `motion.sound` is now `none`; Export sound stays hidden until a sound is chosen.

## AI did / Sumeet decided

| Pass | What the AI changed | Which decision of Sumeet's it served |
| --- | --- | --- |
| M0 | Pre-flight: `build` branch from `main`, project skeleton, `_build/` loop files, MIT LICENSE, LICENSES.md, `docs/.nojekyll` | Hosting and branching decisions |
| M0 | Wrote `_build/DESIGN-SPEC.md`: three directions (Paper Studio, Night Vault, Teller's Counter), each with palette, self-hosted type pair, light rig, shape language and motion character | "Theme is free; show me three and I pick" |
| M0→M1 | After Sumeet's correction: rebuilt as a single white studio that opens directly, phone on the left with the coin inside the screen, controls on the right, JSON export | Sumeet's correction of 2 Dec 2026 |
| M0 | Built real rendering code rather than mock-ups: procedural coin (custom lathe, geometric edge reeding, canvas relief → normal + packed AO/roughness/metal maps), three procedural light rigs, two-layer surface shadows, a DOM payment screen and studio chrome per direction | Decision that the stills must be real renders, so the chosen direction carries straight into M1 |

---

## Pass log

### M0 — direction study (not scored against the full rubric)

- **Renders:** `_build/passes/m0/direction-{a,b,c}.png` (2880×1800, i.e. 1440×900 at 2×), 1× downscales, and 2× crops of the coin and the payment screen.
- **Measured:** 4 draw calls, 81,506 triangles per frame; 0 requests to other hosts; `docs/` total 960 KB including all fonts of all three directions (the unused ones will be removed).
- **Review 1** (independent subagent, renders before the review fixes) and **Review 2** (fresh subagent, final renders). Stills-only criteria; motion, sound, export, performance and accessibility cannot be judged from stills.

| Criterion | A self | A R1 | A R2 | B self | B R1 | B R2 | C self | C R1 | C R2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A Coin | 3 | 3 | 2 | 3 | 3 | 3 | 2 | 2 | 2 |
| B Lighting | 3 | 3 | 2 | 3 | 3 | 3 | 2 | 2 | 2 |
| D Payment screen | 3 | 3 | 2 | 3 | 2 | 3 | 3 | 2 | 2 |
| F Studio UX | 3 | 3 | 3 | 2 | 2 | 2 | 3 | 3 | 3 |
| G Craft | 3 | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 |
| Mean | 3.0 | 3.0 | 2.4 | 2.8 | 2.4 | 2.6 | 2.6 | 2.4 | 2.4 |

- **Both reviewers recommend A (Paper Studio)** as the foundation. Both name the same risk: gold on a light ground looks pale and plastic unless the metal gets darker reflections and stronger relief contrast.
- **Fixed between reviews:** cents no longer dimmed; back chevron and lock removed from the completion screen; C's oxblood Done button (read as destructive) changed to ink; polishing scratches toned down to match "Polished"; tighter coin-shaped cast shadow; light pool on B's stage; C's green bounce reduced; volume slider labelled; header Sound button renamed Mute.
- **Not changed, on purpose:** layout, coin pose and copy are identical across the three so the comparison isolates the look. Reviewer 1 called this "re-skins"; that is the point of a controlled comparison, and the layout is a separate decision for M1.
- **Top flaws still open (from both reviews, most serious first):** (1) A's gold is pale and low-contrast against the paper; (2) the coin's soft shadow on the phone reads as a grey smear because a lit screen does not take shadow like paper; (3) the coin overlaps the phone like a sticker, with no depth relationship; (4) dead space between the receipt rows and Done, and in the bottom 40% of the panel; (5) timeline labels small and low-contrast; Graphic icons unreadable; the numbered section labels read as a portfolio tic.
- **Commit:** b907b70 (renders) + this log commit.

### M1 (rebuilt to Sumeet's correction) — passes 1 to 4

M1 restarted from Sumeet's correction of 2 Dec 2026: a white studio that opens
directly, a phone on the left with the 3D coin inside the screen, seven controls
on the right, JSON export. Automated harness: `scripts/pass.cjs` (screens + gates G1–G11),
`scripts/sheets.py` (contact sheets).

| Pass | What changed | Gates | Folder |
| --- | --- | --- | --- |
| 1 | First build of the new studio: coin with 4 designs × 4 finishes × 3 metals × any symbol; 4 motion styles × 2 directions on one pure timeline; JSON export/import; reduced-motion calm version; no-WebGL fallback | 9/10 (G5 failed: a bug in my own test, which left the metal on silver before checking that the arrow keys work) | `passes/m1-01` |
| 2 | Coin no longer clipped by the screen edge as it rises; "Sending payment" waits until the coin has passed; matte/brushed less plastic | 10/10 | `passes/m1-02` |
| 3 | Gradient-dome light rig (the coin flashed between blown cream and near-black as it turned) | 9/10 (G7: Direction diff 0.41% at t=0.8 — both paths have nearly arrived; test moved to mid-travel t=0.5, recorded in QUALITY.md) | `passes/m1-03` |
| 4 | Darker dome base, key softbox placed by computed reflection, gentle dish in the normal map so the field shows a gradient | 10/10 | `passes/m1-04` |
| 5 | Pay button pressed at the tap, collapses into a circle the coin grows out of; left-to-right coin peeks in at the tap; Done button anchors the end; shadow fades with height; matte truly matte, browner bronze, sans symbol on Minimal; all six beats labelled; style glyphs; preview pinned on phones | 10/10 | `passes/m1-05` |
| 6 | Removed all payment amounts (Sumeet said no payment details; reviewer caught that I still showed them); hand-off sizes matched; brushing cuts real grooves; Spin glyph redrawn; beat labels hidden on phones | 10/10 | `passes/m1-06` |

**Scores (independent reviewer, stills only; E not applicable):**

| | A | B | C | D | F | G | H | I | J | Mean |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pass 4 self | 4 | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3.78 |
| Pass 4 reviewer | 3 | 2 | 2 | 3 | 3 | 2 | 4 | 3 | 3 | 2.78 |
| Pass 5 reviewer | 3 | 3 | 2 | 2 | 3 | 3 | 4 | 3 | 3 | 2.89 |
| Pass 6 self | 4 | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 3.33 |
| Pass 6 reviewer | 3 | 3 | 2 | 3 | 3 | 2 | 4 | 3 | 3 | 2.89 |

**Stopped after pass 6 under stop condition (d):** (1) the live site returns 404 because GitHub Pages is not enabled — only Sumeet can switch it on, and it is the likely cause of "not working at all"; (2) the reviewer caps Motion (C) at 2 and Performance (I) at 3 on every pass because it only sees stills, so the 4.3 bar cannot be reached without a person watching the motion. After Sumeet's redirect, his eyes on the moving build are worth more than more passes.

**Reviewer points I disagree with, with evidence:** "the pill never becomes a circle" — it is a circle from t = 0.24 s (`passes/m1-06/ui-handoff-0.24.png`); the 0.16 s frame is mid-morph. "Styles identical for the first 0.3 s" — true and deliberate: the tap and hand-off are shared, the styles differ in travel.

**Reviewer points that are fair and still open:** three different selected-state treatments in the panel; the panel reads as a stock component kit; the shadow under the resting coin reaches the "Payment sent" text; polished gold can read as brass; heavy serif initials crowd the rim.

Measured on pass 4: 4 draw calls, 61,538 triangles, 8 textures (largest 1024 px),
791,596 bytes transferred on load (JS 567 KB incl. three.js; fonts 205 KB), 0 third-party requests,
export → import → frame identical (0 pixels different), axe: 0 violations.


### M1 after the second correction — passes 7 and 8

| Pass | What changed | Gates | Folder |
| --- | --- | --- | --- |
| 7 | New timeline (pull-back → thrust launch → hard stop → flip to tick → ring + pulse); tick face on the coin's reverse; text removed from the screen; Play button; Export downloads directly | 9/10 (G7: Symbol diff 0 at the end — correct, the end frame shows the tick side; the test now compares before the flip) | `passes/m1-07` |
| 9 | Pass-8 review (2.78): phone was white on a white page → soft grey stage; styles indistinguishable in stills → Spin turns steadily to the stop, Toss arcs toward the viewer while tumbling, Bounce overshoots further | 10/10 | `passes/m1-09` |
| 8 | Stronger speed trail; textures 768 → 640 px (sized to the drawn coin); faces cached and pre-built while idle, never during playback; real-time stepping so the duration you set is the duration you get | 10/10 | `passes/m1-08` |

Measured (headless software GL, so not a real-device frame rate): one rendered
frame costs about 0.4–0.7 ms of main-thread time; a never-seen design costs
about 370 ms once (cached afterwards: 1 ms; metal changes: 0 ms).

Research used for the motion (design-community guidance, not official Google
Pay or PhonePe specs, which I could not find): UPI apps confirm with a tick;
feedback within ~100 ms of the tap; a check drawn in 300–500 ms with ease-out and
a slight overshoot; sequenced beats with one pulse after the check.

### M1 after the third correction — passes 10 and 11

| Pass | What changed | Gates | Folder |
| --- | --- | --- | --- |
| 10 | Metal-coloured ripple behind the coin (optional); currency on both faces until the final flip; Lottie export; 3 s default; subtitle; phone light/dark switch | 9/10 then 10/10: G9's first reference was rendered at 1× while the Lottie uses a 2× render scaled down, so fine scratches differed (mean 9–13/255). With the same 2× render as reference: 0–0.06/255 | `passes/m1-10` |
| 11 | Export size: light sweep ends when the coin settles and settle wobbles end cleanly, so held frames are stored once; WebP quality 0.76. Default export 3.09 MB → 2.23 MB (74 unique of 90 frames) | 10/10 | `passes/m1-11` |

**G9 now (the hard export test):** the exported Lottie is loaded into lottie-web 5.13
(svg renderer) on a blank page; frames 9, 30, 53 and 66 are compared with the
studio's own render of the same moment. Measure: mean absolute RGB difference
over coin/ripple pixels. Result: 0, 0, 0.06, 0 (out of 255). Player console clean;
totalFrames equals the file's frame count.

| 12–13 | Ripple styles (None, Soft, Echo, Pulse, Halo) replace the switch; panel spacing tightened so every control fits at 1440×900 (and 1920×1080; scrolls at 1366×768) | 10/10; G9 now exports Halo and matches in lottie-web at 0/255 including mid-bloom | `passes/m1-12`, `m1-13` |

| 14 | Custom bezier curve editor (Figma-style) as a fifth animation; number boxes lost their values to the browser's spinner arrows and the default handles overlapped — both fixed after looking at the capture | 10/10, plus a curve-editor check (opens for Custom; keyboard moves a handle) | `passes/m1-14` |

| 15 | Sound (picker + WAV export), version-stamped assets, app served at the site root | 11/11 incl. new SOUND gate: hits peak within 20 ms of their motion moments; clink time ratio 0.5× vs 2× = 3.99 (ideal 4); taps: Dash 0, Bounce 1, overshooting custom 1 | `passes/m1-15` |

| 16–17 | Scroll bars hidden, desktop page fits the window; five distinct sound designs | 11/11 (SOUND: onsets within 20 ms; palettes distinct) | `passes/m1-16`, `m1-17` |

---

## Honest failures

1. **Mirrored coin text and a black coin face (first render).** The lathe
   triangles were wound clockwise, so the front face was culled and the camera
   saw the inside of the back face: mirrored UVs and normals pointing away from
   the light. Found by reading the 2× crop, where "STUDIO MINT" read backwards.
   Fixed by reversing the winding for both faces.
2. **Gold that looked silver, then olive.** First pass used ACES tone mapping
   and a grey "studio" environment: the face reflected grey walls and ACES
   pushed the highlights towards white. Switched to Khronos PBR Neutral tone
   mapping (keeps hue), and darkened the walls so metal has darks to reflect.
3. **Lights in the wrong place.** I placed the key light by intuition on the
   upper left; the face actually reflected the upper right. I computed the
   reflection vector from the coin's pose and moved the key there. Light,
   reflection, cast shadow and the phone's CSS shadow now all agree (upper right).
4. **Coin and phone did not read as one composition.** The coin floated left
   of the phone and its shadow fell away from it. Moved the phone left and the
   coin over the phone's upper-right corner, so the coin's soft shadow falls on
   the screen itself.
5. **Panel text in a fallback serif.** CSS variables were scoped to `.studio`
   but `body` set the font, so every control inherited the browser default.
   Moved the font declaration onto `.studio`.
6. **A WebGL warning on every load.** Investigated for gate G1: SwiftShader
   (the software GPU used for headless capture) prints "GPU stall due to
   ReadPixels" even on an empty page that only clears a canvas. It is an
   artefact of the test environment, not of this app. The G1 check will filter
   exactly this message and say so; the 2D canvases used for relief now also
   request `willReadFrequently`.
7. **I built the wrong product first (M0).** The brief asked for a big studio
   with four objects, sound, a code-module export and three art directions; I
   delivered that faithfully, and Sumeet's reaction was that it did not work
   for him at all. His one-paragraph description replaced it: one coin, the
   2–3 seconds after Pay, a white page, a JSON file. The lesson for the case
   study: a long written brief is not a substitute for the owner looking at the
   first real screen early.
8. **The coin's light swung between extremes (M1 passes 1–3).** A near-mirror
   field reflects one small patch of the room, so as the coin turned it
   flashed from blown-out cream to near-black. A bright uniform dome fixed the
   flashing but made the gold look like matte plastic. What worked: a gradient
   dome (dark below, light above) with a softbox placed by computing where the
   resting coin's reflection lands, plus a very slight dish in the face's normal
   map so the reflection spreads into a gradient.
9. **The phone overflowed the window.** I measured the stage's height after the
   phone had already stretched it (circular). Now measured from the window.
10. **raw.githack.com shows an "External Content Notice" page** to browsers
    before serving a repository page, which may be part of why the M0 link
    "did not work". GitHub Pages is the preview link from now on.
11. **The GitHub link showed the README, not the product.** Pages served the
    branch root instead of `/docs`. I had told Sumeet the right setting, but
    the product should not depend on one setting being exactly right: a root
    redirect now makes either setting work.
12. **I measured the wrong thing for "smooth".** Per-frame cost was tiny; the
    stutter a person feels came from rebuilding coin textures when a control
    changes (about half a second). Fixed with smaller, right-sized textures, a
    cache, and building likely next options while idle.
13. **My "JSON export" was not what a designer means by an animation JSON.**
    I exported settings plus keyframes and called it done because it
    round-tripped in my own studio. Sumeet tried it where a designer would — a
    Lottie player — and it failed. The test I should have run from the start is
    the one that now gates the export: play the file in the real player.
14. **"Fixed" is not the same as "fixed on his screen".** The neutral icons
    were live, but Sumeet's browser still showed the old stylesheet. Verifying
    that the server had the new file was not enough; asset URLs now change
    with every build so no browser can hold on to an old version.
15. **Three sound "options" that were one sound.** I varied the mix levels of
    the same four ingredients and called them palettes; Sumeet heard straight
    away that they were the same. The gate now measures that options differ.
