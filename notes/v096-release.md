# v0.9.6 release (branch v096-release, worktree /workspace/diederich-showroom-wt-release096)
Base: origin/main c0dee56 (live 0.9.5, includes the roundhouse side-view change, kept).
Tom's OK (via Aperto CEO / parent): 9 Dec 22:01 Lisbon for the silent miniature; 22:02 Lisbon scope change: put everything waiting live in one 0.9.6.

## Content of 0.9.6 (four items)
1. Silent table miniature (from v095-silent-mini 0c6adbb, cherry-picked): hall tour stop tour-02-model has no EN/PT text, "voice": false, audioSec kept EN 7.51 / PT 6.55. Tap card hall.items.maquette unchanged.
2. Pool flicker fix (from v095-poolflicker 0da7d23, cherry-picked; js/rooms/pool-dig.js identical to the draft apart from ?v=): lamp light-pool decal lifted to 0.042 during the story, white marking line at 0.036.
3. Assembly wording (data/rooms/hall.json):
   - tourStory tour-06-build EN "Here in the centre, you see the assembly of the Roundhouse project: the foundation, the wood frames, the walls, and the roof last."
     PT "Aqui no centro, vê a montagem do Projeto casa redonda: a fundação, a estrutura de madeira, as paredes e, por último, o telhado." + "voice": false, audioSec kept EN 9.29 / PT 9.91.
   - line (info-point room card for the hall) EN "One hall: from the idea to the finished house, with the assembly of the Roundhouse project on the floor."
     PT "Uma sala: da ideia à casa acabada, com a montagem do Projeto casa redonda no chão." (text only, no clip)
   - items.hall.short (hall card / panel, also in text/en.html + text/index.html) EN "... At the end you see the assembly of the Roundhouse project on the platform in the centre, ..."
     PT "... No fim, vê a montagem do Projeto casa redonda na plataforma ao centro, ..." (text only, no clip)
   - NOT changed: voice room-hall-intro EN "Watch the Roundhouse project build itself on the floor, in six steps." / PT "Veja o Projeto casa redonda a construir-se no chão, em seis passos."
     It is the spoken hall intro; the hook code (js/voice-hooks.js) has no data flag to mute it, so rewording it would leave new text with the old clip, and a js change is outside the allowed files. Left for Tom to decide.
   - Not a self-build line: tour-05-3d PT "antes de se construir seja o que for" (= before anything is built).
4. js/stories4.js story-work-06 EN "And here is the finished natural pool." PT "E aqui está a piscina natural terminada." + voice: false, audioSec kept EN 3.41 / PT 3.17.
   Timing: pool setTiming skips audioSec when voice:false, but story-work-06 is the last step and its silent length (7.5 s) is longer than clip + 0.9 s, so the step length is unchanged.

Muted lines (voice: false): tour-02-model (EN+PT), tour-06-build (EN+PT), story-work-06 (EN+PT).
data/site.bundle.json rebuilt with tools/build-data.mjs.
tools/tour-check.mjs: +4 data checks (silent model stop, assembly wording + muted build stop, no tour stop says builds itself, finished-pool wording + muted story-work-06).
Version: 0.9.6 (tools/bump.mjs), sw.js cache ap-0.9.6-1, text pages rebuilt (version line + hall card wording).

## Checks (local, BASE 127.0.0.1:8966, one at a time; box load 0.3-7.5)
- regress desktop 24/0 (nursery 711, budget 737); regress phone 24/0 (workshop 328, budget 333)
- nav desktop 68/0, nav phone 68/0
- platform desktop 40/0, platform phone 40/0
- voice-unlock 131/0
- housewall desktop 15/0, housewall phone 15/0
- tour desktop 23/0 and tour phone 23/0 on rerun (rerun2, 22:53-22:57). First runs 22/1: FAIL "v0.9.6 story-work-06 ..." because the new check read __showroom.STORIES (undefined; the page exposes __showroom.stories()). Check fixed, no site change.
- lint-data: 7 problems, same as c0dee56.

## Local silence / wording evidence (phone portrait 390x844, sound on, real time; tools/_silent096.mjs, tools/_pool096.mjs, untracked)
- House tour EN: tour-02-model window T 15.04-26.85 caption "" no voice; tour-06-build from T 64.19 caption "Here in the centre, you see the assembly..." no voice.
  play() calls: landing, journey, room-hall-intro, tour-01-idea, tour-03-measure, tour-04-design. No tour-02-model, no tour-06-build.
- House tour PT: tour-02-model window T 14.63-25.48 caption "" no voice; tour-06-build from T 61.19 caption "Aqui no centro, vê a montagem..." no voice. Same play() sequence in PT. No tour-02-model, no tour-06-build.
- Pool story EN/PT: story-work-06 caption "And here is the finished natural pool." / "E aqui está a piscina natural terminada." from T 34.6 / 34.2, no voice; no story-work-06 mp3 requested.
  Timing (voice on): EN starts 0.4, 4.04, 10.54, 20.04, 26.54, 34.54 dur 42.04.
- Screens: screens/v096/local/{mini,build,pool-T2,pool-T20,work06}-local-{en,pt}-p.png. Pool T2 shows the white marking line continuous; T20 ground without blotches.
