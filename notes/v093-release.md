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
