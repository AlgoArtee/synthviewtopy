# Circuit Dive reference pavilion and plaza conversation groups

Date: 2026-10-24.

Follow-up: [Circuit Dive visits and relocated market stands](circuit-dive-visits-2026-10-24.md) adds the 20-person visiting routine, automatic doors and clear forecourt. The geometry/performance measurements below describe the initial reference pavilion before that update.

Animation follow-up: [Warm circuit sparkle](circuit-dive-sparkle-2026-10-24.md) adds staggered terminal twinkles and traveling warm branch highlights within the existing batches.

The requested changes replace the old generic Circuit Dive shop with a dedicated bar based on the supplied image and gather a subset of the standing plaza residents into conversations. The reference is preserved unchanged in [references/circuit-dive-2026-10-24.png](references/circuit-dive-2026-10-24.png).

## Circuit Dive

- A 23 × 13 × 7.6 m charcoal pavilion occupies the existing bar location, world center `(40.5, -38, 40.5)`. Its reserved footprint includes the entrance landing and steps.
- The flat roof has 32 smoky glass panes and thin structural mullions. Fourteen independently routed cyan buses, long and short warm branches, and varied terminations replace the opaque shop roof and HVAC. The roof and facade together contain 701 circuit segments and 198 ring terminals.
- The facade has two large circuit-glass window banks, a warm cursive “Circuit Dive” title, a separate cyan “Bar ∗ Lounge ∗ LIVE Music” subtitle, and recessed bronze double entry doors with a second vestibule frame, handles, threshold and recessed mat.
- A modeled bar, shelves, bottles, pendant lamps, lounge tables, chairs and stools sit inside. Lanterns, planters, jointed stone paving and three shallow supported steps frame the entrance.
- Local planar reflections belong to the roof and wet landing; their render targets use the existing room reflection-recursion guard. Roughness, reflections, lighting and roof snow respond to shared weather. Soft cyan and warm halos retain the shared atmospheric response.
- Static parts are batched into 19 material meshes, plus two reflection surfaces: 21 local mesh submissions and 38,258 triangles. Reflection surfaces also require their scene captures; the local submission count is not the entire scene's render cost.
- The room guide includes **Balcony · Circuit Dive glass-roof bar**.

Implementation: `src/apartments/osCityCircuitDive.ts`, integrated by `osCityBalconyDistrict.ts` and `osCityApartment.ts`.

## Plaza groups

Twenty-four existing standing residents now form eight inward-facing pairs, trios and groups of four. The placement searches for free positions near selected plaza locations and checks fixtures, other residents and the actual shared walking curves. It preserves individual gestures, planted feet, identities and the wider spread of isolated residents.

Actual-room measurements give 1.38 m minimum separation from other residents, 0.957 m minimum fixture clearance and 4.158 m minimum clearance from walking-route centerlines. The luminous pavement artwork beneath some groups is independent of those walking routes.

Population totals remain 106 idle residents: 91 in the plaza, including eight seated people, and 15 in the park. The plaza retains 42 walkers. Park walking routes and visitors are unchanged.

Implementation: `osCitySocialGroups.ts`, shared route construction in `osCityPlazaLife.ts`, and group identifiers in `osCityStandingResidents.ts` snapshots. Layout happens once during construction; resident animation remains instanced.

## Verification

- `npm run build` passes (TypeScript and Vite; existing large-bundle advisory remains).
- `node scripts/north-city-circuit-dive-check.mjs` passes **15/15 actual-room checks**, with zero browser/WebGL errors. It checks physical glass/sign geometry and budgets, populations and group identity/spacing/headings, actual guide-button navigation, independent gestures, planted shoes, reduced motion, weather/snow and phone layout.
- Final focused evidence is in `output/north-city-circuit-dive/verified/`, including `results.json`, reference-angle day/night views, an unobscured entrance, balcony context, group close-ups, snow and phone views. Screenshots were opened and inspected.
- The original installed `develop-web-game` client passes after the final implementation. `output/north-city-circuit-dive/client-final/shot-0.png` and `state-0.json` were inspected: `ready=true`, final pavilion data, eight groups/24 members and settled room reflections. No error artifact was produced.
- Script syntax and `git diff --check` pass. Test browsers close in `finally`; the development server remains running. Earlier toilet-door work remains intact.

## Independent visual reviews

The three permitted formal rounds under `src/apartments/AGENTS.md` are complete. Scores are visual judgments from actual running-room captures, separate from functional tests.

| Round | Overall | Reference fidelity | Grouping | Findings and response |
| --- | --- | --- | --- | --- |
| [1](circuit-dive-review-1-2026-10-24.md) | 6.5/10 | 5.5/10 | 8/10 | Circuit coverage was weak and the transparent roof exposed too much tan interior. Added smoky glazing, stronger cyan/warm detail, scattering and wet reflections. |
| [2](circuit-dive-review-2-2026-10-24.md) | 7.5/10 | 7.3/10 | 8/10 | Repeated broad zigzags and a plain entrance floor remained. Authored varied mitered routes, refined the facade circuits, added stone variation, layered vestibule framing and the entry mat; captured the whole entrance unobscured. |
| [3](circuit-dive-review-3-2026-10-24.md) | **8.0/10** | **8.0/10** | **8.0/10** | Meets the project's visual threshold. |

The final result is a close, stylized real-time recreation. It is not an exact photographic reproduction: circuitry and glazing remain cleaner and more graphic, some circuit bundles cross abruptly, wet highlights are less naturally broken up, and plants/interior furnishings are simplified. No further graded rounds were run.
