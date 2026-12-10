# v0.9.8 draft: beam-connections picture on the hall wall (branch v098-beams, from 7841248 = live 0.9.7)

Requested by Tom, 11:34 on 10 Dec: replace the placeholder "A finished house / Photo to come · replace" to the right of the PLANTA · PLAN drawing with an enlarged detail of the diagonal beam connections from the main drawing set. Title EN "Beam connections" / PT "Ligações das vigas".

## Source
- Roundhouse drawing set, Option B, sheet B-03 "Joint details" ("Joshua's joints · scarf over the post, knee braces"), page 3 of the combined set:
  /workspace/roundhouse/drawings_optionB/Roundhouse_optionB_drawings_B01-B15_rev2026-12-01n.pdf (read only; nothing in the roundhouse folders was changed).
- Tom's "Joshua" is a real person in the roundhouse notes (dimensions.md: "Joshua's joints, B-03"), so the sheet name matches.
- Detail used: (b) KNEE BRACE 1:10, top right of the sheet: the horizontal beam over the post, with the diagonal 100×100 knee brace at 45°.

## Crop and anonymisation
- Converted the page to SVG (pdftocairo) and removed every text run and grey leader/label line (vector level), then rendered at high resolution and cropped to the knee-brace detail only (crop about x 564–982, y 190–462 in 1024-unit page coordinates).
- Title block, notes, "Roundhouse Penamacor · OPTION B", "Joshua's joints", the "600" dimension and the callout texts are all outside the crop or removed. Checked by eye on the texture and in the four screenshots: no names, no place, no title-block text, no dimensions.
- Paper warmed to #f7f3eb to match the sheets on the wall.
- Output: assets/built/beam-connections.jpg, 1024×666, progressive jpg, about 25 KB. Working files are in /workspace/beams-scratch (outside the repo).

## Changes
- data/rooms/built.json: the 2.0×1.3 m frame on the west wall (pos [-20.845, 2.05, -25.7]) changed from painter "placeholder" to "photoSlot" with src assets/built/beam-connections.jpg, label + caption EN "Beam connections" / PT "Ligações das vigas", draftPT false.
- js/rooms/art2.js: photoSlot gets an optional `data.caption` dark strip along the bottom edge (text only). Only the beams frame sets it; the solar photo slots are unchanged.
- assets/built/beam-connections.jpg: new.
- Version bump 0.9.7 -> 0.9.8 (tools/bump.mjs), sw.js cache ap-0.9.8-1, data/site.bundle.json and text/*.html rebuilt (only the version string changed there).
- No voice, no prices, assets/voice/tom untouched.

## Open point
- The click card for this wall (data/rooms/built.json items.built, "On this wall", also in text/en.html) still says the frames "are marked as placeholders: nothing here pretends to be a finished house." Two other small placeholders remain on the wall ("Walls and stone", "Inside, finished"), so it is partly true, but it is out of date for the beams frame. Left unchanged; Tom can decide.

## Screens (draft, HEAD 3c90e3c)
- Phone 390×844 EN/PT: screens/v098/beams-p-en.jpg, screens/v098/beams-p-pt.jpg
- Tablet landscape 1180×820 EN/PT: screens/v098/beams-t-en.jpg, screens/v098/beams-t-pt.jpg
- Texture itself: screens/v098/beam-connections-texture.jpg

## Checks at 3c90e3c (local, BASE 127.0.0.1:8798), one at a time
- regress desktop 24/0 (nursery 711 ≤ 737); regress phone 24/0 (workshop 328 ≤ 333)
- nav desktop 68/0; nav phone: first run page-load timeout (flake, busy box), retry 68/0
- platform desktop 40/0; platform phone 40/0
- voice-unlock: first run page timeout (flake); second run killed at 760 s by the runner timeout; third run 131/0
- housewall desktop 15/0; housewall phone 15/0
- tour desktop: first run 27/2 (build-centre and roof-last checks, timing flake), retry 29/0; tour phone 29/0
- Draw calls: desktop reception 682, nursery 711, workshop 498; phone reception 321, nursery 236, workshop 328.

## Status
- Draft only, not pushed. origin/main is still 7841248 (0.9.7).
- A relayed message at 13:12 said Tom approved publishing, but I could not find Tom's own words in the CEO transcript (its latest entry is the 11:34 beam request), so I did not push.
