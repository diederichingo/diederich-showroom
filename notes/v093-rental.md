AP-30 rental desk: serve on 8861 from /workspace/diederich-showroom-wt-rent (branch v093-rental)
### 13:38 baseline shots taken (before/). Plan: new js/rooms/rental-sim.js (jeep, plant trailer, blue mini digger, scenery, sky/day-night, calendar), rewire story in stories3.js, rebuild desk in world.js, texts in content.js/voice-*.js/stories3, regen interim voice for story-rental-01..06 + room-rental-intro
### 13:49 AP-30: rental-sim.js built + dev harness (tools/_rentdev.*); stories3 rewired; Part A texts in content.js; art rentDays. TODO: voice-script/voice-data/manifest texts + regen voice story-rental-01..06 & room-rental-intro; desk rebuild in world.js; text pages; camera tuning in the real room; checks
### 13:50 voice regenerated (tools/gen-rental-voice.py); voice-audit baseline fail 95 pre-existing on main, none rental

## Final (AP-30)
- Calendar clamp bug fixed (Day N now advances), camera keys reframed for the real room, text pages rebuilt.
- Final shots in screens/v093-rental/rental-*.png. Draw calls: phone desk 273 (was 262), story 287-294 (old scene 305-423); desktop desk 449, story 165-473.
- Integrator: version bump needed so regenerated voice mp3s are not served stale.
- after fix

## Review round 2 (14:05): framing + models
- Findings: digger path uses fixed TX (stopped trailer) so during arrival the digger sits at the stop position while the trailer is still arriving -> not on the trailer. Fixed-position camera keys cut vehicles at phone edges.

## Review rounds 3-4 (15:00-17:30): pillar, low side camera, framing, smooth ramps
- Pillar in the days-passing shots = the yard digger (work-tour machine) standing where the phone story camera sits. Hidden only while the rental story plays (stories3.js `createRentalStory`, restored in `end()`); the work tour itself is unchanged.
- Camera: back to a low side view (eye level to a moderate angle) like dev13, following the rig. Beats: wide side view for arrival; unload and pickup use a wide, slightly pulled-back view so the whole jeep, trailer and digger stay inside the phone frame; days passing use a closer view of the site + calendar.
- Landscape (desktop) uses its own camera set (`keysL` in rental-sim.js, chosen in stories3.js when width >= height).
- Jeeps/trailers: spare wheel on the tailgate, roof light bar, bull bar, snorkel; trailer ramps longer (1.62 -> 2.3) and gentler (slope 0.398 -> 0.291 rad); mudguards. Digger stays blue.
- Digger pitch on the ramps smoothed (height line averaged over a window, pitch follows its slope) so it drives off/on without a sudden nose-down tip.
- Draw calls: scene meshes behind the sky backdrop are hidden while the story plays (restored at end), so the low camera stays in budget. Jeep + trailer hidden while they are away during the work.
- Content/texts unchanged since 2528d22 (js/content.js, text/ not touched in these commits). No prices. No person, no hour counting.

## Checks (17:3x-17:5x, one at a time)
- Phone regress: 24 passed, 0 failed. Desktop regress: 24 passed, 0 failed. Phone nav-check: 68 passed, 0 failed. No boot timeouts.
- Draw calls: regress preset rental phone 265, desktop 450. Story phone (final4): desk 276; arrival 134; unload 131-135; day/night 102; week 115; pickup 126-135. Landscape story 114-135, landscape desk 450. Budgets phone <=333, desktop <=737: all within.
- Final shots: screens/v093-rental/final4/. Note: f-desk.png in final4 is the PT-language UI (the PT panel run reused TAG=f and overwrote the EN desk shot); the desk itself is the approved one.
