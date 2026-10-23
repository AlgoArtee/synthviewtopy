# Data Park — luminous willows and central blossom tree

The park's former green trees are replaced with luminous weeping trees inspired by the first two supplied references. A larger pink-and-cyan blossom tree, inspired by the third reference, stands on the central dry island. Ground circuits use the shared Data Plaza palette. View the result through **Room guide → Balcony · Data Park** or turn right from the balcony.

## Implementation

- `src/apartments/osCityDataTrees.ts`: 16 twisted dark or chrome-ribbed willows, 9.3–11.25 m tall, with 3,360 hanging strands. Cyan, pink, violet and mixed-color variants have five crowns, exposed roots, glowing veins and scattered light points. Geometry is merged by material.
- The central tree is approximately 25 m tall, with luminous data bark, spreading branches, 28,800 instanced blossoms and 120 drifting petals. Its base is at district x=63, z=82; the roots stay on the existing dry island between the ponds. Reduced motion freezes drifting petals.
- `osCityCircuitGarden.ts` replaces the old canopy generation and adds 166 ground circuit routes, terminal rings and six processor-like pads. Rendered materials use `CITY_CIRCUIT_COLORS` directly: `#168aff`, `#48b3ff`, `#ff389f`, `#ff79c7`. Existing ponds, bridges and planting islands remain integrated.
- `osCityApartment.ts` renames and reframes the park guide to include the larger canopy. Weather, lighting, season, disposal and animation continue through the existing park lifecycle. Synthetic tree colors remain distinct across seasons.
- The complete park has 27 meshes and 760,380 triangles including instances. It retains one area light and one shared 512 px reflection pass for the ponds and wet paving.

## Validation

- `npm run build`: TypeScript and Vite pass; the existing large-chunk advisory remains.
- `node scripts/north-city-garden-check.mjs`: all 23 checks pass, with no browser or WebGL errors. Checks cover finite geometry and instance matrices, replacement of every old canopy, reference color variants, central tree scale and root clearance, actual circuit material colors, geometry budgets, retained plaza/transit, weather, seasons, reduced motion and resumption, guide views and mobile fit.
- Final actual-room captures: `output/north-city-data-trees/review-1/`. Assertions and guide/mobile/plaza captures: `output/north-city-data-trees/validation/`.
- Original installed web-game client: one native-GPU iteration passes with `ready=true` and no error artifact. Screenshot and text state inspected in `output/north-city-data-trees/client/`. The authorized elevated retry was required to read the installed client path.
- Native Edge, 1440×1000 on this machine: ready in 18.91 seconds, balcony median 16.7 ms, p95 33.4 ms. The preceding park version also measured 16.7 ms median. Final rendered balcony view submits 1,256 calls and about 7.33 million triangles across all passes. These are local measurements, not a cross-device guarantee.
- Final diff whitespace check passes, with existing line-ending notices only.

## Visual review

Independent formal round 1: **8.0/10, accepted for the intended balcony presentation**. The complete [review](data-trees-review-1-2026-10-16.md) preserves reference paths, all inspected captures, score and findings. No further formal round was needed.

Visual refinement before review reduced strand emission to retain cyan/pink/violet saturation, added fine data-bark texture and varied blossom shading, and reframed the balcony guide around the central canopy. The final day, night, clear-weather, snow, detail and mobile views were inspected.

Optional close-view improvements noted by the reviewer are smoother strand bends and branch junctions, stronger chrome highlights on the mixed variant, and softer blossom shading. The park remains a balcony background rather than a new ground-level navigation area. Work remains local and uncommitted.

## Follow-up: travelling data sparkles

The user's follow-up adds animated sparkle streams to all 17 trees. `osCityTreeStreams.ts` samples the existing curved geometry into a GPU path texture: 119 inward root paths, 68 upward trunk paths, 112 outward branch paths, 560 descending willow strands and 48 routes into the central blossom canopy. Bright colored heads have short fading trails and gentle shimmer. There are 6,150 points in one batch, with no additional lights, meshes or reflection passes. Depth testing keeps the streams occluded by solid geometry.

`osCityNeonAtmosphere.ts` now supports point materials, so sparkles share the existing light scattering and time/weather settings. The tree clock controls both movement and shimmer, including reduced-motion pause/resume. Disposing the material releases its sampled path texture.

Validation for this focused animation addition: production build passes, all **25** garden browser checks pass with no browser/WebGL errors, and the original installed web-game client reports ready=true with no error artifact. Tests inspect the compiled effect's actual path texture and clock, finite attributes, tree coverage, depth settings and reduced-motion behavior. Actual screenshots at four controlled shader times confirm movement along the trees; day/night, weather, overview and mobile captures were inspected. Evidence: `output/north-city-tree-streams/initial/`, `validation/`, `motion/` and `client/`. A 6.5-second actual-canvas recording is saved as `motion/data-streams.webm`.

Native Edge balcony measurements remain 16.7 ms median and 33.4 ms p95 on this machine. The whole rendered view adds three calls across its render/reflection passes (1,259 total), and the park's triangle count is unchanged. This small effect addition does not constitute another formal graded scene review; the preceding tree redesign's review remains preserved above.

## 2026-10-17 follow-up: white crown sparkles

`osCityCrownSparkles.ts` adds 2,576 pure-white points fixed to the existing foliage: 1,760 across the willow crowns and 816 among the central blossoms. Each point has a bright core, subtle star rays and an independently phased smooth twinkle. Their minimum screen size was adjusted after inspecting the first captures so white glints remain visible from the balcony. Placement uses separate randomness and does not change the tree geometry or colored streams.

The effect adds one point batch and no lights or mesh triangles. It shares the tree clock, pauses under reduced motion, follows the existing neon time/weather response and is disposed through the room's existing geometry/material lifecycle.

Production build passes with the existing chunk-size advisory. Final actual-room day/night, weather, willow and central-canopy captures have no browser/WebGL errors; the crown clock freezes and resumes correctly. Evidence: `output/north-city-crown-sparkles/final/`, including `motion-check.json`. Final overview, balcony and close-up screenshots were inspected. This is a focused decorative effect, so no new formal scene review was required.

The original installed web-game client passes with ready=true and no error artifact; its screenshot and state were inspected in `output/north-city-crown-sparkles/client/`. Final diff whitespace check passes with existing line-ending notices.

## 2026-10-17 correction: readable effects from the balcony

User feedback identified the crown twinkles and dataflow as barely visible at normal balcony distance. The former screen-size floors were measured in render pixels, making their cores particularly small on high-DPI displays. Some light centers were also inside their supporting fibers or petals, and the short trails were difficult to read at that distance.

- White crown emission increases from 2.2 to 6.0, with wider bright cores, a longer bright phase and a 5–10.5 CSS-pixel footprint during each twinkle.
- Stream heads now have an 8 CSS-pixel minimum, brighter colored light with white leading cores, and 12 trail samples instead of six. Speed increases from 2.3–3.26 to 3.6–4.92 m/s before the central-tree scale multiplier. The trail length is capped relative to its route, preserving short roots and longer branches. Total stream points are now 12,300 in the existing single batch.
- Camera-facing depth offsets of 0.18 m for crowns and 0.16 m for streams place the light cores just clear of their supporting surfaces. Depth testing remains enabled, so intervening buildings and rails still occlude them.
- Point sizes account for both renderer pixel ratio and render-target resolution. This preserves balcony readability without magnifying the particles into large white patches in the 512 px pond reflections or environment probes.

Matched before/final captures use the actual balcony guide coordinates at 1440×900, device scale factor 2 and renderer pixel ratio 1.5, with controlled shader phases in both daytime rain and night. They include a close-up and mobile view. Both final effect geometries are finite, all 17 trees remain covered, and the actual shader clocks freeze and resume under reduced motion. Evidence: `output/north-city-balcony-effects/before/` and `final/`. The stronger final balcony glints and moving trails were compared visually against the previous version; nearby tree colors remain distinct.

The final production build and all 25 garden browser checks pass without browser/WebGL errors. A 6.5-second recording from the actual balcony is saved in `output/north-city-balcony-effects/motion/balcony-dataflow.webm`. The local native Edge balcony measurement remains 16.7 ms median / 33.4 ms p95, with 1,262 calls across passes and the same mesh triangle count. Reduced-motion behavior and mobile fitting remain functional.

The original installed web-game client passes with ready=true and no error artifact; final screenshot and text state were inspected in `output/north-city-balcony-effects/client/`. Diff whitespace validation passes with existing line-ending notices. No additional formal scene-review round was run for this focused visibility correction.

## 2026-10-17 follow-up: slower flow and independent speed control

Data Park streams now default to **0.2×**, one fifth of the preceding version's speed. The existing integrated stream clock advances the rendered particle shader, so changes in speed preserve packet positions and trail shape. Crown twinkles, petals, water and Plaza/mall streams keep their independent timing. Reduced motion continues to hold the park's animation without catching up on resume.

The **Data Park stream speed** slider sits directly below the Plaza/mall slider in the existing controls. It offers 0–3× in 0.1 increments, with 0 pausing the streams. Its value is saved separately under `north-city-park-stream-speed-v1`; live adjustment still works if browser storage is unavailable. The native range supports keyboard adjustment, an accessible paused value and the existing mobile controls layout.

Production build passes with the existing chunk-size advisory. All **27** focused browser checks pass: the actual shader advances at the chosen rates, changing speed preserves phase, pause leaves other effects moving, Park/Plaza settings remain independent across reload, reduced motion freezes/resumes correctly, storage failures are tolerated, and desktop/mobile keyboard controls work without moving the player. No browser or WebGL errors. Inspected actual desktop and mobile screenshots in `output/north-city-park-speed/final/`; the regression script is `scripts/north-city-park-speed-check.mjs`.

The original installed web-game client also passes with ready=true, Park speed 0.2 and Plaza speed 1; its screenshot and state were inspected in `output/north-city-park-speed/client/`. Diff whitespace validation passes with existing line-ending notices.
