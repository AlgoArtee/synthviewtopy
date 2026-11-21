# Data Mall shopping visits — 2026-10-24

Follow-up: the original 42 gallery residents now participate too. See [the expanded resident cycle](mall-residents-2026-10-24.md). The notes below record the initial 20-visitor implementation and its verification.

Twenty existing, ungrouped plaza residents now visit the Data Mall using the same routine as Circuit Dive. They are a separate group from its twenty bar visitors; seats, conversation circles, park residents and the mall's existing 42 gallery browsers are retained.

Arrivals are scattered across the first twenty minutes, with an early first visitor. People follow obstacle-aware routes from their own plaza locations, climb the three entrance treads and pass through automatic sliding glass doors. Separate entry and exit portals flank the central data trunk. Moving leaves run behind the fixed glazing, and shoppers wait until the doors have cleared their lane. The vestibule landing supports both incoming feet and the existing ground-floor browsers.

Each completed entry starts a random two-to-three-hour **real wall-clock** stay. Visits continue at every scene time. Indoor occupants hide their original instances, then reappear at the exit and walk back to their original locations. After a random 15–75-minute plaza interval, they can visit again. No extra plaza people are created. The existing interior crowd remains independent of this occupancy count.

The shared scheduler in `osCityVenueTraffic.ts` preserves Circuit Dive's original storage format and key. Mall occupancy has its own `north-city-data-mall-visits-v1` key, retaining identities and departure deadlines across reloads. Scene-time changes do not accelerate the stay. Reduced motion and hidden tabs pause travel; overdue departures resume when motion resumes. Storage restrictions leave a usable in-memory routine.

## Verification

- `npm run build` passes.
- `scripts/north-city-mall-traffic-check.mjs`: **27/27** actual-room checks pass, including all twenty entries and returns, open-door crossings, fixture clearance, supported shoes, independent identities, real-hour deadlines, four time presets, reload, signs, reduced motion, hidden tabs, denied storage and phone layout. Zero browser/WebGL errors.
- `scripts/north-city-circuit-dive-visits-check.mjs`: **23/23** regression checks pass after extracting the shared scheduler. Existing bar occupancy, movement, automatic doors, groups and relocated stalls remain correct.
- `scripts/north-city-mall-visitors-check.mjs --mall-only`: **11/11** checks pass, including 25,242 gallery movement samples. The entry-lane identification now uses its spatial position rather than the previous hardcoded floor height.
- Final mall crossings: 20 entries and 20 exits, all through open doors. Maximum measured sole penetration is approximately 0.00000034 m; walking foot lift remains approximately 0.10 m. Existing vestibule browsers remain at least 0.667 m behind the arrival endpoint.
- Installed original web-game client passes with `ready=true`, twenty mall participants, naturally advancing travel, retained 42 gallery visitors and no error artifact. Its screenshot and JSON state were inspected.

Evidence is kept in `output/north-city-mall-traffic/`: `final/` contains the actual entry, departure, walking and phone screenshots with `results.json`; `bar-regression/`, `gallery-regression/` and `client/` retain the other checks. Actual room captures were visually inspected. The earlier archived mall report was restored after an initial command used its default output path.

All earlier local work is preserved. Test browsers are closed, the existing development server remains running, and no new commit or push was requested.
