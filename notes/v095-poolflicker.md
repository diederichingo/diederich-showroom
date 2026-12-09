# v0.9.5 draft: pool story ground flicker (branch v095-poolflicker, worktree /workspace/diederich-showroom-wt-poolflicker)
Base: ce6b8ac (live 0.9.4). Draft only, not pushed.

## Cause (verified by hiding surfaces one at a time and by lifting them in the page)
- Yard lamp warm light-pool decal (additive fx batch, world.js poolAt(38, -38, 7, 7)) is at y = 0.03.
- Pool-story terrain (grass meadow) is flat at y = 0.03 (profile y = -d + bh + 0.03).
- Coplanar -> z-fighting: blotchy/checkered patch on the garden ground on the lamp side (west half of the oval), from the start
  through the middle (digging) and still on the left planted bank at the end (T 32-42).
- White marking line (pool-dig.js) also at y = 0.03 -> z-fighting breaks it into dashes (T ~1.4-13).
- End T 32-42 thin reeds / grass tufts / stone edges: small-step frames (T 40 vs 40.15 vs 40.3) show only edge outlines from the
  camera moving between steps; baseline and draft are the same there, and repeated captures at one paused T are identical.
  No separate z-fighting found on those, so nothing changed for them.

## Fix (js/rooms/pool-dig.js only)
- 23d0ddf: while the story plays, lift the lamp light-pool quad 1.2 cm (y 0.03 -> 0.042); restored to 0.03 when the story ends.
- 3a86544: marking line at y = 0.036 (6 mm above the terrain). The line only exists inside the story.
- Yard outside the story: lamp decal back at 0.03, ground-shader hole off (z = 0), original gravel bed visible again.
  Yard view aimed at the pool spot after the story: draft == baseline, 0 changed pixels (phone).
