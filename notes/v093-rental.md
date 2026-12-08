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
