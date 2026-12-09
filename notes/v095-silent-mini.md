# v0.9.5 draft: silent table miniature in the house tour (AP-33)
Branch v095-silent-mini, worktree /workspace/diederich-showroom-wt-silentmini, base origin/main ce6b8ac (live 0.9.4). Draft only: not pushed, no version bump.
Note: another worktree publishes a roundhouse side-view change as 0.9.5. This draft stays on ce6b8ac (no rebase/merge).

## Commits
- 7189024 WIP: tour-02-model silent (caption text removed, "voice": false; audioSec kept so the dwell/timing is unchanged)
- 13804f7 WIP: tour-check accepts the silent tour-02-model stop
- 2139518 WIP: drop empty en/pt keys on tour-02-model (lint-data flagged [pt-missing] on empty strings)
- e0defbf WIP: tour-check handles tour-02-model without en text (crash on undefined .slice)

## Files changed (vs ce6b8ac)
- data/rooms/hall.json: tourStory tour-02-model: removed en "On the table, the Roundhouse project as a small model: the idea, already taking shape." and pt "Na mesa, o Projeto casa redonda como pequena maqueta: a ideia, já a ganhar forma."; added "voice": false. audioSec en 7.51 / pt 6.55 kept.
- data/site.bundle.json: rebuilt with tools/build-data.mjs (same change).
- tools/tour-check.mjs: the model stop now checks "silent, no caption about the table miniature" instead of "caption is the stage line"; cap defaults to "".
- Unchanged: js/ (camera path in js/rooms/house-tour.js untouched), the miniature, assets/voice/** (mp3s left on disk, unused), assets/voice/tom/, text pages.

## Timing (setTiming, voice on)
base = draft: EN 02-model@15.04 -> 03-measure@26.85; PT 02-model@14.63 -> 03-measure@25.48. Same.

## Other mentions found (not changed)
- hall items.maquette (tap card when a visitor taps the table miniature, js/main.js S.item === 'maquette'): EN "How it will look" / "A model of the finished Roundhouse project in its landscape."; PT "Como vai ficar" / "Uma maquete do Projeto casa redonda acabado, na sua paisagem." Not part of the tour; reported only.
- assets/voice/manifest.json tour-02-model entry still lists the old EN/PT text (voice catalogue). Not played by the tour; left as is.
- Tour stops tour-05-3d and tour-07-enter say "3D model" = the 3D walkthrough, not the table miniature.
- "miniature" in the info point text = miniature of Aperto Plaza, unrelated.

## Checks (run one at a time, BASE 127.0.0.1:8951)
- tour desktop 17/0, tour phone 17/0 (incl. "stop model: silent, no caption about the table miniature")
- regress desktop 34/0, regress phone 34/0 (first runs crashed on page.reload networkidle timeout under load)
- nav phone 68/0; nav desktop 68/0 on rerun (earlier: 67/1 PT greeting flake, then goto networkidle timeout)
- housewall desktop 15/0, housewall phone 15/0
- voice-unlock: 131/0 on rerun (10:12-10:28). Earlier run 130/1: FAIL "Platform en: no 'Tap to hear' recovery pill on arrival" (platform room intro; unrelated to this change, passed on rerun).
- lint-data: 7 problems, same as base 0.9.4.

## Silence evidence (phone portrait 390x844, sound on, real-time tour, tools/_silent095.mjs untracked)
Probe logs audio play() calls (HTMLMediaElement.prototype.play hook), polls caption + speaking voice id every 100 ms.
- EN (screens/v095/log-draft-en.json): tour-02 window T 15.04-26.85, 146 samples, caption always "", no voice speaking. play() calls in whole session: landing slogan, journey question/subtitle, room-hall-intro, tour-01-idea, tour-03-measure. No tour-02-model.
- PT (screens/v095/log-draft-pt.json): tour-02 window T 14.63-25.48, 135 samples, caption always "", no voice speaking. Same play() sequence, no tour-02-model.
- Probe ran 08:49-08:54; the 08:54 commit only removed already-empty en/pt keys, so behaviour is the same as HEAD.

## Screenshots (reviewed)
- screens/v095/mini-draft-en-p.png (T 19.04) and screens/v095/mini-draft-pt-p.png (T 18.70): table miniature clearly in the centre of the frame, no caption anywhere, sound button shows "Sound on" / "Som ligado".
