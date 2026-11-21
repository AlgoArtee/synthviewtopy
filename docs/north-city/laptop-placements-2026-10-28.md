# Aster portable workspace and balcony café — 2026-10-28

The laptop/table refinement adds a physically closing laptop, five duvet-supported bed placements, two apartment-desk placements and a small balcony table with a padded chair.

The laptop has a satin titanium lid, a recessed display bezel, barrel hinges, privacy camera slider, USB-C ports, ventilation slots and silicone contact pads. The 2560 × 1600 display and 2400 × 1000 key texture retain the animated neural workspace and side telemetry. Closing folds the lid over the keyboard, retracts the optical emitter, turns off the projections and pauses screen updates. The emitter stays clear during opening. Reduced motion applies the chosen pose immediately.

The layered bed tray retains level and 10° work modes, with a woven reading pad, induction ring, recessed dock display and articulated supports. Relocating on the bed resamples the actual duvet and adjusts each foot/leg independently while keeping the tray level.

## Locations and menu

Click the laptop, portable table or balcony café table, or choose **Laptop & table** in the apartment controls. The menu offers **Open laptop**, **Close laptop**, a grouped location selector, the bed table modes and **View laptop** to frame its current location. It pauses walking and supports phone, keyboard and touch use.

| Location | Portable bed table |
| --- | --- |
| Bed by the window | Included |
| Middle of the bed | Included |
| Left side of the bed | Included |
| Right side of the bed | Included |
| Foot of the bed | Included |
| Apartment desk, left end | Stowed; laptop on desk |
| Apartment desk, right end | Stowed; laptop on desk |
| Balcony café table | Stowed; laptop on café tabletop |

The existing `north-city-bed-desk-v1` preference now stores table mode, location and lid state. Older mode-only settings remain valid. Relocation is immediate, updates the live collider and refuses occupied destinations. Bed table controls are disabled at laptop-only locations.

The balcony set has a rounded porcelain tabletop, splayed metal pedestal and compact upholstered chair facing the city. The laptop rests directly on its surface. Both furnishings have colliders; the inner walking route at x≈2.03 m remains clear. A new balcony café guide view shows the set.

## Verification

- Final production build, 46 new actual-room checks and all 22 original bed-table regression checks pass without browser/WebGL errors. Final captures include a wider bed view and the complete open/closed balcony café set.
- All eight placements have finite geometry and a live collider. Bed positions clear the pillows and TV remote; minimum foot/duvet gaps are approximately 1–8 mm. All laptop pads rest on the real desk/café top at laptop-only placements.
- Closed lid fit, screen suspension, persistence, touch, reduced motion, occupied-space recovery, View laptop and balcony walking route pass.
- Exactly-once cleanup: 103 geometries, 19 materials, six textures, two instance buffers and every owned collider.
- Separate formal visual round 1: **8.1/10, accepted**, with no blocking issues. See `laptop-cafe-review-1-2026-10-28.md`. Remaining visual limits are stylized tray reflections, small decorative legends and cropped lowest café-chair feet in the initial context capture. One of at most three rounds used; no further grade is needed for accepted visuals.
- Evidence: `output/north-city-laptop-placements/final/` and `bed-regression/`. The installed game client also passes: inspected `client/shot-0.png` and `client/state-0.json`, with `ready=true`, `environmentPending=false`, the open laptop at its original bed location, 2560 × 1600 screen metadata, café layout and no error artifact. Test browsers are closed; no outstanding requested work remains.

Earlier local work is preserved. The original 2026-10-24 desk/pillow review remains historical; this requested refinement and new balcony set have a separate review record.

The subsequent cyberpunk redesign and relocation into the outer railing corner are documented in `cyberpunk-balcony-corner-2026-10-28.md`. The stable balcony placement now follows that deck, with the same laptop controls.

The latest keyboard/finish/transparent-panel connection refinement is documented in `laptop-realism-2026-10-28.md`. It replaces the optical emitter/path with a real hinged auxiliary frame and introduces the compact 80-key layout and brushed finishes.
