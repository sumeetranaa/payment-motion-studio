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

_None yet. Milestone 0 report is the first point where he reviews the work._

---

## AI did / Sumeet decided

| Pass | What the AI changed | Which decision of Sumeet's it served |
| --- | --- | --- |
| M0 | Pre-flight: `build` branch from `main`, project skeleton, `_build/` loop files, MIT LICENSE, LICENSES.md, `docs/.nojekyll` | Hosting and branching decisions |
| M0 | Wrote `_build/DESIGN-SPEC.md`: three directions (Paper Studio, Night Vault, Teller's Counter), each with palette, self-hosted type pair, light rig, shape language and motion character | "Theme is free; show me three and I pick" |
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
