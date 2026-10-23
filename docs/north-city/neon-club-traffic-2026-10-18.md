# Neon Loop Club — evening arrivals and occasional departures

User request: have 25% of plaza people enter the club during evening/night, with one or two walking out at different longer intervals.

## Behavior

- The plaza has 133 residents: 91 standing/seated and 42 walkers. A rounded quarter is **33 people**. The club selects 33 distinct existing plaza walkers, preserving their appearance and identity. Standing/seated people and all 21 park visitors keep their existing behavior; no extra population is spawned.
- Arrivals start progressively after dark. Residents leave their current walk, follow an obstacle-aware route around reserved building/chip/stall footprints, climb the front steps and pass through the double doors. Two separate door lanes allow arrivals and departures to pass. Residents share the existing instanced meshes and are hidden once indoors.
- The real glass/frame/neon door leaves now swing inward automatically. The entry recess has enough depth and supported flooring, and the front plinth is split around the opening. Door bottoms clear the threshold. Umbrellas fold near the entrance, and individual shoes account for the different step heights.
- The first departure is scheduled around three minutes into the evening session. Later departures alternate singles and pairs at varied **95–185 second intervals**, after a minimum stay. They walk out and reconnect to their original walking routes without a position jump. A long outside break precedes any later return visit.
- Evening-to-night and weather changes preserve the current session. Morning/day restore normal plaza walking and close the doors. Reduced motion and hidden-document timing freeze visits. Music and the optional terrace/roof crowd remain independent.
- Text state includes the source population, selected IDs, indoor/arriving/leaving counts, departure history, real positions, routes, next departure and door opening. Registered residents and visible residents are reported separately.

## Verification

- `scripts/north-city-club-traffic-check.mjs` exercises an actual running room and over twelve simulated minutes, plus native animation. It checks the 33/133 quota and identity conservation, every selected resident entering, singles/pairs with varied long intervals, return routes, bounded transforms, doors opening before crossings, rendered shoe support, evening/night continuity, reduced motion, day restoration and unchanged park/idle populations.
- Final production build and all **44 checks pass**: 18 visitor checks and 26 existing club/audio regressions. No browser/WebGL errors. The final sole audit samples over 1,300 actual shoe/triangle contacts with less than 0.001 mm penetration. Closest sampled entry separation is about 0.75 m; departure pairs stay over 1.05 m apart after the second person waits inside for space. The two door lanes are 1.1 m apart.
- Actual arrival and pair-departure images are under `output/north-city-club-traffic/final/`: `club-arrivals-evening.png` and `club-departures-evening.png`. Captures show people on the steps and leaving in the original game scene.
- [Independent ungraded image notes](neon-club-traffic-visual-notes-2026-10-18.md) identify no concrete visible doorway/step/person-placement defect. Stills establish placement and open doors; the movement/count/timing findings come from the separate browser checks.
- Final original installed action-client run exits successfully with `ready=true`, a 133-person source plaza, 33 selected visitors and 48 registered/visible walkers in daytime, with no error artifact. Its screenshot and saved state were inspected under `output/north-city-club-traffic/installed-client/`. Diff whitespace check passes.

Visits use the existing opaque club interior as an occupancy state. The optional visible rooftop/terrace dance population is separate. This focused animation update adds no fourth formal graded scene-review round. Changes are local and uncommitted.
