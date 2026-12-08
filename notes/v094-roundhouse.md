# v0.9.4 draft: roundhouse structure + build camera (branch v094-roundhouse, from origin/main 9533746 = live 0.9.3)

Only js/rooms/roundhouse-build.js changed. Hall model, table miniature and wall screen share it (the screen and the miniature both use createRoundhouseMaquette).

## What was wrong
- Hall model posts: the post box is 1 unit tall but was scaled in y only by the growth factor, so every post was 1.0 tall whatever its height.
  Short posts sank below their blocks, tall ones hung in the air above them (floating block / block halfway up a pole / pole not reaching the roof).
- Wall + head plate stopped at a flat 2655 mm, but the roof slopes 7 deg: gap up to 0.8 m on the high (west) side, wall poking into the roof on the low (east, door) side.
- The two west corner posts stood outside both soil areas, so their blocks floated 0.12 above the platform.
- Utility posts (4) ended below the roof and joined nothing.
## What changed
- Posts get their real height; blocks run from the ground/platform up; soil patch under the two west corners (soil is now one merged mesh).
- Roof frame raised 800 mm so the roof clears the door on the low side. Wall and head plate follow the roof slope and meet the roof underside all round; a lintel closes the wall above the door (drops in with the door).
- Every post runs up into its beam; utility posts up to the roof underside.
- Build camera: from the south, 8.2 m back (phone; 6.5 m desktop), standing eye height, swinging SW to almost due south, fov ~98 portrait. Whole house in frame start to finish.
- Elevation drawing on the drafting table updated to the new wall/roof heights. Miniature and wall screen use the same wall/plate/pad/post rules.
