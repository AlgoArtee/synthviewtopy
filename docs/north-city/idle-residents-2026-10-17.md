# Plaza and park standing residents — 17 October 2026

Moved 15 existing standing residents, IDs 130–144, from the Data Plaza to clear pockets beside the park ponds and benches. The Plaza retains 130 standing residents and 42 walkers; the park has 15 standing visitors and six walkers. The neighborhood total remains 193. Mall population is unchanged.

All 145 formerly static residents now have independent, slow weight shifts, breathing, small head glances and relaxed arm/hand movements. The seven shared instance batches keep the geometry economical. Shoes remain fixed to the paving while legs accommodate the hip movement. Original heights, clothing/hair identities and four city random-number draws per person are retained. Park visitors face nearby ponds. Umbrellas follow the holding hand in rain and hide in dry weather. Reduced-motion preference freezes poses; resuming does not catch up on paused time.

Validation:

- Production build passes; only the existing large-chunk advisory remains.
- `scripts/north-city-idle-residents-check.mjs`: nine checks pass, including a full minute of poses, actual shoe vertices, reduced motion, weather, disposal, population and native scene animation.
- Fifteen positions checked against 77,048 low landscape triangles, pond boundaries and all six walking routes. Minimum landscape clearance: 0.70 m; walker-route clearance: 6.66 m; person separation: 1.80 m.
- Maximum horizontal torso offset: 2.42 cm; maximum per-frame movement at 30 Hz: 0.51 mm. Shoe matrices stay exactly fixed, with less than one micrometre of sole/support rounding error.
- Actual balcony day/night, park overview and paired close-up screenshots inspected. Corrected a neck gap and overly bright shoes found in the first visual pass. No browser or WebGL errors.
- Installed game client passes with ready=true, 21 park visitors, 130 Plaza standing residents and 145 standing residents total. Screenshot/state inspected; no error artifact.

Evidence: `output/north-city-idle-residents/final/` and `output/north-city-idle-residents/client/`. Authoring placement measurements are in `output/north-city-idle-residents/placement.json`. No formal scene redesign review was needed for this localized population/motion change.
