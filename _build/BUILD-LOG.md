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

---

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
