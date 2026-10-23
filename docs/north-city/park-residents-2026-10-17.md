# Data Park residents — 2026-10-17

Moved six existing animated Plaza residents into the Data Park. The shared population remains 48: 42 walkers in the Plaza and six in the park. The 145 standing residents and 42 Data Mall shoppers are unchanged. The relocated people retain their coats, hair, bags, shoulder strips and weather-controlled umbrellas. They reuse the existing instance batches, with no added draw calls, materials or lights.

Six rounded paths follow dry promenades and the open paving west of the ponds. Each person keeps their own gait and speed, with a 0.75 pace multiplier for strolling. Their support height is 2 mm above the park's actual paving. Resident culling bounds now include the park. All motion still follows reduced-motion settings, independently of stream speed.

Production build and all nine focused checks pass. Three minutes of motion produced 10,800 park-resident samples. A spatial index of 77,048 actual low landscape triangles checked roots, hanging fibers, benches, rocks, planters and bridge structure; the minimum sampled body-center clearance is 0.476 m against a 0.38 m body allowance. Pond and paving boundaries remain clear, the real shoe geometry stays planted, and no resident leaves the render bounds. The first path pass identified low willow fibers on the western promenade; that route was moved outward and corners were rounded before final verification.

The first 42 Plaza walkers retain exactly their previous trajectories and colors, the total instance count is unchanged, and rain/clear umbrella behavior is preserved. All six relocated people advance in the actual room animation loop; reduced motion freezes them. No browser or WebGL errors. Inspected day/night balcony, overview and close-up screenshots in `output/north-city-park-residents/final/`.

The original installed web-game client passes with ready=true, 42 Plaza walkers, six park walkers, 42 mall shoppers and Park stream speed 0.2. Its screenshot and text state were inspected in `output/north-city-park-residents/client/`. Diff whitespace validation passes with existing line-ending notices. This focused crowd relocation does not require another formal scene-review round.
