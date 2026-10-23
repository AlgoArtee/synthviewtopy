# Floating radio table and entry bookshelf

## Placement correction

The user clarified that the shelf belongs above the floating chair and radio table. It is now on the west wall at `(-4.61, 2.25, 2.335)`, centered between the two pieces, facing east into the room. The entry location described in the original implementation below is superseded. Lounge and bookshelf guide views now frame the corrected location.

Production build and the original installed action client pass; ready=true, no client error artifact and no browser errors. Inspected the new lounge composition, shelf close-up and startup capture. Final evidence: `output/playwright/north-city-lounge-radio/relocated/lounge.png` and `bookshelf.png`; browser report: `capture.json`.

## Original implementation

Implemented the three requested furniture changes in the existing 0.8.0 apartment:

- Moved the radio to `(-3.4, 0, 2.98)` beside the floating acrylic chair. Its new oval table repeats the chair's transparent bowl, polished rim and pearl insert, with a subtle underside cyan seam. Updated walking collision bounds, guide views and control labels.
- Added a wall-mounted pearl shelf above the apartment entrance, with six upright books and two horizontal volumes. Titles cover liminality, thresholds, systems thinking, cybernetics, emergence, feedback and observation. Cloth covers, page blocks, readable spines, bookends and visible mounting brackets complete the shelf.
- Rebuilt Nocturne 01 around an offset circular driver, tapered control wing, broken cyan speaker halo, swept antenna fin and offset display/controls. Existing audio programs, saved settings and playback behavior remain available.

## Verification

- Final `npm run build` passes; existing large-chunk notices remain.
- Existing `scripts/north-city-radio-check.mjs` passes all 23 checks, including actual 3D selection, five programs, playback, volume, persistence, Escape/focus, drag protection and mobile layout. No browser errors. The script now captures the lounge and bookshelf and accepts `CITY_RADIO_OUTPUT` to preserve earlier evidence.
- Final runtime checks confirm walking stops at the new table, the former radio location is walkable, the shelf clears the entry reveal, and canvas selection still opens the radio after the final contact-foot adjustment.
- Original installed web-game action client passes through the existing Edge loader: `ready=true`, relocated radio state, no error artifact. Inspected its screenshot and state.
- Inspected actual-room day/night lounge, close radio, bookshelf, doorway context and mobile-control captures. This is a focused prop update; no graded whole-apartment review was required.

Evidence: `output/playwright/north-city-lounge-radio/`. Final views are `final-lounge-day.png`, `final-lounge-night.png`, `final-radio-day.png`, `final-bookshelf-day.png` and `final-entry-context.png`; reports are `results.json` and `final-checks.json`. Installed-client evidence is in `bundled/`.

Changes remain local and uncommitted. No outstanding requested work.
