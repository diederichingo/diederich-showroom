# Aperto Plaza showroom — gap list

Checked on 3 Dec 2026 (Europe/Lisbon). I compared the v0.2.0 draft (screens/v020/, desktop 1280×720 and phone 390×844) with the brief (/workspace/christina-showroom/showroom-content.md §0–17) and the three style refs. Then I built v0.3.0 (screens/v030/).

## Already in place in v0.2.0
- Layout: lobby and reception, a five-room office wing (west), courtyard, and a workshop wing with the 365 room (east). The yard is behind. South entrance.
- 11 tappable items with the two-step click: tap 1 zooms in and shows the short text; tap 2 or "Open details" opens the full panel. Esc, ✕ and Back work. PT is the default, with an EN toggle. The texts come from the brief.
- Receptionist (nods), the information point with its 3D model, "Guide me" path-finding and a floor trail.
- Design-office process story, 45 s, 8 beats, with pause, replay and skip.
- No prices anywhere. The contact line uses Tom's confirmed phone and e-mail. Version badge and version.json cache-busting.

## Weak or missing in v0.2.0 (what I saw in the screenshots)
1. Exterior looked like a model on a table. The ground was a flat blue tile grid going to the horizon. The sky was a flat gradient. Nothing reflected properly and the LED lines didn't glow.
2. The arch and the dome were simple shapes and didn't look like the style refs. Ref A (white shell with an arch cut through) and the ref B glass bands only showed faintly. The facade subtitle couldn't be read (Tom's comment).
3. Trees were single-colour blobs. There was no "urban nature" around the building: no lawn, no planting at the base, no water out front.
4. On a phone the exterior view is small, because the building is wide.
5. Workshop and yard are dark. Rooms are mostly framed pictures on walls: they look tidy, but not "used".
6. Only 1 of 9 process stories was built. The other 8 rooms show "coming soon".
7. No language choice at the start, no garden nursery and no basket (Tom's new requests, 3 Dec).

## Done in v0.3.0
- **Dusk look:** a shader sky with a blue-hour gradient, a warm horizon glow, soft clouds and stars. Wet stone forecourt slabs with puddles that mirror the building and the sky. Lawn and meadow beyond the paving, so there is no endless grid. An environment map gives real reflections on the glass, the white shell and car paint. Bloom makes the LED lines, lamps and warm windows glow (Smooth quality only; Fast turns it off for weak phones).
- **Front shell (ref A + B):** a glossy white horseshoe shell over the lobby front. It has a walk-through arch with a golden ribbed soffit, a curtain wall with vertical fins, two lit floor bands with LED lips, and warm "upper floors" glowing behind the glass. The old dome is now a smaller lens/sail crown behind the shell (ref C).
- **Facade sign:** "Aperto Plaza" (never translated) with the slogan underneath, big enough to read from the exterior view. EN: "A handshake that matters". PT: "Um aperto de mão que conta" (PT-DRAFT). It switches with the language.
- **Water and planting:** two reflecting pools either side of the entrance path. The courtyard pool now ripples. Trees have varied, faceted crowns with warm uplight pools. There are more trees around the site.
- **Car park and landing:** a car park south of the entrance with marked bays, 7 parked cars, 6 lamp posts and a stone totem (name, slogan, trades line). The site opens on a welcome screen there. The visitor picks Português or English, then the camera walks up to the arch. Everything switches language, and the PT/EN toggle stays in the header.
- **i18n:** languages are listed in one place (config.js LANGS). Missing texts fall back to English. Adding FR or DE means one line in LANGS plus `fr:` / `de:` keys in the content.
- **Garden nursery:** the courtyard's west half is now a walk-through nursery with 10 display plants for the homestead / abundance: olive, wild lavender (rosmaninho), fig, rosemary, pomegranate, thyme (bela-luz), loquat, yarrow, bamboo (clumping kinds suggested) and lemongrass. Each one has a pot or bench, a name stake with its Latin name, and a gentle sway. Each plant has the same click loop: zoom with a short text, then a full panel (The plant / For your homestead / Care), with an **Add to basket** button on the card and in the panel. There is a nursery sign, a "Nursery" preset and info-point room. Abundia stays in the courtyard's east half (map table, bench) with its own preset view.
- **Basket:** a basket button in the header with a count badge. The basket panel lists the plants with − / + and Remove. **Order / Encomendar** opens a request form (name, phone or e-mail, town, collect or delivery, note), then a summary. The summary says it is a request, not a purchase, with no payment, shows the contact line, and has an optional "send by e-mail" link that opens the visitor's own mail app. No prices.
- **Process stories:** Animation room (14.3, "snow-globe" time-lapse: a still picture, the camera path draws itself, day → dusk → night with windows lighting up, an orbit, ending on the wall film) and Project planning (14.4, living blueprint: plan stamped, members draw on with lengths and names, cut list / materials / tools write out, the lists fly to a carpenter, timber yard and glazier, a line-timber ghost frame assembles, everything ticks). Each is about 33 s with PT/EN captions from the brief, and pause, replay and skip.

## Still missing or weak after v0.4.0
- **Slogan glare: fixed in v0.4.0.** The default exterior view (desktop and phone) reads "Aperto Plaza" and the slogan clearly. The cause was bloom on a glossy clearcoat shell lit by the interior light. Fix: softer interior light, rougher shell clearcoat, lower env strips and LED intensity. Screens: screens/v040/desktop_p00_exterior.png and phone_p00_exterior.png.
- All 9 process stories now exist. The v0.4.0 ones (Websites, Digger rental, Abundia, 365 Days, Workshop, Digger work) were checked frame by frame on desktop only (screens/v040/desktop_story_*). Not yet checked on a phone, and they need a look at pacing with a human eye.
- The stories are simple stand-ins for the section 14 styles, not polished animation: paper cut-outs, avatars and the toy diorama are blocky; the Workshop hammer does not visibly deform the billet on the anvil; dirt chunks in Digger work are small and easy to miss; 365 Days orb labels get large when the camera passes close.
- Workshop story: the pedestal top is bright orange under forge light. The pedestal could be darker.
- Lived-in detail: four timber desks with drawings, a lamp, a plant and a stool were added along the west wall of the office wing. Exact spots were not collision-checked against every old prop, so a desk may sit close to a wall frame. Workshop and yard have more lights now but are still the darkest areas.
- The office and workshop wing exteriors use the v0.2 stacked bands. They could take more curve and offset, like ref B.
- No receptionist voice and no sit-in-the-digger view.
- Sub-modules (js/*.js other than main.js) have no `?v=` of their own. A hard reload may be needed after an update until everything is served with no-cache.
- Bloom costs GPU. On an older phone, "Quality: Fast" turns it off. This has only been tested in headless Chromium, not on a real Samsung or iPhone.
- Nursery plants are stylised low-poly, not photo-real.

## PT-DRAFT (needs a native check)
- Everything in PT is PT-DRAFT, per the brief. New in v0.3.0: the slogan "Um aperto de mão que conta"; all 10 plant texts (js/plants.js); the nursery line "Plantas escolhidas e criadas com formação em jardinagem…" (gender-neutral on purpose, because the gardener's gender isn't stated); the sign line was "Plantas para Monsanto" until v0.4.9, now "Plantas para a abundância"; basket and order UI strings (cesto, encomendar, form labels, request note); landing strings ("Escolha a língua"); the planning blueprint labels and lists (Soleira, Pilar, Caibro, Cumeeira, Escora, Serração, Vidraceiro…); and the animation and planning captions (from the brief's PT-DRAFT).
- New in v0.4.0: captions of the six new stories (js/stories3.js WEB_CAPS, RENT_CAPS, ABU_CAPS; js/stories4.js DAYS_CAPS, SHOP_CAPS, WORK_CAPS) and the on-stage labels (Comida, Plantas, Agua, Energia, Saberes, Comunidade, DIA 001, 11 de dezembro, Em breve).
- New in v0.5.0: official Ladder rungs (Liberdade, Opções, Competências, Resiliência, Autossuficiência, Consciência); day-counter and hero/motto lines; This Week / journal / plan / overview chrome; status labels; category names. Long journey and item texts in the panels are the English wording from the public site when a PT draft is not yet written beside them (week, discovery, homestead, season, item source/next, journey bodies, needs descriptions stay in the site’s English for now, marked by the room being EN + PT-DRAFT overall).
- New in v0.4.9: nursery sign “Plantas para a abundância”; plant panel heading “Para a sua quinta”; olive, fig and nursery short texts now say Beira Baixa / quinta / abundância; 365 Days start “11 de dezembro de 2026” (captions, panel and story counter).
- From v0.2.0, still open: UI chrome strings, the design-story captions, and the Ladder of Freedom rung names (my own guess; the brief does not name the five rungs).
