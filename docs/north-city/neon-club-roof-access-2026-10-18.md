# Neon Loop Club — exterior stairs connected to the rooftop

User request: extend the existing stairs all the way to the rooftop dance floor with a proper landing and guardrails.

## Changes

- Added a fourth switchback pair above the 12.6 m terrace. Each final flight has ten 152 mm rises and 336 mm treads over the existing 3.36 m run, reaching the actual 15.64 m roof level without a height gap. The six lower flights retain their original 175 mm rises and 280 mm treads.
- Added a 3.8 × 1.7 m turning platform at 14.12 m and a broad 6.05 × 4.06 m landing at roof level. The landing overlaps the existing roof slab, with a 1.4 m arrival opening and a clear route onto the dance court.
- Opened the front roof railing at the landing, joined the remaining roof guard to the landing side, and added a short return at the right corner. All exposed platform edges and both sides of the new flights have 1.12 m guards with matching cycling neon. The unused onward stair opening at the final landing is closed.
- Extended the four support columns and added landing braces. Lowered the upper terrace lamp by 0.21 m so its housing fits below the new landing. Existing crowd positions, roof lamps, neon synchronization and projection controls are retained.
- Runtime snapshots now describe all eight flights individually, including the shorter final pair, four turns and roof landing.

## Validation

- Production build passes, with the existing large-bundle notices.
- All 13 structure/route checks in `scripts/north-city-club-stairs-check.mjs` pass. Actual rendered triangles support 276 tread samples, 736 terrace/turn/landing samples, continuous switchback links and 327 roof-approach samples. All 60 stair/landing guard runs have actual rail geometry. Minimum sampled overhead clearance is 2.86 m.
- Adult-width body rays clear each gate, switchback, roof opening and dance-floor approach. Roof support is continuous; the largest approach step is about 8.4 cm, at the existing raised court. The final landing's unused ascent opening is physically closed.
- All 15 roof/crowd regression checks pass: actual feet support, thirty seconds of crowd poses and clearance, synchronized color, brighter lamps, slower dancing, relaxed guests, native rooftop guide, mobile menu, reduced motion and evening/night gating. No browser/WebGL errors in either suite: **28 passing checks** total.
- Actual final day/night stair overviews, roof landing close-up and connected rooftop crowd inspected at `output/north-city-club-roof-access/final/`. Roof/crowd regressions are under `output/north-city-club-roof-access/roof-regression/`.
- Original installed web-game action client exits successfully. Final screenshot and text state inspected: `ready=true`, eight flights, matching 15.64 m landing/roof floors and 15 selectable guests, with no error artifact. Evidence: `output/north-city-club-roof-access/installed-client/`. Diff whitespace check passes.

The [ungraded visual follow-up](neon-club-roof-access-visual-notes-2026-10-18.md) confirms a visible connection through both new flights and the landing, with an open roof entry and guarded exposed edges. No new obvious disconnected step or blocking rail was identified. This adds no fourth graded review round; the scene's three earlier formal reviews remain unchanged.

The route is part of the authored exterior architecture. Apartment player navigation and resident animation behavior retain their existing scope. Changes are local and uncommitted.
