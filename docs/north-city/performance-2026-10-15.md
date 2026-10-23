# North City 0.8.0 loading and rendering

The room's startup freeze was reproduced and fixed on 15 October 2026. The dominant delay was synchronous GPU shader compilation. The scene has 38 lights; Three.js expanded the PBR lighting calculations for each lamp into every material variant. Preparing the reflection probe and first frame blocked the main thread for 222.8 seconds in a single task. Procedural bedding construction added another approximately 10 seconds. Mirrors also repeated scene rendering during auxiliary and transmission passes.

## Measurements

Isolated Edge profiles, hardware accelerated ANGLE/D3D11 on the local RTX 3060, 1440 × 900, device pixel ratio 1, day/rain/everyday decor. Runs used the same room geometry and viewport. These are local observations rather than hardware-independent performance guarantees.

| Measurement | Before | Final |
| --- | ---: | ---: |
| Room ready | 234.2 s | 16.9 s |
| Longest startup main-thread task | 222.8 s | 1.8 s |
| Balcony median frame | 33.3 ms | 16.7 ms |
| Bathroom median frame | 49.9 ms | 33.3 ms |
| Bathroom draw calls | 4,743 | 3,284 |
| Bathroom triangles submitted across passes | 11.25 million | 7.77 million |

Entrance samples varied between 16.7 and 33.2 ms in optimized runs; the final sample was 33.2 ms, versus 33.3 ms before. No consistent entrance FPS improvement is claimed. All four time choices and five weather choices completed correctly; the slowest measured select interaction was 157 ms. Reflection rebuilding finishes asynchronously after the selection.

## Changes

- Keep all authored lights, but use compact WebGL2 uniform loops for area lights and non-shadowed point lights. Preserve the original shadowed point-light path and all existing material shader hooks.
- Precompile visible materials asynchronously against the same linear offscreen target used by the compositor. Precompiling against the screen produces different tone-mapping/color-space variants and leaves the original first-frame stall intact.
- Yield between reflection-probe faces and coalesce rapid weather/time changes. Stale captures cannot replace the final selected environment. Restore render targets, cube faces, mip levels, XR state and environment state before yielding.
- Update planar reflections only for the main camera, once per composed frame. AO, environment probes and nested reflections reuse the texture.
- Stage apartment construction, including the cloth solver and individual pillow/cushion meshes. Keep the synchronous factories for existing scene/geometry tools. Finish cotton materials only after all staged geometry exists.
- Show actual loading stages and an accessible link back to North City while loading.
- Bound the interactive 3D buffer to 1920 × 1080 pixels on large/high-DPI displays. The interface remains at native resolution. The photography export script explicitly restores native capture resolution and awaits reflection completion.

The source scene still has all 1,912 mesh objects, 2,916,646 triangles and 38 lights. All 13 pillows retain their finished cotton normal maps. No room geometry was removed. The cloth distance calculation uses the direct square-root norm in its inner loop; the same solver steps, constraints, samples and dimensions are retained.

## Validation and evidence

- `scripts/north-city-performance-check.mjs`: baseline and staged measurements plus 26 checks for geometry/light retention, cotton materials, walking, drag look, all times, weather, rapid changes, seasonal decor, radio, window/door controls, 4K resolution budget, mobile overflow and startup pauses. No browser errors.
- Baseline: `output/playwright/north-city-performance/baseline/results.json`.
- Final: `output/playwright/north-city-performance/final/results.json`.
- Actual entrance, balcony, bathroom, Halloween and phone screenshots were inspected. Existing lighting, furnishings and appearance are retained.
- Production build and `git diff --check` pass. The installed web-game action client reaches `ready: true`, with its screenshot/state inspected and no error artifact.
- Shared-loader regression checks pass for the styled, Liminette, community, pool and North City rooms: correct lazy scene module, ready canvas, navigation and mobile guide, with no browser errors. Evidence: `output/playwright/north-city-performance/shared-rooms/`. Browser shutdown stalled after all cases passed; the harness was stopped, results preserved, and no test browser remained running.
- The existing pillow geometry audit passes using the synchronous factory: all 13 closed pillows, support contacts, continuous duvet and non-penetrating decorative cushions. Evidence: `output/playwright/north-city-performance/pillow-geometry/pillows.json`.

Run the comparison/behavior check against the local development server:

```powershell
$env:CITY_OUTPUT='output/playwright/north-city-performance/current'
$env:CITY_PERF_INTERACTIONS='1'
node scripts/north-city-performance-check.mjs
```

Startup still performs substantial procedural construction, and the bathroom remains the heaviest sampled view. Cold shader costs depend on browser, driver and hardware. Large production chunk warnings remain; this work targets the measured CPU/GPU stalls and interaction costs.
