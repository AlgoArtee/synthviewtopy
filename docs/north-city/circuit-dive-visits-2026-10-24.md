# Circuit Dive visits and relocated market stands

Date: 2026-10-24.

Twenty existing plaza residents now visit Circuit Dive at staggered random times, remain inside for two to three real hours, and walk back to their original plaza locations. The three stands formerly obscuring its entrance have moved to the spacious eastern market side, away from Neuralware.

## Visit behavior

`osCityCircuitDiveTraffic.ts` selects 20 ungrouped standing plaza residents. Park visitors, seated people, the eight conversation groups and the separate club walkers are excluded. The same instanced people receive walking poses during their journeys; they are hidden as indoor occupancy after entering and reused when leaving. No additional crowd is spawned.

One initial visit is scheduled after 8–16 seconds, with the other starts scattered across 25 seconds to 20 minutes. Dispatches are staggered by 7–18 seconds, with up to six residents traveling at once. After returning, a resident spends another random 15–75 minutes in the plaza before a future visit.

Each **actual entry** starts its own random duration of 7,200,000–10,800,000 milliseconds. UTC wall-clock deadlines are independent of scene time, animation speed, season and weather. The bar operates continuously through morning, day, evening and night. Local storage key `north-city-circuit-dive-visits-v1` preserves selected identities, indoor occupancy and departure deadlines across reloads. Invalid or unavailable storage falls back to a fresh in-memory schedule.

Motion pauses while the document is hidden or reduced motion is enabled. Indoor deadlines continue to age in real time; due departures are dispatched when motion resumes. Reloading mid-journey restores a stable plaza/indoor state and resumes the visit, rather than restoring an exact walking frame.

## Paths, doors and support

- `osCityPedestrianRouting.ts` provides a cached grid with exact obstacle-expanded checks on path shortcuts. Visitors route around buildings, chips, stalls and the standing residents who remain outside.
- Separate arrival and departure lanes lead through the real central entrance. The bronze and clear-glass door leaves are now independent hinged assemblies. They swing inward by 99 degrees over 1.1 seconds and remain open for nearby visitors. A visitor waits before crossing if the leaves have not cleared the opening.
- Umbrellas fold around the entrance. Walking arms and legs use the existing resident geometry and identities; grouped residents retain their original stationary gestures.
- A supported upper landing connects the steps to the threshold. Shoe support samples account for every tread, trim, raised paving joint, threshold and entry mat.
- The pavilion is now 38,330 triangles with 25 local mesh submissions, including the two reflection surfaces. Mirror scene captures are additional rendering work.

## Market layout

All ten original businesses remain, with their products, vendors and snow behavior. The moved row faces the square:

| Stand | District X | District Z |
| --- | ---: | ---: |
| SMART FABRIC | 57.2 | 27.2 |
| MEMORY DREAM | 64.4 | 27.2 |
| RETRO / VINYL | 71.6 | 27.2 |

Circuit Dive is centered at district `(40.5, -14, 40.5)`, with Neuralware to its west. The relocated row continues the eastern market near SYNTH FRUIT and KURO · MECH. Derived footprints drive crowd placement and surrounding procedural vendors. A clear approach reservation also prevents standing residents or generated vendors from blocking the main entry.

Measured clearance is **2.241 m from the full walking curves** and **1.105 m between the moved stands**. The entire bar forecourt is free of market stands.

## Verification

- Final `npm run build` passes (TypeScript and Vite; existing bundle-size advisory remains).
- `scripts/north-city-circuit-dive-visits-check.mjs` passes **23/23 actual-room checks**, with zero browser/WebGL errors. A controlled test wall clock exercises complete visits and returns without shortening production durations. All 20 enter and complete a return cycle; entry durations remain two to three hours, deadlines survive all four scene times and reloads, and no measured crossing occurs through a closed door.
- Actual rendered shoe samples clear the entrance geometry within floating-point tolerance. Maximum motion per 50 ms sample is approximately 0.106 m, including stair height changes; swinging feet rise approximately 0.11 m.
- The existing pavilion/group script passes **15/15 regression checks**. Its grounded-foot assertion now samples the conversation groups, since the new visitor pool deliberately walks.
- The original installed `develop-web-game` client passes against the final implementation. Its screenshot and JSON state were inspected: ready, all 20 visitor identities, native advancing travel, ten stands, settled reflections and no error artifact. Evidence is retained under `output/north-city-circuit-dive-visits/client-final/`.
- Final focused evidence is in `output/north-city-circuit-dive-visits/final/`; regression evidence is in `output/north-city-circuit-dive-visits/regression/`. The clear forecourt, relocated market, walking resident, open-door departure and phone screenshots were opened and inspected.
- Script syntax and whitespace checks pass. Test browsers close after each run; the existing development server remains running. Earlier bar, social-group and toilet-door work is retained.

This is a focused traffic and placement update to the existing pavilion. The three earlier formal reference-review records remain preserved in the original Circuit Dive documentation.
