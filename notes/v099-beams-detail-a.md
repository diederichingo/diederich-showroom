# v0.9.9 draft: beams frame shows B-03 detail (a), main beam scarf joint over the middle post (branch v098-beams, on 420c58a = live 0.9.8)

Change of plan (13:36 on 10 Dec): Tom meant detail (a) on sheet B-03, "MAIN BEAM JOINT OVER THE MIDDLE POST": the splayed scarf where the beam is cut on a diagonal and the two pieces overlap, with pegs, over the post (upper-left detail). 0.9.8 (live) shows detail (b), the knee brace.

## Source and crop
- /workspace/roundhouse/drawings_optionB/Roundhouse_optionB_drawings_B01-B15_rev2026-12-01n.pdf, page 3 = sheet B-03 "Joint details" (read only).
- Started from the text-free SVG made for 0.9.8 (all text runs and grey leader lines removed) and also removed the two small black dimension-arrow marks inside the beam (vector level).
- Crop of detail (a) only, about x 44–412, y 175–414 in 1024-unit page coordinates. Then scaled to 86% and moved up on the same 1024×665 canvas, so the bottom caption strip does not cover the post.
- assets/built/beam-connections.jpg replaced: 1024×665, progressive jpg, about 23 KB.
- Checked by eye (texture and four screenshots): no text, no names, no place, no title block, no dimensions.

## Changes
- assets/built/beam-connections.jpg: new detail (a).
- Version bump 0.9.8 -> 0.9.9 (tools/bump.mjs), sw.js ap-0.9.9-1, text/*.html and bundle rebuilt (version string only).
- Title unchanged: EN "Beam connections" / PT "Ligações das vigas".

## Checks (local, BASE 127.0.0.1:8798), one at a time
- regress desktop 24/0 (nursery 711 ≤ 737); regress phone: first run page-load timeout (flake), retry 24/0 (workshop 328 ≤ 333)
- housewall desktop 15/0; housewall phone 15/0
- tour desktop: first run 27/2 (build-centre and roof-last, timing flake), retry 29/0; tour phone 29/0

## Screens (draft)
- screens/v099/beams-p-en.jpg, beams-p-pt.jpg (phone 390×844)
- screens/v099/beams-t-en.jpg, beams-t-pt.jpg (tablet landscape 1180×820)
- screens/v099/beam-connections-detail-a-texture.jpg
