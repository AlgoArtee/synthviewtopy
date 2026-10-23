# Circuit Garden — balcony right-hand view

The vacant ground behind Circuit Dive now contains a landscaped park connected to the data plaza. The supplied cyberpunk garden reference informed its cyan filament trees, connected water, small bridges, wet circuitry and stone gardens. Use **Room guide → Balcony · Circuit Garden**, or turn right from the balcony.

## Implementation

- `src/apartments/osCityCircuitGarden.ts`: 17 branching trees with cyan filaments and canopy lights; two organic ponds joined through open coping by a 3.1 m stream; three arched footbridges; moss islands, boulders, six raked gardens and stone cairns; six benches, ten bollards and circuit paving.
- The landscaped footprint spans district x=16–104 and z=60–118, with a chamfer around neighboring towers. It sits on the existing street elevation, world y=-38. An entrance path joins the plaza at x=44, z=52–63. The footprint is reserved against outer-market vendors.
- Both ponds share one 512 px planar reflection pass. Wet paving reuses that texture. One broad area source represents distributed garden illumination; individual trees and bollards add no lights. Static geometry is merged by material: **14 meshes and 212,380 triangles**.
- Season, time and weather propagate through the existing district controls. Rain changes paving roughness and sheen; autumn/winter/snow change planting colors. Reduced motion freezes the water animation. Disposal releases the reflection target.
- `osCityBalconyDistrict.ts` integrates the garden lifecycle and snapshot; `osCityApartment.ts` adds the dedicated guide view and retargets the existing right-hand view.

## Validation

- `npm run build`: passes TypeScript and Vite; existing large-chunk advisory remains.
- `node scripts/north-city-garden-check.mjs`: **18 checks pass, no browser/WebGL errors**. Covers finite geometry, actual street elevation, resource budgets, vendor/tower clearance, connected pond surfaces, both guide views, night illumination, wet/dry material changes, independent season/snow, reduced motion and resumption, mobile fit, and retained plaza/transit.
- Final actual-room captures: `output/north-city-park/complete/`. Browser assertions, guide/mobile/plaza captures: `output/north-city-park/validation/`.
- Original installed web-game client: one native-GPU iteration passes with `ready=true`, settled environment, no error artifact. Screenshot and text state inspected in `output/north-city-park/client/`. The initial sandbox launch was blocked reading the installed client's path; the authorized elevated retry succeeded.
- Native Edge, 1440×1000, this machine: ready in **18.7 seconds**, matched balcony night view median **16.7 ms**, p95 **33.4 ms**. The pre-park balcony sample also had a 16.7 ms median. These are local measurements, not a cross-device guarantee; the reflection adds a scene pass. Final rendered night view: 1,204 calls, about 5.14 million submitted triangles across passes.
- `git diff --check`: passes, with existing line-ending notices only.

## Visual review and refinement

Independent formal review **round 1: 8.0/10, accepted** for the intended balcony-background scope. See [the complete review](circuit-garden-review-1-2026-10-16.md) for the supplied reference paths, inspected captures and findings. No further formal round was needed.

Before review, actual screenshots exposed overly dark planting, buried branch filaments and flat water. The final design places filaments on branch surfaces, uses denser varied foliage, adds restrained canopy illumination, real pond reflections, a shared wet paving sheen and more connecting circuit traces. After review, the water channel was extended into both pools and the crossing coping was opened; this local continuity fix was inspected in `complete/05-ponds-and-bridges.png` and covered by the final checks.

The reviewer records faceted foliage and strong reflections at close inspection as optional polish. The park is composed for the balcony view and is not a newly navigable ground-level district. Existing skyline, railway, plaza, apartment and bathroom changes remain present. Work remains local and uncommitted.
