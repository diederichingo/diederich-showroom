# Aperto Plaza — services showroom (first draft v0.2.0)

Static site, no build step. three.js r170 from unpkg via an import map. Local only — not published.

Run: `python3 -m http.server 8765` in this folder, open http://127.0.0.1:8765/

Easy-to-change things live in `js/config.js` (building name, phone, e-mail, owner line, NIF, version).
Texts (EN + PT-DRAFT) are in `js/content.js`. World geometry: `js/world.js`. Process animation (design office): `js/story.js`.
When you change `js/config.js` APP_VERSION also change `version.json` (the page reloads itself once when they differ = cache-busting); bump `?v=` in index.html.

Controls: orbit outside (drag / pinch / wheel); "Walk" = first person (WASD + mouse drag, or touch stick + drag). Tap once = zoom + short text, tap again = full detail panel.
Debug handle: `window.__showroom`. Test tools: `tools/dev.mjs`, `tools/final.mjs` (Playwright + headless Chromium).
