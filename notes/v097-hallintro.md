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
