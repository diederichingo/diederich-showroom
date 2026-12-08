# v0.9.3 release (branch v093-release, worktree /workspace/diederich-showroom-wt-release)
Base 04cd293 (live 0.9.2). origin/main re-fetched 18:01 (Lisbon): still 04cd293.

## Step 1 merges (in order, all --no-ff, no textual conflicts)
- 71aacd7 merge v093-table-mini (cf013cb)
- 03ee06d merge v093-joystick (83fe657), js/main.js auto-merged
- 417487a merge v093-webstory (8d370c6)
- 40f7af4 merge v093-rental (337d6ac), js/main.js, js/world.js, assets/voice/manifest.json auto-merged
- 2353749 merge v093-soundbtn (69be0b2), js/main.js, js/content.js auto-merged
- Checked: every added line of every draft is present in the merged files; manifest.json valid JSON, 179 lines
  (171 base + 8 web-step), rental's changed entries kept, every non-tom mp3 referenced exists (tom/ paths are optional overrides).

## Step 2 bump
- 38fb196: node tools/bump.mjs 0.9.3 (26 files), sw.js cache ap-0.9.3-1, text pages rebuilt (only the version line changed), site.bundle.json unchanged on rebuild.

## Step 3 content
- No figures/prices in rental texts. lint-data flags 7 "price-word" hits (rate / tarifa / cobrar), all from the rental draft wording (per-day structure, no figures); base was clean.
- Els: none. Penamacor: only js/config.js AREA in the reception contact line (unchanged since v0.2.0, live already).
- git diff 04cd293 -- assets/voice/tom/ empty. Yard digger work tour unchanged (world.js place('work') identical, stories4 only ?v=); rental story hides the yard digger only while it plays.

## Step 4 suite (scratch/v093/run-suite.sh, BASE 127.0.0.1:8893, one at a time)
- started 18:04
- 18:04-18:38 first run: regress d 34/0 (max 711 nursery; WARN work 98->107 vs v092 baseline), regress p 33/1 (workshop 328 vs worst 327), nav d/p 68/0, platform d/p 40/0, housewall d/p 15/0, fullscreen 12/0, voice-unlock 125/1 ("tom 404 fallback is quick" 5976 ms under load avg 5).
- Rerun 18:42: regress p again workshop 328 (stable; rental draft alone measured 328; within phone budget 333). Accepted: from the rental desk scene (+1 draw call), not changed. All other phone views: reception 321, hall 128, nursery 236, abundia 187, work 60, rental 265, websites 69, platform 91, days 179.
- voice-unlock rerun 18:44: 125/1 "landing pt journey question follows slogan: null" (load avg ~5). Quiet rerun 19:02: 126/0. Load flakes.
- Voice: website story EN 8/8 and PT 8/8 lines heard, ended T 76.8 / 73.7. Sound button check (scratch/v093/sndbtn.mjs): 33/0.
- Screenshots in screens/v093/ (local, git-ignored): table-mini-p, braces-closeup-B/C-p, animwall-before-tour-p, animwall-during-tour-T4/T10/T16-p, web-{en,pt}_{2,5,7,8}_070, rental-*, sound/*.
- Phone desk draw calls 275; rental story 102-135.
