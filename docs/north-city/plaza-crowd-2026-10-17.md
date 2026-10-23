# Plaza crowd reduction and more visible idle movement

Removed 39 of the Plaza's 130 standing residents, leaving 91: exactly 30% fewer. A stable ID filter spreads removals through the seeded crowd while retaining remaining positions, heights, colors and all original random draws. The 15 standing park visitors, six park walkers, 42 Plaza walkers and 42 mall shoppers are unchanged in count.

Standing movement now changes the silhouette: slow hip shifts, leaning, torso turns, broader head glances and individually phased hand gestures. Four gesture patterns vary hand height and forward/outward reach. Arms use two fixed-length segments to reach each wrist without stretching. Feet remain fixed. Weather umbrellas and reduced-motion behavior remain supported. The shared standing animation also improves the existing park visitors.

Validation:

- Production build passes, with the existing large-chunk advisory only.
- All 11 checks in `scripts/north-city-idle-residents-check.mjs` pass. Actual room state reports 91 Plaza standing residents, 106 standing residents total and 21 park visitors.
- A full minute of animation covers all 106 residents. Maximum torso displacement is 11.14 cm, compared with 2.42 cm before; maximum movement per frame at 30 Hz is 1.80 mm. Each resident has at least 30.9 cm of hand excursion. Arm segment length error stays below 0.000001 m. Shoe matrices remain exactly fixed.
- Actual balcony projection over seven seconds: 69 residents within the frame, median maximum head/hand excursion 5.43 pixels, minimum 2.08 pixels, maximum 13.93 pixels. These are projected positions, not an occlusion audit; the central hologram can hide some figures.
- Inspected balcony and paired close-up screenshots from the native scene. No browser/WebGL errors. Existing park landscape, pond and walking-route clearance checks pass.
- Installed game client passes with ready=true and the expected counts; screenshot/state inspected with no error artifact. Diff whitespace check passes.

Evidence: `output/north-city-plaza-crowd/final/`; original installed-client evidence: `output/north-city-plaza-crowd/client/`.
