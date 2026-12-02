# Quality system (copied from the brief, section 8)

## Hard gates — pass or fail; all must pass before a milestone can finish

- **G1** Zero console errors or warnings on load and during every motion preset.
- **G2** No requests to third-party hosts at runtime.
- **G3** `docs/` works as plain static files.
- **G4** `prefers-reduced-motion` handled; sound off until a gesture.
- **G5** Every control is keyboard-operable with a visible focus ring; axe-core reports zero serious or critical issues.
- **G6** No horizontal scroll at 1440, 1920 and 390 widths.
- **G7** Each control changes the output: automated before/after capture with a pixel difference above a set threshold (or an audio check for sound).
- **G8** Determinism: same seed and time gives the same frame twice.
- **G9** Export round trip: recipe export, import, and the clean-page module render match.
- **G10** No real brand marks, real portraits or real-currency replica; no fabricated claims in copy or README; LICENSES.md lists any third-party asset or library.
- **G11** If WebGL is unavailable, a designed static fallback with a clear message appears (no blank screen).

## Rubric — each scored 0 to 5

Scale: 0 broken, 1 poor, 2 weak or obviously AI-default, 3 acceptable,
4 strong and a designer would nod, 5 exceptional and a designer would share it.

- **A** Object realism and materials (coin, banknote, card, stack)
- **B** Lighting and rendering quality (environment, shadows, antialiasing, tone)
- **C** Motion quality (timing, easing, anticipation, follow-through, choreography across the payment beats)
- **D** Payment screen authenticity and UX (hierarchy, information shown, states, copy)
- **E** Sound design and sync
- **F** Studio UX (few controls, defaults, presets, feel of the controls, desktop layout)
- **G** Visual design craft (type, spacing, colour, no slop, coherence of the chosen direction)
- **H** Export quality (readable code, recipe, round trip)
- **I** Performance and robustness
- **J** Accessibility

## Finish rule

A milestone can finish only when every hard gate passes AND every rubric
criterion that applies to that milestone scores 4 or more from the independent
reviewer AND the mean is at least 4.3. Do not round up. If unsure between two
scores, give the lower one.

## Stop conditions (checked after every pass)

(a) milestone passed · (b) 10 passes used in the milestone · (c) mean improved
by less than 0.1 across 3 consecutive passes · (d) blocker that needs a
decision only Sumeet can make.

## Performance budgets

Under 120 draw calls, under 1 million visible triangles, textures no larger
than 2048 px, under 1.5 MB total transferred.

## Scope adjustments after Sumeet's correction (2 Dec 2026)

Sumeet narrowed the product to one coin, a JSON export and no sound. The
gates and rubric stay; these items change meaning rather than being dropped:

- **E Sound design and sync:** not applicable (no sound in scope). Not scored, not counted in the mean.
- **G4:** "sound off until a gesture" is trivially met (no audio). Reduced motion is still required.
- **G9:** the export is a JSON file. Round trip = export → import restores the identical recipe and an identical frame (0 pixels different). The clean-page code-module test no longer applies because there is no code module.
- **H Export quality:** judged on the JSON: readable, versioned, complete settings, timeline beats and sampled keyframes a developer can use.
- **G7 test detail:** Direction changes the path, not the end pose, so it is compared mid-travel (t = 0.5 s); the other motion controls at t = 0.8 s, look controls at the end frame.
