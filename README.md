# Aperto Plaza — services showroom (draft v0.6.6)

Static site, no build step. three.js r170 from unpkg via an import map. Local only — not published.

Run: `python3 -m http.server 8765` in this folder, open http://127.0.0.1:8765/

Easy-to-change things live in `js/config.js` (building name, phone, e-mail, owner line, NIF, version).
Texts (EN + PT-DRAFT) are in `js/content.js`. World geometry: `js/world.js`. Process animation (design office): `js/story.js`.
When you change `js/config.js` APP_VERSION also change `version.json` (the page reloads itself once when they differ = cache-busting); bump `?v=` in index.html.

Controls: orbit outside (drag / pinch / wheel); "Walk" = first person (WASD + mouse drag, or touch stick + drag). Tap once = zoom + short text, tap again = full detail panel.
Debug handle: `window.__showroom`. Test tools: `tools/dev.mjs`, `tools/final.mjs` (Playwright + headless Chromium).

## v0.3.0 additions
- `js/look.js`: dusk sky shader, wet-stone/lawn ground shader, water shader, environment map, bloom (EffectComposer, Smooth quality only).
- Front shell, facade sign (name + slogan, `SLOGAN` in config.js), car park + totem: `js/world.js`.
- Landing / language choice on the car park (skipped with `?lang=pt` or `?lang=en`). Languages: `LANGS` in config.js; missing texts fall back to EN.
- Garden nursery: plants + texts `js/plants.js`, 3D display `js/nursery.js`; basket + order request (no payment, no prices) in `js/main.js`.
- Process stories: design `js/story.js`; animation + planning `js/stories2.js`.
- Tests: `node tools/presets.mjs desktop|phone` (every preset + zoom + nursery/basket, OUT=dir), `LANDING=1 node tools/dev.mjs phone landing=` for the welcome screen. Run them one at a time (headless swiftshader + bloom is slow). Gap list: GAPS.md.

## v0.4.0 additions
- Facade slogan glare fixed (see GAPS.md). Phone exterior orbit frames the building larger (fov 62 in portrait).
- `js/storykit.js`: shared helpers for stories (stage plinth, camera keys, canvas planes, figures).
- `js/stories3.js`: Websites, Digger rental, Abundia. `js/stories4.js`: 365 Days, Workshop, Digger work. All registered in `STORIES` in `js/main.js`.
- Brighter workshop and yard (extra lights, yard lamp posts). Timber desks with drawings in the office wing (end of `js/world.js`).
- `node tools/story.mjs desktop|phone <storyId> 2,8,14` shoots frames of one story at given times (OUT is screens/v040/). `python3 tools/contact.py <storyId>` builds a contact sheet in scratch/.

## v0.4.1
- Touch joystick: hold to keep walking (forward/back) and turning (left/right). Dead zone, eased acceleration and a smoother stop.
- Look-drag on the rest of the screen is also hold-to-keep-turning (and pitch), by how far the finger is from the touch start. Release eases to a stop.
- Settings menu (the old quality button): quality plus a sensitivity slider, saved in localStorage. Calmer default (75%).
- Basket keeps every plant and quantity; the badge is the total count; contents persist in localStorage.

## v0.4.2
- Facade: backlit "Aperto Plaza" sign (name brighter than the tagline), thin warm LED where the white frame meets the glass, and in-ground uplights with a cheap wash up the facade (two real spotlights).
- After the language screen the camera stops at a hero view where the whole facade and the sign stay readable on a 390×844 phone and on desktop; the visitor walks in from there.
- Faster default walk (~2.8 m/s at full joystick). Separate "Walking speed" slider (0.5×–4×) in Settings, saved in localStorage. Look sensitivity stays its own slider (defaults reset once on the 0.4.2 prefs migration).
- Settings button is labelled with a gear and "Definições" / "Settings".
- Look-drag: finger up looks up, finger down looks down; hold keeps tilting, with a stronger vertical response.

## v0.4.3
- Facade sign: thin dark outline and a soft dark shade behind "Aperto Plaza" and the tagline, with less glow, so the letters stay crisp and readable at the hero view.
- Entrance: the two square basins become a mirrored pair of animated fountains (ring of jets arcing to the centre plus a central plume, ripples, uplights on the spray). Cheap points + a shader surface, for the phone.

## v0.4.4
- Information point: a true miniature of Aperto Plaza (same U-shape, slabs, glass, amber LEDs, arch, dome, fountains, courtyard pool, yard and digger, and the sign), on a lit pedestal.
- Tap the model to open it: roofs lift and the wings ease apart, rooms get floating labels, and a room menu appears (PT/EN). "Go there now" teleports with a short fade; "Walk there" uses the existing guided route. A close button puts the model back together.

## v0.4.4.1
- Courtyard pool: clusters of water lilies (pads and white/pink flowers) and five small, modest bubblers, each lit from below in a different soft colour.
- The two entrance fountains: underwater lights colour only the spray (yellow → green → red → blue → purple, smooth blends, the two basins slightly offset). Particle count drops in Quality: Fast.

## v0.4.5
- Entrance fountains: both basins always share the same colour as they cycle yellow → green → red → blue → purple.
- Courtyard bubblers: red, green, blue, yellow, purple; every 6 seconds each colour moves one bubbler further down the pool, with a smooth ~1.35 s blend.

## v0.4.6
- Automatic doors at every doorway (glass sliding doors with frames; larger roller doors at the workshop/yard). Closed by default; they open smoothly when you come within about 3 m and close again when you leave. Closed doors block walking; open doorways let you through. Glass walls still block. Presets may teleport through; a door near a destination opens.
- After the language screen: one smooth 5 s eased forward glide from the landing camera to the start pose, with no zoom-out first and no snap when walking begins.
- Information point: scaled down about 23% and moved further back into the lobby so there is a clear path from the entrance and room to stand in front of it. Zoom cameras stay at standing eye height (~1.75 m) for people, counters and the model (only a small table, like the Abundia map, leans in a little).
- In model mode, the bottom “Choose a room” list is gone. Room labels on the miniature are large, high-contrast and billboarded. Tapping a room lifts that block toward you and shows a compact card (name, a short line, “Go there now” / “Walk there”). Tap another room to switch; tap empty space or ✕ to return.

## v0.5.1
- **Roundhouse project** (no client name, no address, no prices; EN + PT-DRAFT): a lit door in the Design & 3D room (north wall of the room, beside the house platform) with a tap marker. Tap it: card with "Enter the roundhouse" and "Details".
- "Enter the roundhouse" opens a full-screen viewer (`assets/roundhouse/index.html` in an iframe; "Back to Aperto Plaza" top right, Esc also closes; the showroom stops rendering while it is open). Language follows the showroom (PT/EN, live switch).
- Viewer controls: drag = turn, wheel / pinch = zoom (about 1.5 m to 48 m), two fingers or right-drag = move, tap a door = open it. Buttons: **Play animation**, **How it's done**, Orbit / Walk inside, Roof off, Structure (colour-coded timber), Sun (season + time of day), Reset view.
- **Play animation** (~30 s, built from the real model): plinth, posts, beams and braces, roof, walls/windows/doors, furniture go up piece by piece while the camera turns slowly; then the sun crosses the house (06:30 to 20:30, 21 June) and the doors open. Touch the model to stop the camera turning; Stop / Play again button.
- **How it's done** (4 steps): Measured (plan outline with dimensions: wall 10 m across, roof about 16.5 x 12.4 m, 7 degrees), Designed (structure view), Modelled (roof off, look inside), Brought to life.
- Source: copy of the published roundhouse walkthrough model (three.js r170, procedural; version "1z20", the one live on its own Pages site), copied read-only into `assets/roundhouse/` (own three.js r170 vendor copy). Names and the exact place were stripped from comments/notes; the sun position is rounded to 40.2 N, 7.2 W (region level). The original technical review tools (clash checker, tape, heights, notes, panels) are not shipped in the UI. Code added for the showroom: `assets/roundhouse/js/embed.js`, `css/embed.css`, a few hooks in `js/app.js` (build gate, tick hook, embed start).
- A newer working layout exists in the walkthrough team's preview folder; swapping it in later means re-copying `js/app.js`, `js/furnishings.js` and `data/geometry.json` and re-applying the hooks marked "Aperto Plaza".
- Test: `node tools/v051.mjs desktop|phone` (screenshots in screens/v051/).

## v0.5.0
- 365 Days room rebuilt as a walkable 3D of https://echoofcoherence.world/365-days (Option A): hero and live day counter (Day 1 = 11 December 2026; countdown until then), official six-rung Ladder of Freedom and 48% Transformation meter, news wall (This Week, discovery, homestead, season, journal), plan wall with all 13 needs, eight farm-like pillar stations, and a shelf of all 99 tracked items. Every object opens a scrollable panel with the same site text and figures (public snapshot 24 Nov 2026). EN + PT-DRAFT. No prices.

## v0.4.9
- Nursery branding: the garden sign now reads “Plants for abundance” / “Plantas para a abundância”. Brand-facing nursery copy no longer ties the plants to Monsanto (homestead / Beira Baixa / abundance instead). The 365 Days land note that the homestead is in the Monsanto area is unchanged (a place fact, not nursery branding).
- 365 Days: the year starts on 11 December 2026 (PT: 11 de dezembro). The story day counter counts from that date.

## v0.4.8
- Info-point model: pinch (or wheel) can now zoom in to about 3.8× closer than the auto-fit, as well as out. While zoomed in, one-finger drag pans across the miniature so any room can be reached; at the fit view, drag still orbits. Labels grow a little when you zoom in but stay readable and do not become huge. Tap still opens the room card.
- Forecourt: wet-stone / puddle reflectivity reduced by about 20%.

## v0.4.7
- Phone model mode: the camera auto-fits the whole miniature plus label margins so every room name stays on screen. Short tags, labels around the plan with leader lines (no stacking). One-finger drag orbits the model, pinch (or wheel) zooms; a small movement threshold keeps tap-to-select.
- Main entrance: the glass ribbon no longer runs across the doorway. The full arch is a four-leaf sliding door with a lit threshold (no fixed sidelights in the opening); the inner lobby door is the same width. Walking straight from the car park goes through the open doors, not into glass.

## v0.6.0 — visual polish, stage 1 (exterior, forecourt, entrance, reception)
- `js/perf.js`: static batching (`batchStatic`, merges never-moving meshes per material in `js/world.js` ranges marked with `snap()`/`take()`) and distance LOD for detail groups (`installLOD`, wraps far room groups; the lobby is always kept).
- Automatic quality tier in `js/main.js` (`high` desktop / strong phones, `mid` most phones incl. Samsung A16 class, `low` old or software GPUs) + frame-rate governor that moves the pixel ratio inside the tier range (high 1.25–2, mid 1–1.5, low 0.8–1.15) and drops bloom only as a last resort. URL overrides for tests: `tier=high|mid|low`, `adapt=0`, `pr=1.5`, `bloom=0`. `__showroom.tier()` reports tier, pixel ratio, fps, LOD and batch counts.
- Look: violet dusk sky, pale limestone forecourt with anti-aliased joints and baked warm light pools/contact shade (ground shader in `js/look.js`), asphalt car park, LED strips round the entrance basins, rounded (bullnose) edges and smoother curves on the white shell and arch, entrance topiaries, softer facade wash, bloom only on LEDs/fountains (threshold 1.05), polished stone lobby floor, oak desk top, toe-kick LED, contact shadows, boxwood plants, softer foliage, rounded car bodies.
- Tests: `node tools/v060.mjs desktop|phone` (BASE, TAG=before|after, QS="tier=mid&adapt=0") shoots forecourt / entrance / reception and writes fps, draw calls, triangles and download size; `python3 tools/v060compare.py` builds the side-by-side images in screens/v060/.

## v0.8.1 — galvanised steel and fillet welds
- The frame tubes and base plates use a hot-dip galvanised material: medium zinc grey (`#9aa3a8`), metalness 0.85, roughness 0.45, with cheap world-space spangle and a cool lift so the warm room light does not turn them pink.
- Joints (including leg-to-plate) are thin rounded fillet seams along each square-section edge (7.5 mm, `#7d858a`), not blocky copper collars. A faint bluish-bronze heat tint sits only at the root of the seam. Still one instanced mesh (4 segments per joint).

## v0.8.0 — the welded solar frame (workshop room)
- A finished exhibit in the metalwork room (Tom's side): a **welded** frame of galvanised square tube with triangular side frames, a weld bead at every joint, six legs welded to steel base plates on concrete feet, carrying **4 panels** (the real job: 16, electrics also available). **Nothing is bolted**: no bolts, brackets or clamps are modelled anywhere (`tools/solar-check.mjs` asserts it).
- **Start the process** beside the frame (or from its card) runs a 7-step build: measure and cut tube, tack and weld the side triangles (weld glow and sparks), weld the rails, galvanise (colour shifts to zinc-grey), set the concrete feet and weld the plates, panels last. Captions in the frosted top corner, PT default + EN, voice ids `solar-step-1..7` + `room-solar-intro` (interim edge-tts files, PT-DRAFT text; Tom's recordings drop into `assets/voice/tom/`).
- Wall: four photo slots show Tom's photos (1 frames on their feet, 2 side view, 3 finished from a distance, 4 finished close-up). 1–2 are 4:3 frames, 3–4 are 16:9, all cover-fit with no stretch (`assets/metalwork/solar/photo-1.jpg … photo-4.jpg`). Copper plaque: *Welded frame for a 16-panel array, built for a customer in the region. Electrical installation also available.* plus *Every practical skill you learn gives you a little more freedom.* The customer is never named.
- Instanced tubes, beads, plates, feet and panels keep draw calls inside the budgets (phone 333 / desktop 737). Workshop preset is just south-east of the frame (14.7, -19.8, yaw 2.05). LOD hides west/lobby interiors from the east wing so the west glass does not pull the lobby into the budget. Text version has a new entry; an anvil on a stump picks the exhibit.
- Code: `js/rooms/solar-frame.js`; data: `data/rooms/workshop.json` (`solar` item, `solarStory`); tests: `tools/solar-check.mjs`, `tools/gen-story-voice.py`.

## v0.7.9.3 — narration on by default, round ▶ play button
- **Narration is ON by default** for new visitors (opt-out). A stored OFF choice is respected and persists. Settings has a clear **Som ligado / Som desligado** (Sound on / Sound off) toggle; the storybar and 365-card speaker buttons stay.
- Browsers need a gesture: the landing language button (or any first tap, *Começar a viagem*, a card) unlocks audio and starts the current line right away. The landing shows a hint: *Toque num idioma para entrar com som 🔊* (PT-DRAFT).
- **Always-visible round ▶ button** (44 px) beside every narrated caption: story captions (top corner, right of the frosted caption), 365 cards, and a floating one for caption-less hook lines (landing, journey pick, room intros). Tap = play the current line from the start inside the tap; while playing it shows ❚❚ (tap pauses, tap again resumes), after the end ⟲. If Read aloud is OFF it plays that one line without switching the global toggle on. Tooltip/aria-label: Ouvir / Listen.
- Tests: `tools/voice-unlock.mjs` and new `tools/voice-playbtn.mjs`. Headless Chrome here ignores `--autoplay-policy`, so `tools/pw.mjs blockAutoplay()` simulates the policy (play() rejects until the first trusted tap); the v0.7.9.2 test did not truly block autoplay, this one does.

## v0.7.9.2 — Read aloud actually plays on phones and tablets
- Voice uses one shared audio element, unlocked on the first tap (or the Read aloud button) by playing a short silent clip and resuming an AudioContext. Later lines reuse that element.
- If the browser still blocks `play()`, a **Tap to hear 🔊** / **Toque para ouvir 🔊** pill appears and retries inside the tap, instead of failing silently.
- A 404 on a `assets/voice/tom/` override falls back to the interim file quickly, without leaving playback broken.
- A Playwright test (`tools/voice-unlock.mjs`) runs Chromium mobile with `--autoplay-policy=user-gesture-required` and checks that `currentTime` advances in PT and EN when Read aloud was left on.

## v0.7.9.1 — hall wall drawings and model display
- The old “PLANTA · PLAN” of a rectangular *Casa Exemplo*, and the matching cut-list and materials sheets, are replaced on the hall wall by a circle plan, an east elevation and a frame diagram of the Roundhouse project.
- The looping animation screen and the four storyboards on the same wall now show the roundhouse (7° roof), not a gable house.
- Voice and text that pointed visitors to “the table” for the 3D dive now say **the drawing board** / **a prancheta de desenho** (voice id `rh-step-6-finished` unchanged).
- The empty oak table by The idea board, along the glass, is now a look-only architectural model: a small landscape with forest, grass, a path, and the finished roundhouse (roof and solar panels), softly lit, slowly turning. A tap zooms to the label *Como vai ficar* / *How it will look* and does not open the viewer.

## v0.7.9 — hall polish (Tom, 4 Dec)
- **One tap** on the drafting-table drawing opens the roundhouse viewer directly. A small **Details** button in the hall still opens the existing card.
- The three stills of the invented rectangular house are gone from the west wall.
- Header brand line is now **Ingo Diederich** (no "(Tom)").
- The floor model uses the same members as the viewer (`assets/roundhouse/data/geometry.json`, sources left read-only). Assembly is a continuous, staggered, eased movie in the same spirit as the viewer's play animation, with measuring and the circle first, then foundation, posts and frames, the ring beam, rafters, walls, windows and door, and **the roof last**. Phone draw calls stay in budget (instance posts/braces, merge static groups).
- Story captions sit in a compact frosted-glass panel (top-left on desktop, a top band under the header on the phone). The control bar stays small at the bottom. The camera is a slow orbit with the model in the clear middle/lower frame. ‹ › scrub smoothly.
- Six warmer narration lines (ids unchanged). PT is PT-DRAFT. Interim audio at −15%. Step length follows the audio plus a short beat, or fixed comfortable timings when voice is off.
- The sheet on the drafting table is a high-res plan + east elevation, lit and tilted toward the walkway.
- The info-point **model** already groups rooms by wing. A grouped list (House process / Nature / Tom / Yard) is in the code; the side-sheet itself has been off since v0.5.0 (choice lives on the model).


## v0.7.8 — the west wing is one house-process hall (Tom, 4 Dec)
- The five small rooms are now **one open hall** (partitions and their doors removed; mini-map too). Chip **House process / Processo da casa**.
- On the floor the **Roundhouse project builds itself** in six steps, sizes from `assets/roundhouse/data/geometry.json`: 1 measuring (a tape measure rolls out, the site is pegged), 2 marking the circle (string from the centre peg), 3 foundation (plinth ring + post footings), 4 wood frames and posts, 5 roof (7° mono-pitch on purlins), 6 finished house. "▶ Start the process" plays it; the story bar has **‹ ›** to step back/forward; each step has a caption and a voice id (`rh-step-1-measure` … `rh-step-6-finished`, interim audio). The old invented rectangular self-building house and its platform are gone. Code: `js/rooms/roundhouse-build.js`; captions in `data/rooms/hall.json` → `story`.
- **Drafting table** (free-standing, board tilted ~37°, parallel ruler, lamp, stool, pencils, scale ruler) near the entrance, with the roundhouse plan + east elevation drawn from the same numbers and labelled *"A project I'm working on now / Um projeto em curso"*. Tapping the drawing opens the roundhouse card → "Enter the roundhouse" (the existing viewer). The old portal door is gone.
- Walls keep the Idea boards, the **Measuring** board (now says measures are taken on site *or* from the client's existing technical drawings, which I analyse and build from), plans, 3D stills, the animation screen and the Built-house boards (photo placeholders, "Step 6 of 6").
- Journey: reception → hall (the six steps play on arrival) → nature → quick yard stop → workshop → websites → 365 → finale. Text version updated.

## v0.7.7 — text version
- `text/index.html` (PT) and `text/en.html` (EN): the whole Plaza as one plain page in journey order (welcome, west wing, courtyard, yard, east wing, finale), built from the same data by `node tools/build-text.mjs` (re-run after content changes). `noindex,nofollow`, no prices.
- Links: footer "Versão em texto / Text version", a section with the link in the finale card, and a `<noscript>` message in `index.html`.

## v0.7.6 — the new journey order and the finale
- Journey (Tom, 4 Dec): reception → 1 Idea → 2 Measuring → 3 Plans → 4 3D & animation → 5 Built → Nature → a quick yard stop (digger + rental kiosk) → Workshop & story → Websites → 365 Days → **Finale**.
- **Finale** in the lobby: a hanging board over the reception desk, *"Este edifício inteiro é um sítio web / This whole building is a website."*, and a card listing what you walked through + "A website like this? Ask me." Voice `finale-01-website`.
- The journey bar shows *"Passo n de 5 / Step n of 5"* in the house-process rooms; the last "Next" says *Finale*.
- New arrive lines for plans, 3D, nature and the yard (`journey-arrive-plans`, `-3d`, `-nature`, `-yard`; `"replace": true` in room data — the old ids stay in the manifest). Reception and information-point directory text describe the new layout.
- Regression suite checks the journey ends on the finale card.

## v0.7.5 — courtyard = nature
- Chip and title now **Nature / Natureza** (nursery + food-forest edge + water + Abundia). Room id stays `nursery` (basket, voice ids unchanged).
- New in the courtyard: a low **"Nature"** sign at the head of the pool; the **six questions** board at the end of the pool ("Can I grow this? … Can I exchange it with someone?", from his 27 Aug 2026 365 checklist); a **food-forest edge** of trees and shrubs along the north parapet with a placard (holm oak, olive, fig, pomegranate, comfrey, St John's wort, cardoon, all from the public 365 data); **The Fountain** plaque by the pool (place name + the copper spiral for living water, marked *planned, not yet built*).
- New painter `questions` in `js/rooms/art2.js`; `plant` pieces can be `tree` or `shrub`. New items `nature`, `questions`, `forest`, `fountain`; new voice ids `nature-01-sign` … `nature-04-fountain` (interim audio, 125 lines).

## v0.7.4 — west wing = the house process (Step 1–5)
- West wing rooms now run in order: **1 Idea** (L1) → **2 Measuring** (L2) → **3 Plans** (L3) → **4 3D walkthrough & animation** (L4: Roundhouse project viewer + animation screen) → **5 Built house** (L5). Each room has a "Passo n de 5 / Step n of 5" placard, labelled placeholders ("Fotografia em breve · substituir / Photo to come · replace"), simple props and its own card + voice (new ids `room-idea-intro`, `journey-arrive-idea`, `room-measure-intro`, `journey-arrive-measure`, `room-built-intro`, `journey-arrive-built`; interim audio). New PT text marked PT-DRAFT.
- Preset chips: Idea · Measuring · Plans · 3D & animation · Built house (the old separate "Animation" chip is gone; the animation lives in step 4).
- Draw calls: detail groups inside the side wings only draw within 15 m (`installLOD` `near`), so the lobby and courtyard views stay inside the v0.7.0 budget (phone reception 307, nursery 213).
- Journey still uses the old order; the new order with nature, digger stop and finale comes in v0.7.6.

## v0.7.3 — east wing and yard (Tom's side)
- **Websites** moved into the east wing's third room (old digger stall), on the north wall, with the reveal: *"Este edifício é, ele próprio, um sítio web que eu fiz / This building is itself a website I made."* and three browser frames (this Plaza, 365 Days, Echo of Coherence). Tap → card with what I do and "A website like this? Ask me."
- **Story corner** in the crafts hall (east wall): "My story · Ingo Diederich" timeline from the public 365 skills list, plus labelled placeholders for a portrait and hands-at-work photos (no fake photos).
- **Yard**: the rental desk is now a small **rental kiosk** next to the digger; the "Trabalho no terreno" sign hangs on the yard side; stall chalkboard and mats removed.
- New data-driven pieces: `pieces` / `views` / `markers` / `items` / `voice` in `data/rooms/<id>.json`, painted by `js/rooms/art2.js`, built by `js/rooms/builders.js` (one draw call per panel). New voice ids `reveal-01-building`, `story-01-corner` (interim audio); existing ids unchanged.
- The west wing's last two rooms are empty until v0.7.4.

## v0.7.2 — rooms can move (no visible change)
- Every room block in `world.js` is wrapped in `place(id, …)`: it is built in its home coordinates, then moved as a whole (meshes, colliders, camera views, markers) by the `xf` in `data/rooms/<id>.json` (`{rot, px, pz, dx, dz}`, `js/engine/xf.js`). Stories move with their room (`placeStory`); stories whose camera path is in world coordinates are marked `"storyPath": "world"`.
- All transforms are still identity: text, draw calls and regression checks identical to v0.7.0. A proof with the Websites room turned into the east wing is in `screens/v072/`.

## v0.7.1 — room registry (no visible change)
- A room's identity now lives in one file: `data/rooms/<id>.json` (wing, slot, rectangle, colour, pose, title/tag/line/preset label in PT + EN). `data/site.json` (room order), `data/shell/plaza-u.json` (slot rectangles), `data/journey.json` (guided stops).
- `node tools/build-data.mjs` merges them into `data/site.bundle.json`, which `js/engine/registry.js` loads once. `js/engine/adapter-legacy.js` gives the old names (`ROOMS`, `ROOM_TAG`, `ROOM_LINE`, `PRESETS`, `INFO_ROOMS`, zones) to `content.js`, `mini.js`, `main.js` and `world.js`.
- Checked: text dump identical to v0.7.0, draw calls identical, all regression checks pass.

## v0.7.0 — safety net for the new layout (no visible change)
- `tools/regress.mjs`: every preset (desktop + phone, `PHONE=1`), journey start→finish, 365 cards swipe/deep/site, voice opt-in toggle, roundhouse, basket reload, PT/EN, journey pick box. Writes draw calls per preset to `tools/baseline/regress-<tag>-<vp>.json` and a text dump; `BASELINE=` checks the +5 % draw-call budget.
- `tools/lint-data.mjs`: no prices, never the roundhouse client's name, no old name, PT present and unique ids in `data/rooms/`.
- `tools/bump.mjs X.Y.Z` bumps every cache-busting version at once.
- `data/365-public-data.json` start date set to 11 Dec 2026 (Day 1); it is not loaded by the site.

## v0.6.6 — faster carpet, follow-the-journey card

- Magic-carpet journey and *Walk there* glides cruise about 18% faster (2.35 → 2.77 m/s), with the same ease-in and ease-out so the motion stays one fluent path. *Go there now* is still a short fade teleport (it was never a glide).
- The 365 card tour ends with **Siga a jornada / Follow the journey**: icon buttons for Facebook, Instagram, YouTube and the 365 Days website, from a data array in `js/follow-links.js` (add a row to add a link). The existing site plaque card is unchanged and comes just before it. New spoken line `d365-card-20-follow`.

## v0.6.5 — clear door portals and helper narration

- Room doors (including the 365 Days door) are full-height walk-through portals: the wall cut sits just under the soffit, leaves pocket fully aside, and mid-rails are gone, so the opening no longer reads as a window. First-person walk-through shots are under `screens/v065/`.
- The 37 helper narration IDs (landing, journey question, information point, room-entry intros, nursery sign and plant clicks) live in `js/voice-data.js` and play through the existing player (Tom's file first, then interim). Voice stays off until you opt in; room intros do not overlap the 365 card tour. All new lines go through the sanitizer.

## v0.6.4.2 — temporary Tom overview recording

- `assets/voice/tom/{pt,en}/d365-card-03-overview.mp3` is a temporary 23.6 s song (96 kbps, copied as-is). The plaza already prefers Tom's file over the interim reading.
- The 365 card tour no longer advances on the 5.6 s fallback while a Tom (or any) file is playing; it waits for the audio `ended` event so the overview is not cut short. These two files will be removed later.

## v0.6.4.1 — spoken-text sanitizer, voice off by default

- **Clean narration.** Every catalogue line is sanitized before TTS and before the speechSynthesis fallback: HTML, markdown, template tokens (`${…}`, `$`), CSS, URLs and leftover identifiers are stripped, and numbers, percentages, kilograms, degrees and dates are spoken as natural words. The 365 overview / ladder / plan MP3s had been baked from raw `${C.tracked}` template source and said “dollar” / “C dot”; those files (and every other line whose spoken text changed) are regenerated. `tools/voice-audit.mjs` fails the build if any spoken text still contains `$`, `{`, `}`, `<`, `>`, `.c`, `px` and the like.
- **Voice is opt-in.** Speech starts off. A clear **🔊 Ler em voz alta / Read aloud** button sits on the card bar, the story bar, and in Settings. When voice is on it reads **🔇 Silenciar / Mute**. The choice is remembered in `localStorage`.

## v0.6.4 — in-plaza 365 pages, spoken tour, magic-carpet journey, z-fighting
- **In-plaza 365 Days pages** (`js/days-site.js`, photographs in `assets/365/`). After *Ler tudo / Read all*, *Ver no site 365 Dias / See it on the 365 Days website* opens a warm, earthy page *inside* the plaza (not the live site). Tabs: Overview, News, Ladder, Farm stations, Products, Plan, Journal. Content and figures are taken from the public 365 Days site and `data/365-public-data.json` (no invented facts, no prices). A small *Original 365 Days website* link sits in the footer. Phone-first, cream paper / terracotta / olive / honey, serif headings, organic corners; LED/glass only as light touches. PT chrome is PT-DRAFT; body facts stay as on the site (English).
- **Spoken narration.** The 365 card tour and the room *Start the process* stories are spoken in a warm, deep male voice. Interim audio is pre-generated with edge-tts (`pt-PT-DuarteNeural` for PT, `en-GB-RyanNeural` for EN, slightly slower and lower) and stored as 48 kbps mono MP3s under `assets/voice/<lang>/<id>.mp3`. The browser's speechSynthesis (male voices preferred) is used only if a file is missing. A 🔊/🔇 control sits on the card bar and the story bar. Speech starts only after a tap or click (autoplay rules); it stops on close, swipe-away, language change; pause/advance stay in step.
- **Voice manifest.** Every spoken line has a stable id (`d365-card-03-overview`, `story-design-02`, …). The catalogue is `assets/voice/manifest.json` (id, plaza location, PT and EN text, file paths). To replace a line with Tom's own recording later, save it as `assets/voice/tom/<lang>/<id>.mp3` — same id, no code change. The plaza prefers that path when the file is present.
- **Magic-carpet journey.** *Start the journey* and *Walk there / Next room / Back to the info point* follow one Catmull-Rom path (centripetal, arc-length, eased corners): gentle ease-in, a steady glide, ease-out only at the stop. No walk-bob, no speed jump from the car park into the lobby. *Go there now* is still a fade teleport.
- **Z-fighting.** 365 wall plates sit a few centimetres off the plaster; board canvases use polygonOffset. Door jambs and lintels overlap the wall cuts. Interior glass is pushed off coplanar façade ribbons and uses polygonOffset. Camera near plane raised from 0.1 m to 0.2 m (no logarithmic depth buffer — cheaper on the phone).

## v0.6.3 — guided journey + 365 Days swipe cards
- **Guided journey.** After the language choice the car park offers *Começar a viagem / Start the journey* or *Explorar livremente / Explore freely*. The journey glides to the entrance, walks in along the floor trail to the information point and opens the model ("tap a room, then go there now / walk there"). In every room a small bar offers *Next room* (design → … → digger work) and *Back to the info point*; ✕ ends the journey. Any joystick, key, drag or tap during a glide pauses it and you walk freely; the bar stays so you can carry on.
- **Info point by proximity.** Walking up to the model yourself opens the same room prompt once per approach (walk ~4 m away to re-arm).
- **365 Days cards** (`js/days-cards.js`). On the first visit to the 365 room (or via *Ver os cartões 365 / See the 365 cards*), the wall plates fly off their wall spots and fan out as readable cards in front of the camera, with a story-style narration built from `data/365-public-data.json`. Swipe, drag, ← →, or the on-screen arrows; tap or click the front card for the full scrollable panel; ✕ / Esc / tapping the backdrop flies the cards back onto the wall. DOM overlay (crisp text, no extra draw calls); the plates are hidden while their cards are out. `?nocards` disables the automatic opening (for tests).
- Tests: `tools/v063test.mjs` (functional, desktop or `PHONE=1`), `tools/v063shots.mjs` (screens/v063/ before/after).

## v0.6.2 — visual polish, stage 3 (remaining rooms)
- Office and workshop rooms: warmer lighting rebalanced for the darker dusk, timber-plank floors, brick in the workshop hall, contact shadows, rounded furniture, crisp dark frames with an inner reveal, slim pendants and soft light pools, wall washes over the art wall. Upper storeys show a warm lit interior through the glass; roof / storey edges have a soft white bullnose. Yard: gravel hardstanding, rounded digger cab with glass, contact shadows under the machine and mounds.
- Furniture in the rooms is merged per material (and into coarse cells so a room only draws its own batches). Shared materials for decals, LEDs and contact shadows keep phone draw calls at or below v0.6.1 in almost every view. The 365 Days content panels, the roundhouse door and viewer, the stories and the nursery basket are unchanged.
- Tests: `node tools/v062.mjs desktop|phone` (per-room views + wings), before/after compares in screens/v062/.

## v0.6.1 — visual polish, stage 2
- Darker dusk ambience (sky, hemisphere/moon, environment, exposure 0.95), crisp self-lit white shell, dark metal frames, clearer front glass, warmer lit interiors, stronger contact shadows. Bloom is tight around LEDs only (mip weights set in `makeComposer`, threshold 1.1); fountain spray toned so it no longer veils the entrance.
- Courtyard: dark granite 0.6 m pavers, planting beds beside the pool (ground cover in the ground shader, shrubs + pale stone edging in `world.js`), warm light from the glass wings; new water shader (ripple normals, fresnel sky reflection, warm glints); crisper lily pads (alpha-tested); sharper, sparkling fountain/bubbler spray; smooth nursery plant shapes.
- Settings > Quality now cycles Smooth (auto) → Presentation (forces the high level: pixel ratio up to 2, 4× MSAA, bloom on, no down-scaling) → Fast. `node tools/v061pres.mjs` checks it.
- Tests: `node tools/v061.mjs desktop|phone` (adds a courtyard view), `python3 tools/v061compare.py`.

## v0.8.2
- Solar frame builds bottom-up (foundation, base plates, legs, side frames, rails, zinc touch-up, panels last); 8 captions `solar-step-1..8-*`.
- Traditional forge in the metalwork room (`js/rooms/forge.js`): brick hearth + stone mantle, coals, flames, embers, sloped hood + chimney; its own
  "Start the process" story (bar heats, tongs, anvil, hammer + sparks + cooling glow, becomes a sprocket). Captions/voice: `data/rooms/workshop.json` `forgeStory`
  (`forge-step-*`, PT is PT-DRAFT). Test: `tools/forge-check.mjs`.
- Doorways: courtyard hedge/bed rows keep clear of the side doors, the yard lamp no longer stands in front of the digger door. `tools/doors-check.mjs`
  walks the player capsule through every door both ways (3 lanes) with the real colliders.
- Door flicker: jambs/lintel/threshold bar no longer share planes with walls, header and floor; roller housing widened. `tools/zfight-check.mjs` lists coplanar overlapping faces around every door.

## v0.8.3
- Voice: once any tap starts narration (landing, play, Start the process, a guided journey, a card), later steps, captions, cards and room stories speak automatically on the same unlocked audio element until Mute, Sound off in Settings, or closing the story. The ▶ / "Tap to hear" pill is shown only as recovery when play() is rejected or audio stalls for about 1.5 s (the tablet-browser case). Missing voice files skip silently to the next step. Tests: `tools/voice-unlock.mjs` (full solar and forge chains after one tap, plus a rejected-play recovery), `tools/voice-playbtn.mjs`.
- Workshop wall: Tom's four real solar photos sit in the frames behind the exhibit, cover-fit with no stretch (1–2 are 4:3, 3–4 are 16:9). The "Foto em breve" placeholder is gone.
