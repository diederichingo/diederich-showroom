# v0.9.4 release (branch v094-release, worktree /workspace/diederich-showroom-wt-release094)
Base 9533746 (live 0.9.3). Tom's OK to publish: 8 Dec 23:08, "when everything is finished put it online and let me know when it's online, when it's live."

## Step 1 merges (in order, --no-ff, no textual conflicts)
- 6c296a5 merge v094-sound (a644ad1)
- 0768bfa merge v094-roundhouse (65542a9)
- d219fd3 merge v094-pool (d0ae60c)
- Sound and pool both touch js/main.js in different places; git auto-merged. Checked by hand: the landing language tap unmutes, the chip says "tap to turn on",
  and the pool's caption-only steps (voice:false) skip voice and prefetch, and holdEnd keeps the end framing.

## Step 2 bump
- f569284: node tools/bump.mjs 0.9.4 (27 files), sw.js cache ap-0.9.4-1, text pages rebuilt (only the version line changed).

## Step 3 content
- Els: none. Penamacor: 59 hits before and after, so none added. assets/voice/tom/ unchanged. Yard rental desk: only the ?v= version string changed.
- lint-data: the same 7 price-word hits as 0.9.3 (rental "rate/tarifa", no figures). The pool story has no prices.

## Step 4 suite (scratch/v094/run-suite.sh, BASE 127.0.0.1:8894, one at a time; box load 7-17)
- regress desktop 34/0, regress phone 34/0 (workshop 328, within the phone budget 333)
- nav desktop 68/0, nav phone 68/0; housewall desktop 15/0, phone 15/0; platform desktop 40/0, phone 40/0
- voice-unlock 131/0 (including "old OFF (pre-0.9.3 button, no marker) is reset to ON once")
- tour desktop 17/0 (run after 00:43)
- tour phone: failed twice earlier under load (build/roof/free-roam checks). Side-by-side phone run at 01:09-01:14: release 17/0, roundhouse draft rh2 17/0, main 9533746 17/0.
  Paused-timeline screenshots (scratch/v094/tour-shots.mjs, screens/v094/tour-build-*.png): build+4 and build+7.5 show posts and frame with no roof; build+11 shows walls up and the roof only just arriving; board-3.6 shows the finished house with roof (33 meshes, roof group visible). The roof is hidden mid-build and on at the end, so the build is correct and the earlier failures were load/timing flakes.
- Load flakes seen: regress phone and voice-unlock crashed once each on page.reload networkidle timeout; both passed on rerun.

## Step 5 push and live
- Pushed 201c104 to origin/main (fast-forward from 9533746).
- Live at 01:41 (Lisbon): version.json 0.9.4, sw.js cache ap-0.9.4-1.
- Live regress desktop 34/0 (nursery 711, budget 737), live regress phone 34/0 (workshop 328, budget 333). Logs: scratch/v094/logs/live-d.log, live-p.log.
- Screenshots (local, git-ignored): screens/v094/rh-*, pool/{p,l}-T*, table-mini-p, animwall-*, landing-oldoff-reset-p, tour-build-*.
