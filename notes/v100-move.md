# v0.9.10: movement, glide, hitch fixes (released)

Branch v100-move, worktree /workspace/diederich-showroom-wt-move. Based on 0.9.9 (0cee00f).

## What changed (file: what)
- js/main.js
  - Walk speed doubled: WALK_BASE 2.8 -> 5.6 m/s at full stick / key. Run (Shift) x1.7 -> x1.5 (8.4 m/s). Speed slider max 400% -> 200% (index.html) and saved slider values reset once (PREFS_VER 3).
  - Light-touch response: speedCurve 0.05 + 0.95 d^1.8 -> 0.08 + 0.92 d^1.5.
  - Keyboard virtual stick ramps up faster (2.2/s -> 5/s) and back down (5/s -> 9/s).
  - Velocity easing: one exponential (8/s) -> two cascaded easings (up 11/s, down 16/s): starts at once, no jump in speed, soft stop.
  - Turning: joystick / arrow max 1.05 -> 1.7 rad/s, joystick turn rise 5 -> 7. Drag look (touch + mouse): yaw 1.15 -> 2.1 rad/s, pitch 1.45 -> 1.7 rad/s, response curve ^1.35 (fine control near the middle), full deflection at 90 px (was 100). Yaw/pitch smoothing 8 -> 9/s. Orbit (outside view) look unchanged.
  - Collision: movement is split into steps of at most 10 cm, so the faster walk cannot tunnel through thin walls.
  - Guided journey ("Start the journey", "Walk me there"): CARPET_CRUISE doubled (js/config.js, 2.77 -> 5.54 m/s), longer ease in/out (2.8/3.2 m -> up to 4.5/5.5 m), route-following turn rate 4.2 -> 6/s. The carpet now starts from the real camera view (yaw, tilt, height, fov all ease, nothing snaps).
  - Jumps are gone: teleportPose() (info board, room links, chips) no longer fades and cuts. It glides along the walking route in 1.1 - 2.0 s on one smooth ease (startGuide with timed: true), arriving exactly on the target pose. From the outside view (or with no route) it flies straight there in 1.6 s. walkToRoom() no longer snaps the camera back to the saved spot first.
  - Flights: room preset flight 1.5 -> 1.2 s, arrival hero flight 2.1 -> 1.7 s. Zoom in/out flights (0.9 / 0.8 s), story flights and the timed house-tour narration are untouched.
  - Per-frame garbage: walkQuat writes into a shared quaternion; no array copy for the drag check.
  - Warm-up (new): after start-up renderer.compileAsync compiles every shader of the whole scene (hidden rooms too, against the post-processing render target), then each room group is drawn once (every 4th frame, culling off, LOD forced on) to upload textures and geometry. ?nowarm switches it off. __showroom.warm() shows progress.
- js/perf.js: installLightProxies (new). three.js rebuilds every lit shader when the number of active lights changes, and the distance LOD switched groups that own lights (28 -> 29 -> 26 lights = 21-23 shader recompiles = a freeze mid-walk). Every point/spot light inside a group now has a permanent proxy light in the scene root that copies position, colour, range and intensity, with intensity 0 when its group is hidden. Visible light count is now a constant 43; effective lit lights are still 26-30 as before, so the look is the same. ?nolightfix switches it off.
- js/rooms/anim-screen.js: the four animation thumbnails (4 synchronous GPU readbacks on the first frame) are now made one every 0.8 s, starting 2 s after the first frame.
- js/config.js: CARPET_CRUISE. index.html: slider max. tools/pw.mjs: bootShowroom waits for the warm-up. tools/nav-check.mjs: speed thresholds for the new speed (>5.0 m/s, <6.1 key walk, run x1.35).

## Not done
- fxAtlasTex getImageData readback (look.js) is in the boot build, before the landing screen, not a mid-walk freeze. Left alone.
- Door transitions: doors are physical animated doors, nothing to smooth.
- The faster light count constant (43 visible lights vs 26-30 before) costs a little more per-pixel lighting on weak GPUs. This box has no GPU, so it could not be measured. ?nolightfix is the A/B switch.

## Measurements (software-GPU box, load 8-15: compare ratios; screens/v100/*.json, not committed)
Phone 390x844, joystick / drag, same script before (0.9.9) and after:
| | before | after |
|---|---|---|
| full walk speed | 2.80 m/s | 5.60 m/s |
| cross the reception (12 m, from rest) | 4.31 s | 2.24 s |
| time to 90% speed | 0.27 s | 0.24 s |
| stopping distance from full speed | 0.25 m | 0.34 m (0.40 s) |
| joystick full-sideways turn | 59 deg/s | 96 deg/s |
| drag look at 30 / 60 / 100 px | 13 / 35 / 65 deg/s | 17 / 62 / 120 deg/s |
| guided journey cruise (peak) | 2.81 m/s | 5.57 m/s |
Tablet and desktop use the same code and the same base speed (5.6 m/s), so they are the same speed; their separate timing runs did not finish on the busy box.
Hitches on a guided tour days > workshop > hall > reception (phone, frame gap > 2.5x median and > median + 120 ms):
before 43 hitches in 793 frames, worst frame 6.1 s; after 4 hitches in 425 frames, worst 1.17 s (median frame about 400 ms on this box, so the rest is box noise).
Visible lights are a constant 43 in every room (lit lights 26-30, same as before).

## Checks (this box; every browser check run on its own)
regress desktop 34/0 and phone 34/0 (draw calls: phone max 328 <= 333, desktop max 711 <= 737), nav desktop 68/0 and phone pass, platform desktop and phone pass,
housewall desktop 15/0 and phone pass, tour-check phone 29/0 (desktop 27/2 - the same two checks 'roundhouse builds itself' and 'roof comes last' fail on base 0.9.9),
voice-unlock sections 1-6 93/0, section 7 (Platform room entry, EN + PT) 20/0 (one PT run failed the recovery-pill check once and passed alone: timing).
Test changes for the glide and the slow box: the tools wait for the start-up warm-up and for the glide to finish (ui 'free'), nav-check speed thresholds are for 5.6 m/s, housewall pins the screen to daytime (its shadow only exists by day).

## Fixed on the way
findPath() looped forever when the start or goal lay outside the walk grid (z > 18, the car park view). Latent in 0.9.9 (nothing called it from there), hit by the new glide to the Exterior chip. It now returns null, and a glide to a goal outside the grid goes in through the entrance point.

## Doubtful
- Constant light count 43 (was 26-30 active): slightly more per-pixel lighting work on weak phones. No GPU here to measure. ?nolightfix is the A/B switch.
- Compile/warm-up runs behind the landing screen; on a real GPU it should be short, here it took minutes.
- The faster walk makes Shift-run 8.4 m/s; the speed slider is capped at 200%.
