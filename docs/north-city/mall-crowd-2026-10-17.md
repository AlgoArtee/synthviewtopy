# Data Mall crowd — 2026-10-17

Reduced the animated mall population from 106 to **42**, the nearest whole-person count to 40% of the original population (60.4% fewer). Each of the ten floors retains two central-gallery shoppers and one in each wing; the entrance has two.

Visitors now choose independent, seeded destinations within the existing safe gallery areas instead of following shared oval laps. Curved routes change after each visit, with individual walking paces, gentle acceleration and deceleration, and 0.7–3.9 second browsing pauses. Heading turns smoothly and arm/leg motion follows travelled distance, settling at rest. Separate browsing areas maintain personal space when shoppers turn back. Existing interior image panels retain their baked figures.

The five existing instanced visitor batches remain in use, with fewer instances and no new lights or scene geometry. The visitor clock stays independent of circuit speed; reduced motion freezes the full pose and resumes without catching up.

Validation:

- Production build passes with the existing bundle-size advisory.
- All 11 focused geometry/motion checks pass over two simulated minutes: 25,242 visitor-position samples and 25 full-body geometry frames. No overlaps, invalid matrices, floor/glazing/rail violations or position jumps. Every shopper chooses 8–25 distinct destinations and pauses independently. Individual base paces range from 0.452 to 0.891 metres/second, with speed varying naturally within each walk.
- All five actual-room checks pass: 42 visitors, circuit/visitor independence, rendered reduced-motion freeze/resume, and no browser/WebGL errors. Balcony, day/night overview and paired close-up screenshots were inspected. Native animation is recorded in `output/north-city-mall-crowd/live/mall-walkers.webm`.
- The combined legacy visitor/market script also flags a plaza pedestrian route 5 overlap near district-local `(13.65, 55.34)`. Its mall checks all pass; the failing market/plaza assertion is outside this crowd change. Preserved the complete failure report in `output/north-city-mall-crowd/validation/geometry-motion.json`. The new `--mall-only` option runs the focused checks without that unrelated market section; passing evidence is in `mall-validation/geometry-motion.json`.

This is a focused crowd/motion adjustment, so no additional formal scene-review round was needed.

The original installed web-game client passes with ready=true and 42 visitors in five batches. Its screenshot and state were inspected in `output/north-city-mall-crowd/client/`, with no error artifact. Diff whitespace validation passes with existing line-ending notices.
