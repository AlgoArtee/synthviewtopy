# Circuit Dive market pocket — 2026-10-24

The five stalls beside Circuit Dive now form two facing rows around one shopping aisle. SMART FABRIC, MEMORY DREAM and RETRO / VINYL face SYNTH FRUIT and KURO · MECH across the existing pedestrian route. Both ends stay open, with a cross-passage between the northern counters and access behind the stalls. All ten market businesses remain present.

The aisle has 6.6 m clear between the conservative stall footprints, the northern cross-passage is 3.7 m wide, and neighboring stalls have at least 1.55 m separation. The nearest full walking-curve clearance is 1.460 m. The bar forecourt remains clear. Two warm festoons connect to the actual canopy posts, with fourteen bulbs and at least 2.89 m overhead clearance.

The layout and lights reuse the existing material batches: 31 local draws, with 2,440 additional triangles for the two cords and their bulbs. Vendor stock, awnings, snow, counters, signs and reference details remain intact.

## Verification

- Production build passes.
- All 23 Circuit Dive visitor checks pass with the new layout, including twenty entries and returns, door clearance, planted shoes, real-hour timing, saved occupancy and intact social groups.
- All seven focused layout checks pass. The clearance calculation covers all five rearranged vendors against the other stalls and the complete pedestrian curves.
- The installed original game client passes with `ready=true`, matching market positions, fourteen supported bulbs, twenty bar visitors and sixty-two mall participants. No error artifact is generated.
- Actual street-aisle, corrected overhead, neighboring bar, and phone captures were inspected. Evidence is in `output/north-city-market-layout/layout-review/`, `verified/` and `client/`. The earlier overview camera was inside the mall; the corrected review camera is over the open plaza.

An additional older global mall-placement check flags its existing route-versus-reservation assertion near Neon Loop Club. Comparing the previous scene snapshot and the new layout gives the same 1,918 reserved-footprint intersections and **zero new conflicts**. Its other thirteen checks pass. The original report is retained in `placement/`; the comparison is in `baseline-comparison.json`. This market change does not modify those routes or club geometry.

All earlier local changes are preserved. Test browsers are closed and the development server remains on port 5178. No commit or push was requested.
