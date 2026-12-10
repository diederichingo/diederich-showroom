# v0.9.7 draft: hall intro room-hall-intro assembly wording, muted from data (branch v097-hallintro, worktree /workspace/diederich-showroom-wt-hallintro)
Base 1c45d82 (live 0.9.6). DRAFT ONLY: not pushed; push waits for Tom's OK.

## Change
- data/rooms/hall.json voice room-hall-intro:
  EN "This hall follows a house from the idea to the finished building. Watch the assembly of the Roundhouse project on the floor, in six steps."
  PT "Esta sala segue uma casa desde a ideia até ao edifício acabado. Veja a montagem do Projeto casa redonda no chão, em seis passos."
  + "voice": false. The intro has no audioSec and no on-screen caption (it is voice only), so there is no timing to keep.
- js/voice-hooks.js: speakHook() returns false for a hook line whose data has "voice": false (before speaking or remembering it for the ▶ button);
  speakHookQueue() skips such a line and continues with the next. Only room-hall-intro carries "voice": false, so every other intro/hook is unchanged.
- data/site.bundle.json rebuilt. Version 0.9.7 (bump.mjs), sw.js ap-0.9.7-1, text pages rebuilt (version line only).
- tools/tour-check.mjs: +2 checks (hall intro assembly wording + voice false; voice hooks contain the voice:false skip).

## Update 10 Dec (Tom's exact wording + table pass)
- room-hall-intro now exactly EN "Watch the assembly of the Roundhouse project on the floor." PT "Veja a montagem do Projeto casa redonda no chão." (no "in six steps"), "voice": false. Intro was voice-only, no caption, no audioSec: nothing to time. Probe: 0 play() calls, 0 mp3 requests for room-hall-intro (EN+PT, phone).
- tour-02-model is no longer a camera stop (js/rooms/house-tour.js). One smooth glide idea -> measuring (6.8 s, one quadratic Bezier through the old miniature viewpoint at mid-time, smoothstep eased only at the two stops). tour-02-model stays as a silent empty caption in data only to clear the idea caption during the glide. Tap card/miniature untouched.
- Tour length EN 85.23 s (0.9.6: 93.64), PT 82.13 s (0.9.6: 89.58).
- Bug fixed during the draft: bez() was called without the eased u (camera NaN).
- tools/voice-unlock.mjs: the PT "Start the process" wait raised 9 -> 25 s. On 0.9.6 the blocked hall intro made the tour jump to T~25 on the first click (side quirk); with the intro muted the tour runs from 0, and on the slow 800x1280@2x software render the first clip starts later than 9 s.

## Screens (10 Dec 02:35)
- EN frame strip of the table pass, 8 phone frames (390x844), T 11.94 (end of stop 1) to 18.74 (measuring stop): screens/v097/pass-strip-en.jpg (224 KB). No caption during the pass; frame 8 is the measuring stop and shows its caption.
- PT mid-pass frame (T 14.44), miniature in view, no caption: screens/v097/pass-mid-pt.jpg (106 KB).
- Optional mp4 of the pass (EN): screens/v097/pass-en.mp4 (267 KB).

## Checks at 037198d (local, BASE 127.0.0.1:8977), one at a time
- regress desktop 24/0 (nursery 711 ≤ 737); regress phone 24/0 (workshop 328 ≤ 333)
- nav desktop 68/0; nav phone 68/0
- platform desktop 40/0; platform phone 40/0
- voice-unlock 131/0 (with the PT Start the process wait 25 s)
- housewall desktop: running; housewall phone, tour desktop/phone: pending
- housewall desktop 15/0; housewall phone 15/0
- tour desktop 29/0; tour phone 29/0 (stops = 6, glide: no stop, max turn 3.56 deg/0.1 s, miniature in frame mid-pass, no caption during pass, EN length 85.23 s, Tom's intro wording)
- All checks green. Not pushed; origin/main still 1c45d82.
