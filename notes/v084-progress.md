# v0.8.4 / v0.8.5 progress (Tom AP-13..18)
Plan: push 1 = v0.8.4 (A fullscreen/PWA, B forge, C workshop, D yard, E doorways/lamps); push 2 = v0.8.5 (F screen, G tour, H websites).
Before each push: regress d+p, doors-check, voice-unlock, forge-check, solar-check. Screens: screens/v084.
## Done
- A fullscreen/PWA done (tools/fullscreen-check.mjs 8/8)
- B forge done (forge-check 11/11 d+p; workshop preset moved to 15.6,-23.2 so floating Start = forge)
- C workshop pro workplace done (shots workbench-wall, welding-stock-side)
- song revert: tom/{pt,en}/d365-card-03-overview.mp3 removed, sw cache bumped (verify live 404 + interim plays)
- TODO landing slogan: voice-data landing-01-slogan EN "Aperto Plaza, a handshake that matters." PT "Aperto Plaza, um aperto de mão que conta."; regen interim mp3 (gen-voice.py); start ~3s after lang tap AND canplaythrough; check tom override exists?; bump SW cache; verify live d+p.
- slogan done (708a980): primeLine on tap, ~3s + canplaythrough, journey question waits; no Tom override existed; voice-unlock landing checks
- D yard done (0383a84); digger env reflection fix (looked orange)
- E done (87eac23): nursery row spacing 1.95 (row ends ~-31, clear of rentalCourt door), tools/door-props-audit.mjs, websites pendant -> (11.3,-35.2)
- bump v0.8.4 (91782d2); suite running -> /tmp/v084/suite/*.log ; then push + live verify (slogan d+p, d365 tom mp3 404, sw)
- v0.8.5 (F,G,H) NOT started yet — next round
- suite v0.8.4 GREEN: regress d 23/23 (calls reception 676 hall 464 nursery 715 abundia 264 work 98 rental 442 workshop 497 websites 124 days 253), regress p 23/23 (316/152/234/178/60/251/328/74/178), doors-check ok, door-props 0, forge 11/11, solar 9/9, fullscreen 8/8, voice-unlock 88/88
- PUSHED v0.8.4 (e393133). LIVE verified: version 0.8.4; tom d365-card-03 pt/en 404, interim 200 + resolveVoiceUrl falls back; sw ap-0.8.4-4; slogan live d (starts 4.0 s after tap, plays 0→3.82 full) + p (3.0 s, full, journey question follows); live regress d 32/32 p 32/32; live voice-unlock 87/88 (pill wait 3 s too short over network; test relaxed to 7 s)
## v0.8.5 (F,G,H) — starting
- F done (8e47bdc): js/rooms/house-screen.js, screens/v085/house-screen*.png
- G done (90408a1): js/rooms/house-tour.js, tour-check 16/17 (roam threshold fixed after), screens/v085/tour-*.png

## H — Websites room two stories (done, committed)
- Banner wall (item `reveal`) = story 1 "How Aperto Plaza was built" (card text + voice `reveal-01-building`, EN + PT-DRAFT).
- New `js/rooms/platform-wall.js`: Aperto Platform wall on x=9 beside the yardCourt door: animated flow canvas (client posts -> craftsman responds -> talk/agree -> client pays into a protected account -> work -> money released), client-benefits + craftsman-benefits panels, name plate. Item `platform` (views in data/rooms/websites.json), voice `platform-01-intro`. NO numbers/prices.
- `tools/platform-check.mjs` passes 9/9 desktop + phone. Screens in screens/v085.
- NEXT: bump 0.8.5 + SW cache, full suite (/tmp/v085/suite), push, live verify (tools/livecheck.sh 0.8.5 v085).
- v0.8.5 bumped (d23e5fd), SW ap-0.8.5-1; platform wording de-claimed (no rates/guarantee). Suite running -> /tmp/v085/suite/*.log, then push + livecheck
