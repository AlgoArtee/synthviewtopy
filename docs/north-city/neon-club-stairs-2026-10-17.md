# Neon Loop Club — connected stairs, dance terraces and continuous building

Follow-up: [the stairs now continue to the roof with two additional flights and a guarded landing](neon-club-roof-access-2026-10-18.md). The six-flight measurements and original validation below document the earlier terrace-only correction.

User correction: the old stairs looked impossible to climb and made the building seem to end behind them. Rebuild a logical route, enlarge the intermediate platforms with guardrails and space for dancing, and restore the building structure behind the stairs.

## Geometry

- Replaced three steep diagonal strips with six switchback flights. Each pair climbs one 4.2 m floor, with a turning deck halfway up. Each flight has twelve 175 mm rises and 280 mm treads, a 1.35 m overall tread width, roughly 1.3 m clear width, and railings on both sides.
- Three 6.05 × 3.5 m main terraces provide 21.175 m² each at heights 4.2, 8.4 and 12.6 m. Each has a clear 2.05 × 2.9 m dancing pocket beside the stair gates. Separate 3.8 × 1.7 m turn decks connect the paired flights.
- Decks meet the flights at their actual upper tread surfaces. The two openings in each landing align with the flights; visitors can cross the turn deck and main terrace without passing through railings. Ground access starts from a supported apron at plaza level.
- Continuous top and middle rails, closely spaced vertical infill, and 45 guard/handrail runs surround all exposed edges, with openings only at stair entries. Stringers, risers, beams, diagonal wall braces, four columns and base plates visibly carry the structure to the plaza and building.
- A full-height brick service bay, real right-side wall return, pale edge strokes and floor bands continue behind the complete assembly. Doors and hatched windows align with each terrace. Removed the old right-hand windows that crossed the new floor levels.
- Expanded the resident reservation to the full stair footprint, including its forward turning decks and support columns.

## Validation

- TypeScript/Vite production build passes.
- All nine focused checks in `scripts/north-city-club-stairs-check.mjs` pass. Tests intersect actual rendered geometry: 216 foot-support samples across every tread; 540 terrace/turn samples plus continuous walking links through every gate; flush vertical and horizontal connections; 4.02 m minimum overhead clearance; real rail geometry for all 45 runs; 24 full-height masonry samples; complete reserved footprint.
- Tread support differs by less than 0.001 mm; the painted deck strips sit 12 mm above their steel plate, within the 13 mm support tolerance. The first test run expected 39 rail segments; corrected the test to the actual 45 after confirming that none were missing.
- Original installed action client passes with `ready=true`, six flights, three terraces and no error artifact. Screenshot and text state inspected under `output/north-city-club-stairs/installed-client/`.
- All 26 existing club interaction checks also pass after the rebuild: native color cycling, music, personal files, plaza projection, evening/night gating, persistence, reduced motion, mobile layout and correct club/radio/bath selection. No browser/WebGL errors. Evidence: `output/north-city-club-stairs/club-regression/`.
- Actual scene screenshots inspected: day/night stairs, terrace close-up, full club and balcony views in `output/north-city-club-stairs/final/`. User's issue crop preserved at `output/north-city-club-stairs/old-stairs-reference.png`.
- Independent formal visual review **round 2 of 3: 8.4/10, accepted**. See [review](neon-club-review-2-2026-10-17.md). The reviewer confirms coherent switchbacks, supported decks, enlarged guarded terraces, service doors and continuous wall backing. Minor optional refinements: upper-terrace night fill and less sign overlap from the close right-oblique inspection camera.

The stairs are geometrically traversable within the existing exterior scene; this correction does not add plaza player navigation or dancing NPCs. Music, sign/door color cycling and optional evening/night disco controls retain their existing behavior. All edits remain local and uncommitted.
