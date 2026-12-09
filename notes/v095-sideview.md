# v0.9.5 draft: roundhouse assembly seen from the side + hold on the finished house (branch v095-sideview, from origin/main ce6b8ac = live 0.9.4)

Tom (9 Dec 08:40, live 0.9.4): "when the house assembles itself, it doesn't really finish ... I thought we said we step to the side and look more from the side at it. That doesn't happen. And it's like half of it is missing ... then suddenly I look at the plan."
Files changed: js/rooms/roundhouse-build.js (build camera path), js/rooms/house-tour.js (hold), tools/tour-check.mjs (two new checks). No data/text/voice files touched. Version NOT bumped.

## Causes
1. Front view: the 0.9.4 camera stood due south (azimuth -29 deg .. -5 deg), at 1.15-1.6 m above the platform (eye height), looking along the long axis of the house.
   The house is round part + open covered extension, 5.6 m long along the hall's north-south line, with the door and the LOW edge of the roof on the east (walkway) side.
   From the south the long axis is hidden behind the round part and the 7 deg roof slope is edge-on.
2. "Half missing": the roof deck is a green slab at only 1.7-2.3 m; at eye height it is seen edge-on as a thin dark line, the green top never shows and the extension is hidden behind the round wall.
   Nothing really missing: at the end 33 of 38 meshes are visible, the other 5 are the measuring tools (tape, tape case, pegs, ring, string) that clear away on purpose; walls, door, lintel, windows, posts, beams, purlins, roof all appear.
3. Jump to the plan: the build stop is 16 s; the 50 s build is squeezed into the first 15.4 s, the roof lands at +14.4 s and the camera started to leave at +16 s (then a 3.4 s eased move). The finished house was held about 1.6 s.

## Changes
- roundhouse-build.js path(): camera from the south-south-east swinging to the south-east (18 deg -> 46 deg from due south towards east), 7.4 m from the house centre (portrait and wider), x never beyond -9.95 (east glass is x -9),
  3.5 m -> 3.2 m above the floor (+0.55 platform) so the green roof deck shows from above; looks down at the house. fov 55 (x1.8 = 99 on portrait phones), 58 on landscape/desktop (the wide lens keeps the whole platform in frame).
- house-tour.js: BUILD_HOLD = 2.4 s added to the build stop. The build animation keeps its pace (buildT1 moves 2.4 s earlier), so the roof is on at +14.4 s and the camera stays still until +18.4 s: about 4 s on the finished house, then the 3.4 s move to the drawing board.
  Everything after the build stop (tour-07-enter caption + voice, countdown) moves 2.4 s later with it (caps[].t are computed in setTiming); tour length 79.0 -> 81.4 s. The build voice line (9.3 s) still starts at the build stop.
- tour-check.mjs: two new checks (camera held still for ~3 s at the end of the build; camera on the east side above the roof edge). No old assertion was changed.
- Not touched: tour-02-model, the two waiting wordings, assets/voice/**, no other project's files.

## Checks (local draft, BASE 127.0.0.1:8931, one at a time; box load ~19 because other drafts ran suites at the same time)
- tour desktop 19/0, tour phone 19/0 (17 old checks + 2 new: finished house held still for ~3 s, camera on the east side above the roof edge)
- housewall desktop 15/0, phone 15/0; nav desktop 68/0, phone 68/0
- regress desktop 24/0 (nursery 711, budget 737), regress phone 24/0 (workshop 328, budget 333)
- No existing assertion was changed.
## Screenshots (local, git-ignored) screens/v095/
before/live094_phone_*.png (live 0.9.4), after/v095_{phone,land,desk}_*.png (draft), v095_before_after_phone.png, v095_after_phone_sheet.png, v095_after_land_sheet.png, v095_after_desk_sheet.png
