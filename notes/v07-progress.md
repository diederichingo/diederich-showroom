# v0.7 working notes (kept in repo, not a build folder)
Base: v0.6.6 e5a2e6f. Plan: /workspace/christina-showroom/layout-v07-plan.md (§4 stages).

## Approach decisions
- Strangler: data/ (rooms/*.json, journey.json, shell, site) -> tools/build-data.mjs -> data/site.bundle.json; js/engine/registry.js (top-level await fetch) + adapter feeds content.js ROOMS/TAG/LINE, mini.js keys/box/col, main.js PRESETS/JOURNEY, world zones.
- Stage 2 "slot origin" = generic capture-and-transform: place(id, fn) records scene/ext children, colliders, views, zones added by a room block and applies the room's xf {dx,dz,rot,px,pz} from the registry. Same wrapper for stories (path transformed only when the story path is in world coords).
- Order swap: v0.7.3 = right wing + yard (frees west L4/L5), v0.7.4 = left wing house process. Tom sees both.
- L4 = design block dz -21 + animation (rot PI about (-15.225,-20.5): screen on east glass wall facing west).
- websites -> R3: rot PI about (0,-30.25). rental -> yard kiosk: rot PI about (12.32,-35.75) + new kiosk wall.
- Journey (Tom 4 Dec): reception > idea > measure > planning > design(3D+anim) > built > nature > yard(work) > workshop(crafts) > websites > days > finale.
- 365-public-data.json not fetched anywhere; inline SNAPSHOT startDate also unused for display. Both set to 2026-12-11 anyway.

## Stage log
- v0.7.0: regress/lint/bump tools, baselines tools/baseline/regress-v070-{desktop,phone}.json (phone reception 333, nursery 238). 365 date fixed.
- v0.7.1: registry/adapter/data files; text identical; draw calls identical.
- v0.7.2: place()/placeStory transforms (identity). Proof shot screens/v072/proof_websites_xf_R3.png
- v0.7.3: websites->R3 north wall (xf rot -PI/2 dx -12.5 dz -17), rental kiosk in yard (xf rot PI about 12.32,-35.75), story corner composite board, light panels. Phone abundia 176->193 WARN (moved rooms now in frustum), worst view reception 307 < 333.
- v0.7.4: west wing idea/measure/planning/design+anim(L4)/built. content.js preset-label override removed (was causing stale chips). animation pose null (looked across court, phone 528). LOD near=15 m for wing detail groups (x>9, z<-8): phone reception 343->307, nursery 284->213; desktop nursery 803->692.
- v0.7.4 live: 38/38 desktop + phone.
- v0.7.5: nature signs in nursery.json (sign, questions, forest, fountain, 5 trees + 4 shrubs). phone reception 314, nursery 220; desktop nursery 706. 38/38 local both.
- v0.7.5 live: 38/38 both.
- v0.7.6: finale (journey.json finale + reception banner), jbar step, arrive overrides (voice-hooks replace flag), directory text. 39/39 local both; phone reception 316.
- v0.7.7: text version (tools/build-text.mjs -> text/*.html), footer + finale + noscript links. 39/39 local both.
- v0.7.7 live: 39/39 both (phone needed a rerun: screenshot timeout).
- v0.7.8: open hall (LW slot, hall.json), roundhouse-build.js, drafting table, journey hall-first, storybar back/next. Draw calls phone hall 145 / reception 301; desktop hall 459. 32/32 local both (fewer presets now).
- v0.7.9: one-tap viewer + Details button; stills removed; header without (Tom); hall model follows the viewer members and staggered assembly (roof last); frosted captions at the top; calmer voice at -15%; drafting-table drawing readable from the walkway. Info-menu grouping is in code; the sheet is still display:none from v0.5.0.
- v0.7.9.3: narration ON by default (stored OFF respected), Settings Som ligado/desligado, landing tap starts the line, round ▶/❚❚/⟲ button on story captions, 365 cards and hook lines; real autoplay blocking simulated in tests (voice-unlock rewritten, voice-playbtn new).
- v0.7.9.2: shared audio element unlocked on first tap; “Tap to hear” if play() is still blocked; tom/ 404 falls back to the interim file without a delay; voice-unlock Playwright test.
- v0.7.9.1: hall wall drawings are roundhouse plan/elevation/frame (no Casa Exemplo rectangle); dive wording is “drawing board” / “prancheta de desenho”; empty table by The idea board is a look-only maquette (tap zooms to Como vai ficar / How it will look, no viewer dive).
- v0.8.0: welded solar frame exhibit (solar-frame.js): 22 members, 41 welded joints with instanced beads, 6 plates + feet, 4 panels, photo slots auto-load assets/metalwork/solar/photo-N.jpg, copper plaque, 7-step build story with voice. Preset pose is (14.7, -19.8, yaw 2.05), just south-east of the frame looking at the panels (the earlier (15.6,-14.6, yaw 0.9) looked through the west glass into the lobby and blew the phone draw-call budget). Order follows Tom: galvanise, then set feet and weld plates. Test gotcha: software-rendered headless needs the camera to settle before screenshots (solar-check waits for path pos).
- v0.8.1: zinc material (#9aa3a8, m 0.85, r 0.45, world-space spangle, cool emissive so warm light does not go pink). Fillet weld seams are 7.5 mm cylinders along each joint edge (darker #7d858a, heat tint at the root), including leg-to-plate. Plates share the zinc material.
