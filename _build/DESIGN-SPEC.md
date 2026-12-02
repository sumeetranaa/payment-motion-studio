# Design spec — Milestone 0: three art directions

Written before any of the three stills was rendered. Each direction is a complete
system (studio chrome, payment screen, 3D lighting, motion character), not a
colour swap. All three share the same layout skeleton (stage two thirds left,
panel right, timeline along the bottom) so the comparison is about the look,
not about the structure.

## What the directions have to solve

1. **Gold has to look like gold.** Metal is only as good as what it reflects.
   The lighting environment is part of the art direction, not a renderer
   setting. A light, airy room makes pale, soft gold; a dark room with strip
   lights makes contrasty, jewellery-like gold; a warm lamp makes rich, old gold.
2. **The phone and the objects must read as one composition.** The camera looks
   straight down at a surface. The phone lies on that surface (it is DOM, so the
   payment screen stays real, sharp and editable). The 3D objects live in the
   space above it and cast soft shadows onto the surface and onto the phone.
   The surface is what changes between directions: paper, a dark lacquered
   tray, green counter baize.
3. **The studio chrome must not compete with the object.** Controls are quiet;
   the object and the payment screen carry the colour.
4. **Avoid the defaults** listed in the anti-slop list: no purple-blue gradient,
   no glass panels, no uniform 12 px corners on every box, no card grid.

## Direction A — "Paper Studio" (light, editorial)

- **Idea:** a product photographer's white-paper sweep. Calm, precise, high-key.
  The kind of light used for watch and jewellery catalogue shots.
- **Surface:** warm paper white `#ECE8DF`, with a very soft light fall-off
  towards the bottom right.
- **Chrome palette:** panel `#F6F4EF`, ink `#1A1916`, secondary ink `#6E695F`,
  hairlines `#D8D2C5`, one accent: signal vermilion `#C8431B`, used only for
  the playhead and the primary action.
- **Type:** *Instrument Serif* for the studio wordmark and section numerals
  (editorial voice); *Inter Tight* for every interface label and the payment
  screen, with tabular figures for amounts and timecodes.
- **Lighting:** one large overhead softbox behind the camera, two vertical strip
  lights, bright neutral walls. Low contrast, long soft shadow to the lower
  right. Gold reads pale and clean.
- **Shape language:** square-ish controls (3 px), sections separated by
  hairlines rather than boxes, generous 8-pt spacing. Phone: white body.
- **Motion character:** precise and light. Short anticipations, critically
  damped springs, small overshoot. Things land exactly.

## Direction B — "Night Vault" (dark, dramatic)

- **Idea:** a jeweller's display case at night. One hard-edged key, thin rim
  lights, deep blacks. The object is the only bright thing on screen.
- **Surface:** graphite lacquer `#0D0E10` with a soft pool of light where the
  objects land.
- **Chrome palette:** panel `#131417`, text `#ECE7DE`, secondary `#8C887F`,
  hairlines `#25262A`; the accent is the metal colour of the current palette
  (gold `#E2B45A` by default), so the chrome follows the object.
- **Type:** *Archivo* (variable width: semi-expanded caps for headings, normal
  width for labels) and *JetBrains Mono* for numerals, timecodes and reference
  codes.
- **Lighting:** a single large key softbox top-left behind camera, two narrow
  strip lights for rims, near-black environment. High contrast, gold looks deep
  and saturated, shadows dense.
- **Shape language:** tight 4 px corners, 1 px rules, denser spacing,
  uppercase micro-labels with tracking. Phone: black body, dark payment UI.
- **Motion character:** cinematic and heavy. Longer anticipation, slow-in,
  weighty drop with one firm bounce, longer holds on the signature moment.

## Direction C — "Teller's Counter" (warm, tactile)

- **Idea:** an old bank teller's counter: green baize, a brass lamp, cream
  paper slips. Warm and human, a little playful.
- **Surface:** bottle-green baize `#1E3B2F` with a generated felt fibre texture.
- **Chrome palette:** cream panel `#F1E7D3`, ink `#2A1E14`, secondary `#7A6A58`,
  hairlines `#DCCDB3`, accent oxblood `#8B2E1E`, brass `#B08A4A` details.
- **Type:** *Fraunces* (soft optical serif) for the wordmark, headings and the
  payment amount; *Manrope* for labels; *IBM Plex Mono* for codes.
- **Lighting:** a warm round lamp (about 2900 K) above, a cream bounce card to
  the side, green bounce from the felt. Gold reads rich and old.
- **Shape language:** larger, softer corners (14–20 px), pill segmented
  controls with pressed (inset) states, paper-slip panels. Phone: cream body.
- **Motion character:** tactile and bouncy. Coins clatter, springs are looser,
  overshoot is visible, small stagger everywhere.

## Shared payment content (fictional)

- Payment brand: **Aurel** (fictional). Card: Aurel Metal •••• 4821.
- Merchant: **Kiln Coffee Roasters** (fictional). Amount: $24.80 (demo value).
- Reference code format: `PMS-XXXX-XXXX` (invented for this project).
- The coin is an original design: a faceted eight-point compass star, a bead
  ring and the ring text "STUDIO MINT · ONE AUREL · MMXXVI". No real coin is
  copied.

## How the stills are made

Each still is a real render from the same code: `docs/m0/index.html?dir=a|b|c`.
Three.js r187, procedural PMREM environment per direction, ACES tone mapping,
procedural relief (canvas height map → normal map, packed AO/roughness/metal
map), geometric edge reeding, two-layer contact shadow (tight contact + soft
cast shadow projected along the key light). Captured headless at 1440×900.
